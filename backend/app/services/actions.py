from __future__ import annotations

import secrets
import string
import threading
from datetime import date, datetime, timedelta

from app.db import engine as _db_engine, execute_sql, fetch_all_dict
from app.services.auth import (
    _hash_password,
    send_account_enabled_email,
    send_account_approval_email,
    send_account_disabled_email,
    send_account_rejection_email,
    send_admin_password_reset_email,
)


def update_order_status(conn, order_id: str, status: str) -> int:
    return execute_sql(
        conn,
        """
        UPDATE dbo.orders
        SET order_status = :status
        WHERE order_number = :order_id;
        """,
        {"order_id": order_id, "status": status},
    )


def cancel_order(conn, order_id: str) -> int:
    rows = fetch_all_dict(
        conn,
        """
        SELECT oi.product_id AS productId, oi.quantity
        FROM dbo.order_items oi
        INNER JOIN dbo.orders o ON o.order_id = oi.order_id
        WHERE o.order_number = :order_id
          AND o.order_status IN ('pending', 'confirmed');
        """,
        {"order_id": order_id},
    )

    affected = execute_sql(
        conn,
        """
        UPDATE dbo.orders
        SET order_status = 'cancelled'
        WHERE order_number = :order_id
          AND order_status IN ('pending', 'confirmed');
        """,
        {"order_id": order_id},
    )

    if affected > 0:
        for row in rows:
            execute_sql(
                conn,
                """
                UPDATE dbo.inventory
                SET reserved_qty = CASE
                    WHEN reserved_qty >= :qty THEN reserved_qty - :qty
                    ELSE 0
                END
                WHERE product_id = :product_id;
                """,
                {"product_id": row["productId"], "qty": row["quantity"]},
            )

    return affected


def _resolve_customer_record_by_username(conn, username: str) -> dict | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1
            c.customer_id AS customerId,
            c.customer_code AS customerCode,
            c.store_name AS storeName,
            COALESCE(c.location_text, '') AS location,
            u.display_name AS displayName,
            u.email,
            COALESCE(u.phone_number, '') AS phone
        FROM dbo.customers c
        INNER JOIN dbo.users u ON u.user_id = c.user_id
        WHERE u.username = :username;
        """,
        {"username": username},
    )
    return rows[0] if rows else None


def _resolve_inventory_for_product_code(conn, product_code: str, quantity: int) -> dict | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1
            i.inventory_id AS inventoryId,
            p.product_id AS productId,
            p.product_name AS productName,
            p.unit_price AS unitPrice,
            r.rdc_name AS rdcName,
            i.on_hand_qty AS onHand,
            i.reserved_qty AS reservedQty
        FROM dbo.products p
        INNER JOIN dbo.inventory i ON i.product_id = p.product_id
        INNER JOIN dbo.rdc_locations r ON r.rdc_id = i.rdc_id
        WHERE p.product_code = :product_code
          AND (i.on_hand_qty - i.reserved_qty) >= :quantity
        ORDER BY (i.on_hand_qty - i.reserved_qty) DESC, r.rdc_name ASC;
        """,
        {"product_code": product_code, "quantity": quantity},
    )
    return rows[0] if rows else None


def _resolve_effective_product_price(conn, product_code: str, quantity: int, base_price: float) -> float:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1
            p.promotion_type AS promotionType,
            CAST(p.discount_value AS float) AS discountValue,
            CAST(ISNULL(p.minimum_order_amount, 0) AS float) AS minimumOrder
        FROM dbo.promotions p
        INNER JOIN dbo.promotion_products pp ON pp.promotion_id = p.promotion_id
        INNER JOIN dbo.products pd ON pd.product_id = pp.product_id
        WHERE pd.product_code = :product_code
          AND p.promotion_status = 'active'
          AND CAST(p.start_date AS date) <= CAST(SYSUTCDATETIME() AS date)
          AND CAST(p.end_date AS date) >= CAST(SYSUTCDATETIME() AS date)
        ORDER BY p.start_date DESC, p.promotion_id DESC;
        """,
        {"product_code": product_code},
    )
    if not rows:
        return base_price

    promo = rows[0]
    minimum_order = float(promo.get("minimumOrder") or 0)
    if minimum_order > 0 and quantity < minimum_order:
        return base_price

    promo_type = str(promo.get("promotionType") or "").strip().lower()
    discount_value = float(promo.get("discountValue") or 0)
    if promo_type == "percentage":
        return max(0.0, round(base_price * (1 - discount_value / 100.0), 2))
    if promo_type == "fixed":
        return max(0.0, round(base_price - discount_value / max(quantity, 1), 2))
    return base_price


def create_customer_order(
    conn,
    *,
    username: str,
    items: list[dict],
    payment_method: str,
    payment_reference: str | None = None,
) -> dict:
    customer = _resolve_customer_record_by_username(conn, username)
    if not customer:
        raise ValueError("Customer account not found")
    if not items:
        raise ValueError("Cart is empty")

    resolved_items: list[dict] = []
    rdc_names: list[str] = []
    subtotal = 0.0
    for item in items:
        product_code = str(item.get("productCode") or "").strip()
        quantity = int(item.get("quantity") or 0)
        if not product_code or quantity <= 0:
            raise ValueError("Invalid order item")
        inventory_row = _resolve_inventory_for_product_code(conn, product_code, quantity)
        if not inventory_row:
            raise ValueError(f"Insufficient stock for product {product_code}")
        effective_unit_price = _resolve_effective_product_price(
            conn,
            product_code,
            quantity,
            float(inventory_row["unitPrice"]),
        )
        line_total = effective_unit_price * quantity
        subtotal += line_total
        rdc_names.append(str(inventory_row["rdcName"]))
        resolved_items.append(
            {
                "inventoryId": int(inventory_row["inventoryId"]),
                "productId": int(inventory_row["productId"]),
                "productName": str(inventory_row["productName"]),
                "unitPrice": effective_unit_price,
                "quantity": quantity,
            }
        )

    tax_amount = round(subtotal * 0.12, 2)
    total_amount = round(subtotal + tax_amount, 2)
    today = date.today()
    eta = today + timedelta(days=3)
    unique_rdcs = sorted(set(rdc_names))
    rdc_snapshot = unique_rdcs[0] if len(unique_rdcs) == 1 else ", ".join(unique_rdcs)
    order_number = f"ORD-{today.strftime('%Y%m%d')}-{secrets.randbelow(1000000):06d}"
    invoice_number = f"INV-{today.strftime('%Y%m%d')}-{secrets.randbelow(1000000):06d}"
    payment_number = f"PAY-{today.strftime('%Y%m%d')}-{secrets.randbelow(1000000):06d}"
    normalized_payment_method = payment_method.strip().lower()
    if normalized_payment_method not in {"bank-transfer", "credit-card", "gcash", "maya", "cash", "cheque"}:
        raise ValueError("Unsupported payment method")

    execute_sql(
        conn,
        """
        INSERT INTO dbo.orders
        (order_number, customer_id, store_name_snapshot, order_status, order_date,
         total_amount, estimated_delivery_date, rdc_name_snapshot, payment_status)
        VALUES
        (:order_number, :customer_id, :store_name_snapshot, 'pending', :order_date,
         :total_amount, :estimated_delivery_date, :rdc_name_snapshot, 'paid');
        """,
        {
            "order_number": order_number,
            "customer_id": int(customer["customerId"]),
            "store_name_snapshot": customer["storeName"],
            "order_date": today,
            "total_amount": total_amount,
            "estimated_delivery_date": eta,
            "rdc_name_snapshot": rdc_snapshot,
        },
    )

    order_rows = fetch_all_dict(
        conn,
        "SELECT TOP 1 order_id AS orderId FROM dbo.orders WHERE order_number = :order_number;",
        {"order_number": order_number},
    )
    if not order_rows:
        raise ValueError("Unable to create order")
    order_id = int(order_rows[0]["orderId"])

    for item in resolved_items:
        execute_sql(
            conn,
            """
            INSERT INTO dbo.order_items
            (order_id, product_id, product_name_snapshot, quantity, unit_price)
            VALUES
            (:order_id, :product_id, :product_name_snapshot, :quantity, :unit_price);
            """,
            {
                "order_id": order_id,
                "product_id": item["productId"],
                "product_name_snapshot": item["productName"],
                "quantity": item["quantity"],
                "unit_price": item["unitPrice"],
            },
        )
        execute_sql(
            conn,
            """
            UPDATE dbo.inventory
            SET reserved_qty = reserved_qty + :quantity
            WHERE inventory_id = :inventory_id;
            """,
            {"inventory_id": item["inventoryId"], "quantity": item["quantity"]},
        )

    execute_sql(
        conn,
        """
        INSERT INTO dbo.invoices
        (invoice_number, order_id, customer_name_snapshot, subtotal_amount, tax_amount,
         total_amount, invoice_status, issued_date, due_date, paid_date)
        VALUES
        (:invoice_number, :order_id, :customer_name_snapshot, :subtotal_amount, :tax_amount,
         :total_amount, 'paid', :issued_date, :due_date, :paid_date);
        """,
        {
            "invoice_number": invoice_number,
            "order_id": order_id,
            "customer_name_snapshot": customer["displayName"],
            "subtotal_amount": subtotal,
            "tax_amount": tax_amount,
            "total_amount": total_amount,
            "issued_date": today,
            "due_date": eta,
            "paid_date": today,
        },
    )

    invoice_rows = fetch_all_dict(
        conn,
        "SELECT TOP 1 invoice_id AS invoiceId FROM dbo.invoices WHERE invoice_number = :invoice_number;",
        {"invoice_number": invoice_number},
    )
    if not invoice_rows:
        raise ValueError("Unable to create invoice")
    invoice_id = int(invoice_rows[0]["invoiceId"])

    execute_sql(
        conn,
        """
        INSERT INTO dbo.payments
        (payment_number, invoice_id, amount, payment_method, payment_date, reference_number, payment_status)
        VALUES
        (:payment_number, :invoice_id, :amount, :payment_method, :payment_date, :reference_number, 'completed');
        """,
        {
            "payment_number": payment_number,
            "invoice_id": invoice_id,
            "amount": total_amount,
            "payment_method": normalized_payment_method,
            "payment_date": today,
            "reference_number": (payment_reference or payment_number)[:100],
        },
    )

    return {
        "orderNumber": order_number,
        "invoiceNumber": invoice_number,
        "paymentNumber": payment_number,
    }


def pay_customer_invoice(
    conn,
    *,
    username: str,
    invoice_number: str,
    payment_method: str,
    reference_number: str | None = None,
) -> dict:
    customer = _resolve_customer_record_by_username(conn, username)
    if not customer:
        raise ValueError("Customer account not found")

    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1
            i.invoice_id AS invoiceId,
            i.total_amount AS totalAmount,
            i.invoice_status AS invoiceStatus,
            o.order_id AS orderId,
            o.payment_status AS paymentStatus
        FROM dbo.invoices i
        INNER JOIN dbo.orders o ON o.order_id = i.order_id
        WHERE i.invoice_number = :invoice_number
          AND o.customer_id = :customer_id;
        """,
        {"invoice_number": invoice_number, "customer_id": int(customer["customerId"])},
    )
    if not rows:
        raise ValueError("Invoice not found")

    row = rows[0]
    if str(row["invoiceStatus"]).lower() == "paid":
        raise ValueError("Invoice is already paid")

    normalized_payment_method = payment_method.strip().lower()
    if normalized_payment_method not in {"bank-transfer", "credit-card", "gcash", "maya", "cash", "cheque"}:
        raise ValueError("Unsupported payment method")

    today = date.today()
    payment_number = f"PAY-{today.strftime('%Y%m%d')}-{secrets.randbelow(1000000):06d}"

    execute_sql(
        conn,
        """
        UPDATE dbo.invoices
        SET invoice_status = 'paid', paid_date = :paid_date
        WHERE invoice_id = :invoice_id;
        """,
        {"invoice_id": int(row["invoiceId"]), "paid_date": today},
    )
    execute_sql(
        conn,
        """
        UPDATE dbo.orders
        SET payment_status = 'paid'
        WHERE order_id = :order_id;
        """,
        {"order_id": int(row["orderId"])} ,
    )
    execute_sql(
        conn,
        """
        INSERT INTO dbo.payments
        (payment_number, invoice_id, amount, payment_method, payment_date, reference_number, payment_status)
        VALUES
        (:payment_number, :invoice_id, :amount, :payment_method, :payment_date, :reference_number, 'completed');
        """,
        {
            "payment_number": payment_number,
            "invoice_id": int(row["invoiceId"]),
            "amount": float(row["totalAmount"]),
            "payment_method": normalized_payment_method,
            "payment_date": today,
            "reference_number": (reference_number or payment_number)[:100],
        },
    )

    return {"paymentNumber": payment_number}


def create_customer_complaint(
    conn,
    *,
    username: str,
    subject: str,
    description: str,
    priority: str = "medium",
    order_number: str | None = None,
) -> str:
    customer = _resolve_customer_record_by_username(conn, username)
    if not customer:
        raise ValueError("Customer account not found")
    if not subject.strip() or not description.strip():
        raise ValueError("Subject and description are required")

    order_id: int | None = None
    if order_number:
        order_rows = fetch_all_dict(
            conn,
            """
            SELECT TOP 1 o.order_id AS orderId
            FROM dbo.orders o
            WHERE o.order_number = :order_number
              AND o.customer_id = :customer_id;
            """,
            {"order_number": order_number, "customer_id": int(customer["customerId"])},
        )
        if not order_rows:
            raise ValueError("Order not found for this customer")
        order_id = int(order_rows[0]["orderId"])

    normalized_priority = priority.strip().lower() or "medium"
    if normalized_priority not in {"low", "medium", "high"}:
        normalized_priority = "medium"

    complaint_number = f"CMP-{date.today().strftime('%Y%m%d')}-{secrets.randbelow(1000000):06d}"
    execute_sql(
        conn,
        """
        INSERT INTO dbo.complaints
        (complaint_number, customer_id, order_id, subject, description, complaint_status, priority_level, created_at)
        VALUES
        (:complaint_number, :customer_id, :order_id, :subject, :description, 'open', :priority_level, SYSUTCDATETIME());
        """,
        {
            "complaint_number": complaint_number,
            "customer_id": int(customer["customerId"]),
            "order_id": order_id,
            "subject": subject.strip(),
            "description": description.strip(),
            "priority_level": normalized_priority,
        },
    )
    return complaint_number


def assign_driver_to_order(conn, order_id: str, driver_id: str) -> bool:
    driver_ok = execute_sql(
        conn,
        """
        UPDATE d
        SET d.driver_status = 'on-delivery'
        FROM dbo.drivers d
        WHERE d.driver_code = :driver_id
          AND d.driver_status = 'available';
        """,
        {"driver_id": driver_id},
    )
    if driver_ok == 0:
        return False

    order_updated = execute_sql(
        conn,
        """
        UPDATE dbo.orders
        SET order_status = 'assigned'
        WHERE order_number = :order_id;
        """,
        {"order_id": order_id},
    )
    if order_updated == 0:
        execute_sql(
            conn,
            """
            UPDATE dbo.drivers SET driver_status = 'available' WHERE driver_code = :driver_id;
            """,
            {"driver_id": driver_id},
        )
        return False

    schedule_updated = execute_sql(
        conn,
        """
        UPDATE ds
        SET
            ds.driver_id = d.driver_id,
            ds.delivery_status = CASE
                WHEN ds.delivery_status = 'delayed' THEN 'in-progress'
                WHEN ds.delivery_status = 'completed' THEN ds.delivery_status
                ELSE 'scheduled'
            END
        FROM dbo.delivery_schedules ds
        INNER JOIN dbo.orders o ON o.order_id = ds.order_id
        INNER JOIN dbo.drivers d ON d.driver_code = :driver_id
        WHERE o.order_number = :order_id;
        """,
        {"order_id": order_id, "driver_id": driver_id},
    )

    return schedule_updated >= 0


def update_driver_status(conn, driver_id: str, status: str) -> int:
    return execute_sql(
        conn,
        """
        UPDATE dbo.drivers
        SET driver_status = :status
        WHERE driver_code = :driver_id;
        """,
        {"driver_id": driver_id, "status": status},
    )


def update_delivery_status(conn, delivery_id: str, status: str) -> int:
    affected = execute_sql(
        conn,
        """
        UPDATE dbo.delivery_schedules
        SET delivery_status = :status
        WHERE delivery_number = :delivery_id;
        """,
        {"delivery_id": delivery_id, "status": status},
    )
    if affected:
        execute_sql(
            conn,
            """
            UPDATE o
            SET o.order_status = CASE
                WHEN :status = 'completed' THEN 'delivered'
                WHEN :status IN ('in-progress', 'scheduled', 'delayed') THEN 'shipped'
                ELSE o.order_status
            END
            FROM dbo.orders o
            INNER JOIN dbo.delivery_schedules ds ON ds.order_id = o.order_id
            WHERE ds.delivery_number = :delivery_id;
            """,
            {"delivery_id": delivery_id, "status": status},
        )
    return affected


def report_delivery_delay(conn, delivery_id: str, reason: str, new_eta: str) -> int:
    return execute_sql(
        conn,
        """
        UPDATE dbo.delivery_schedules
        SET
            delivery_status = 'delayed',
            estimated_arrival = TRY_CONVERT(datetime2, :new_eta),
            route_notes = CONCAT(COALESCE(route_notes, ''), CASE WHEN COALESCE(route_notes, '') = '' THEN '' ELSE '; ' END, 'Delay: ', :reason)
        WHERE delivery_number = :delivery_id;
        """,
        {"delivery_id": delivery_id, "reason": reason, "new_eta": new_eta},
    )


def reassign_delivery_driver(conn, delivery_id: str, new_driver_id: str) -> bool:
    old_driver_rows = execute_sql(
        conn,
        """
        UPDATE d
        SET d.driver_status = 'available'
        FROM dbo.drivers d
        INNER JOIN dbo.delivery_schedules ds ON ds.driver_id = d.driver_id
        WHERE ds.delivery_number = :delivery_id;
        """,
        {"delivery_id": delivery_id},
    )

    new_driver_ok = execute_sql(
        conn,
        """
        UPDATE dbo.drivers
        SET driver_status = 'on-delivery'
        WHERE driver_code = :new_driver_id
          AND driver_status = 'available';
        """,
        {"new_driver_id": new_driver_id},
    )
    if new_driver_ok == 0:
        return False

    delivery_ok = execute_sql(
        conn,
        """
        UPDATE ds
        SET
            ds.driver_id = d.driver_id,
            ds.delivery_status = CASE WHEN ds.delivery_status = 'delayed' THEN 'in-progress' ELSE ds.delivery_status END
        FROM dbo.delivery_schedules ds
        INNER JOIN dbo.drivers d ON d.driver_code = :new_driver_id
        WHERE ds.delivery_number = :delivery_id;
        """,
        {"delivery_id": delivery_id, "new_driver_id": new_driver_id},
    )

    if delivery_ok == 0:
        execute_sql(
            conn,
            """
            UPDATE dbo.drivers SET driver_status = 'available' WHERE driver_code = :new_driver_id;
            """,
            {"new_driver_id": new_driver_id},
        )
        return False

    return old_driver_rows >= 0


def mark_pod_signature_collected(conn, pod_id: str) -> int:
    return execute_sql(
        conn,
        """
        UPDATE dbo.delivery_proofs
        SET signature_collected = 1
        WHERE pod_number = :pod_id;
        """,
        {"pod_id": pod_id},
    )


def mark_pod_photo_uploaded(conn, pod_id: str) -> int:
    return execute_sql(
        conn,
        """
        UPDATE dbo.delivery_proofs
        SET photo_uploaded = 1
        WHERE pod_number = :pod_id;
        """,
        {"pod_id": pod_id},
    )


def complete_pod(conn, pod_id: str) -> int:
    affected = execute_sql(
        conn,
        """
        UPDATE dbo.delivery_proofs
        SET
            signature_collected = 1,
            photo_uploaded = 1,
            completed_at = COALESCE(completed_at, SYSUTCDATETIME())
        WHERE pod_number = :pod_id;
        """,
        {"pod_id": pod_id},
    )
    if affected:
        execute_sql(
            conn,
            """
            UPDATE ds
            SET ds.delivery_status = 'completed'
            FROM dbo.delivery_schedules ds
            INNER JOIN dbo.delivery_proofs dp ON dp.delivery_id = ds.delivery_id
            WHERE dp.pod_number = :pod_id;
            """,
            {"pod_id": pod_id},
        )
    return affected


def _resolve_category_id(conn, category_name: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 category_id AS categoryId
        FROM dbo.product_categories
        WHERE category_name = :category_name;
        """,
        {"category_name": category_name},
    )
    if not rows:
        return None
    return int(rows[0]["categoryId"])


def _resolve_rdc_id(conn, rdc_name: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 rdc_id AS rdcId
        FROM dbo.rdc_locations
        WHERE rdc_name = :rdc_name;
        """,
        {"rdc_name": rdc_name},
    )
    if not rows:
        return None
    return int(rows[0]["rdcId"])


def create_product(
    conn,
    *,
    name: str,
    category: str,
    price: float,
    stock: int,
    sku: str,
    rdc_location: str,
    image_url: str,
    unit: str = "pc",
    min_order: int = 1,
) -> int:
    category_id = _resolve_category_id(conn, category)
    if category_id is None:
        raise ValueError("Invalid product category")

    rdc_id = _resolve_rdc_id(conn, rdc_location)
    if rdc_id is None:
        raise ValueError("Invalid RDC location")

    existing = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 1 AS hit
        FROM dbo.products
        WHERE sku = :sku;
        """,
        {"sku": sku},
    )
    if existing:
        raise ValueError("SKU already exists")

    product_code = f"PRD-{secrets.randbelow(1000000):06d}"
    execute_sql(
        conn,
        """
        INSERT INTO dbo.products
        (
            product_code,
            product_name,
            category_id,
            unit_price,
            sku,
            image_url,
            unit_of_measure,
            min_order_qty
        )
        VALUES
        (
            :product_code,
            :product_name,
            :category_id,
            :unit_price,
            :sku,
            :image_url,
            :unit_of_measure,
            :min_order_qty
        );
        """,
        {
            "product_code": product_code,
            "product_name": name,
            "category_id": category_id,
            "unit_price": price,
            "sku": sku,
            "image_url": image_url,
            "unit_of_measure": unit or "pc",
            "min_order_qty": max(1, int(min_order)),
        },
    )

    product_row = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 product_id AS productId
        FROM dbo.products
        WHERE product_code = :product_code;
        """,
        {"product_code": product_code},
    )
    if not product_row:
        return 0

    product_id = int(product_row[0]["productId"])
    execute_sql(
        conn,
        """
        INSERT INTO dbo.inventory
        (
            product_id,
            rdc_id,
            on_hand_qty,
            reserved_qty
        )
        VALUES
        (
            :product_id,
            :rdc_id,
            :on_hand_qty,
            0
        );
        """,
        {
            "product_id": product_id,
            "rdc_id": rdc_id,
            "on_hand_qty": max(0, int(stock)),
        },
    )

    return 1


def update_product(
    conn,
    *,
    product_code: str,
    name: str,
    category: str,
    price: float,
    stock: int,
    sku: str,
    rdc_location: str,
    image_url: str,
    unit: str = "pc",
    min_order: int = 1,
) -> int:
    category_id = _resolve_category_id(conn, category)
    if category_id is None:
        raise ValueError("Invalid product category")

    rdc_id = _resolve_rdc_id(conn, rdc_location)
    if rdc_id is None:
        raise ValueError("Invalid RDC location")

    sku_conflict = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 1 AS hit
        FROM dbo.products
        WHERE sku = :sku
          AND product_code <> :product_code;
        """,
        {"sku": sku, "product_code": product_code},
    )
    if sku_conflict:
        raise ValueError("SKU already exists")

    affected = execute_sql(
        conn,
        """
        UPDATE dbo.products
        SET
            product_name = :product_name,
            category_id = :category_id,
            unit_price = :unit_price,
            sku = :sku,
            image_url = :image_url,
            unit_of_measure = :unit_of_measure,
            min_order_qty = :min_order_qty
        WHERE product_code = :product_code;
        """,
        {
            "product_code": product_code,
            "product_name": name,
            "category_id": category_id,
            "unit_price": price,
            "sku": sku,
            "image_url": image_url,
            "unit_of_measure": unit or "pc",
            "min_order_qty": max(1, int(min_order)),
        },
    )
    if affected == 0:
        return 0

    inventory_updated = execute_sql(
        conn,
        """
        UPDATE i
        SET
            i.rdc_id = :rdc_id,
            i.on_hand_qty = :on_hand_qty
        FROM dbo.inventory i
        INNER JOIN dbo.products p ON p.product_id = i.product_id
        WHERE p.product_code = :product_code;
        """,
        {
            "rdc_id": rdc_id,
            "on_hand_qty": max(0, int(stock)),
            "product_code": product_code,
        },
    )
    if inventory_updated == 0:
        execute_sql(
            conn,
            """
            INSERT INTO dbo.inventory (product_id, rdc_id, on_hand_qty, reserved_qty)
            SELECT TOP 1 p.product_id, :rdc_id, :on_hand_qty, 0
            FROM dbo.products p
            WHERE p.product_code = :product_code;
            """,
            {
                "rdc_id": rdc_id,
                "on_hand_qty": max(0, int(stock)),
                "product_code": product_code,
            },
        )

    return affected


def delete_product(conn, product_code: str) -> int:
    """Hard-delete a product from DB, including direct FK-dependent rows."""
    try:
        with _db_engine.begin() as del_conn:
            # Delete dependent rows in FK-safe order before deleting the product.
            execute_sql(
                del_conn,
                """
                DELETE pp
                FROM dbo.promotion_products pp
                INNER JOIN dbo.products p ON p.product_id = pp.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            execute_sql(
                del_conn,
                """
                DELETE lsr
                FROM dbo.low_stock_requests lsr
                INNER JOIN dbo.products p ON p.product_id = lsr.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            execute_sql(
                del_conn,
                """
                DELETE sti
                FROM dbo.stock_transfer_items sti
                INNER JOIN dbo.products p ON p.product_id = sti.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            execute_sql(
                del_conn,
                """
                DELETE wal
                FROM dbo.warehouse_activity_logs wal
                INNER JOIN dbo.products p ON p.product_id = wal.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            execute_sql(
                del_conn,
                """
                DELETE oi
                FROM dbo.order_items oi
                INNER JOIN dbo.products p ON p.product_id = oi.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            execute_sql(
                del_conn,
                """
                DELETE i
                FROM dbo.inventory i
                INNER JOIN dbo.products p ON p.product_id = i.product_id
                WHERE p.product_code = :product_code;
                """,
                {"product_code": product_code},
            )
            return execute_sql(
                del_conn,
                "DELETE FROM dbo.products WHERE product_code = :product_code;",
                {"product_code": product_code},
            )
    except Exception:
        return -1


def _resolve_user_id_by_username(conn, username: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 user_id AS userId
        FROM dbo.users
        WHERE username = :username;
        """,
        {"username": username},
    )
    if not rows:
        return None
    return int(rows[0]["userId"])


def _sync_promotion_products(conn, promotion_id: int, product_codes: list[str]) -> None:
    execute_sql(
        conn,
        "DELETE FROM dbo.promotion_products WHERE promotion_id = :promotion_id;",
        {"promotion_id": promotion_id},
    )

    seen: set[str] = set()
    for raw_code in product_codes:
        code = (raw_code or "").strip()
        if not code or code in seen:
            continue
        seen.add(code)
        rows = fetch_all_dict(
            conn,
            """
            SELECT TOP 1 product_id AS productId
            FROM dbo.products
            WHERE product_code = :product_code;
            """,
            {"product_code": code},
        )
        if not rows:
            raise ValueError(f"Invalid product code: {code}")
        execute_sql(
            conn,
            """
            INSERT INTO dbo.promotion_products (promotion_id, product_id)
            VALUES (:promotion_id, :product_id);
            """,
            {
                "promotion_id": promotion_id,
                "product_id": int(rows[0]["productId"]),
            },
        )


def create_promotion(
    conn,
    *,
    name: str,
    description: str,
    promo_type: str,
    value: float,
    start_date: str,
    end_date: str,
    status: str,
    min_order: float,
    applicable_products: list[str],
    created_by_username: str,
) -> int:
    created_by_user_id = _resolve_user_id_by_username(conn, created_by_username)
    if created_by_user_id is None:
        raise ValueError("Invalid creator account")

    promotion_code = f"PROMO-{secrets.randbelow(1000000):06d}"
    execute_sql(
        conn,
        """
        INSERT INTO dbo.promotions
        (
            promotion_code,
            promotion_name,
            description,
            promotion_type,
            discount_value,
            start_date,
            end_date,
            promotion_status,
            minimum_order_amount,
            is_global,
            created_by_user_id
        )
        VALUES
        (
            :promotion_code,
            :promotion_name,
            :description,
            :promotion_type,
            :discount_value,
            TRY_CONVERT(date, :start_date),
            TRY_CONVERT(date, :end_date),
            :promotion_status,
            :minimum_order_amount,
            :is_global,
            :created_by_user_id
        );
        """,
        {
            "promotion_code": promotion_code,
            "promotion_name": name,
            "description": description,
            "promotion_type": promo_type,
            "discount_value": value,
            "start_date": start_date,
            "end_date": end_date,
            "promotion_status": status,
            "minimum_order_amount": min_order,
            "is_global": 0 if applicable_products else 1,
            "created_by_user_id": created_by_user_id,
        },
    )

    promo_row = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 promotion_id AS promotionId
        FROM dbo.promotions
        WHERE promotion_code = :promotion_code;
        """,
        {"promotion_code": promotion_code},
    )
    if not promo_row:
        return 0

    promotion_id = int(promo_row[0]["promotionId"])
    _sync_promotion_products(conn, promotion_id, applicable_products)
    return 1


def update_promotion(
    conn,
    *,
    promotion_code: str,
    name: str,
    description: str,
    promo_type: str,
    value: float,
    start_date: str,
    end_date: str,
    status: str,
    min_order: float,
    applicable_products: list[str],
) -> int:
    affected = execute_sql(
        conn,
        """
        UPDATE dbo.promotions
        SET
            promotion_name = :promotion_name,
            description = :description,
            promotion_type = :promotion_type,
            discount_value = :discount_value,
            start_date = TRY_CONVERT(date, :start_date),
            end_date = TRY_CONVERT(date, :end_date),
            promotion_status = :promotion_status,
            minimum_order_amount = :minimum_order_amount,
            is_global = :is_global,
            updated_at = SYSUTCDATETIME()
        WHERE promotion_code = :promotion_code;
        """,
        {
            "promotion_code": promotion_code,
            "promotion_name": name,
            "description": description,
            "promotion_type": promo_type,
            "discount_value": value,
            "start_date": start_date,
            "end_date": end_date,
            "promotion_status": status,
            "minimum_order_amount": min_order,
            "is_global": 0 if applicable_products else 1,
        },
    )
    if affected == 0:
        return 0

    row = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 promotion_id AS promotionId
        FROM dbo.promotions
        WHERE promotion_code = :promotion_code;
        """,
        {"promotion_code": promotion_code},
    )
    if not row:
        return 0
    _sync_promotion_products(conn, int(row[0]["promotionId"]), applicable_products)
    return affected


def delete_promotion(conn, promotion_code: str) -> int:
    row = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 promotion_id AS promotionId
        FROM dbo.promotions
        WHERE promotion_code = :promotion_code;
        """,
        {"promotion_code": promotion_code},
    )
    if not row:
        return 0

    promotion_id = int(row[0]["promotionId"])
    execute_sql(
        conn,
        "DELETE FROM dbo.promotion_products WHERE promotion_id = :promotion_id;",
        {"promotion_id": promotion_id},
    )
    return execute_sql(
        conn,
        "DELETE FROM dbo.promotions WHERE promotion_id = :promotion_id;",
        {"promotion_id": promotion_id},
    )


def mark_notification_read(conn, notification_id: str, username: str) -> bool:
    inserted = execute_sql(
        conn,
        """
        MERGE dbo.user_notifications AS target
        USING (
            SELECT n.notification_id, u.user_id
            FROM dbo.notifications n
            INNER JOIN dbo.users u ON u.username = :username
            WHERE n.notification_code = :notification_id
        ) AS src
        ON target.notification_id = src.notification_id AND target.user_id = src.user_id
        WHEN MATCHED THEN
            UPDATE SET is_read = 1, read_at = COALESCE(target.read_at, SYSUTCDATETIME())
        WHEN NOT MATCHED THEN
            INSERT (notification_id, user_id, is_read, read_at)
            VALUES (src.notification_id, src.user_id, 1, SYSUTCDATETIME());
        """,
        {"notification_id": notification_id, "username": username},
    )
    return inserted >= 0


def mark_all_notifications_read(conn, username: str, role: str | None = None) -> int:
    role_filter = ""
    params: dict[str, str] = {"username": username}
    if role:
        role_filter = "AND r.role_code = :role"
        params["role"] = role

    return execute_sql(
        conn,
        f"""
        MERGE dbo.user_notifications AS target
        USING (
            SELECT DISTINCT n.notification_id, u.user_id
            FROM dbo.notifications n
            INNER JOIN dbo.notification_roles nr ON nr.notification_id = n.notification_id
            INNER JOIN dbo.roles r ON r.role_id = nr.role_id
            INNER JOIN dbo.users u ON u.username = :username
            WHERE 1=1 {role_filter}
        ) AS src
        ON target.notification_id = src.notification_id AND target.user_id = src.user_id
        WHEN MATCHED THEN
            UPDATE SET is_read = 1, read_at = COALESCE(target.read_at, SYSUTCDATETIME())
        WHEN NOT MATCHED THEN
            INSERT (notification_id, user_id, is_read, read_at)
            VALUES (src.notification_id, src.user_id, 1, SYSUTCDATETIME());
        """,
        params,
    )


def _stable_factor(seed: str) -> float:
    total = sum(ord(ch) for ch in seed)
    # Keep savings deterministic and bounded between 0.10 and 0.22.
    return 0.10 + ((total % 13) / 100)


def _minutes_from_eta(value: str | None) -> int:
    if not value:
        return 45
    raw = value.strip()
    if not raw:
        return 45
    try:
        eta = datetime.fromisoformat(raw.replace(" ", "T"))
    except ValueError:
        return 45
    minutes = int((eta - datetime.utcnow()).total_seconds() / 60)
    return max(15, min(minutes, 240))


def get_route_optimizations(conn, route_ids: list[str] | None = None) -> list[dict]:
    params: dict[str, object] = {}
    where_clause = ""
    if route_ids:
        placeholders: list[str] = []
        for idx, route_id in enumerate(route_ids):
            key = f"route_id_{idx}"
            placeholders.append(f":{key}")
            params[key] = route_id
        where_clause = f" AND ds.delivery_number IN ({', '.join(placeholders)})"

    rows = fetch_all_dict(
        conn,
        f"""
        SELECT
            ds.delivery_number AS routeId,
            ISNULL(staff_u.display_name, 'Unassigned Driver') AS driverName,
            ISNULL(v.vehicle_code, 'N/A') AS vehicleId,
            ISNULL(ds.route_name, 'RDC Route') AS routeName,
            ISNULL(ds.customer_name_snapshot, 'Customer') AS customerName,
            ISNULL(ds.destination_address, 'Destination') AS destination,
            CONVERT(varchar(16), ds.estimated_arrival, 120) AS estimatedArrival,
            ds.delivery_status AS status
        FROM dbo.delivery_schedules ds
        LEFT JOIN dbo.drivers d ON d.driver_id = ds.driver_id
        LEFT JOIN dbo.staff_profiles sp ON sp.staff_id = d.staff_id
        LEFT JOIN dbo.users staff_u ON staff_u.user_id = sp.user_id
        LEFT JOIN dbo.vehicles v ON v.vehicle_id = ds.vehicle_id
        WHERE ds.delivery_status IN ('scheduled', 'in-progress', 'delayed')
        {where_clause}
        ORDER BY ds.scheduled_date DESC;
        """,
        params,
    )

    results: list[dict] = []
    for row in rows:
        route_id = row["routeId"]
        eta_minutes = _minutes_from_eta(row.get("estimatedArrival"))
        original_distance = round(max(8.0, eta_minutes / 5.0), 1)
        original_time = max(20, eta_minutes)
        saving_factor = _stable_factor(route_id)
        optimized_distance = round(original_distance * (1 - saving_factor), 1)
        optimized_time = int(round(original_time * (1 - saving_factor)))
        distance_saved = max(0.0, original_distance - optimized_distance)

        results.append(
            {
                "routeId": route_id,
                "driverName": row["driverName"],
                "vehicleId": row["vehicleId"],
                "originalWaypoints": [
                    {
                        "id": f"{route_id}-start",
                        "name": row["routeName"].split("->")[0].strip() or "RDC",
                        "address": row["routeName"],
                        "lat": 14.56,
                        "lng": 121.02,
                        "order": 1,
                        "estimatedTime": "08:00",
                    },
                    {
                        "id": f"{route_id}-end",
                        "name": row["customerName"],
                        "address": row["destination"],
                        "lat": 14.60,
                        "lng": 120.98,
                        "order": 2,
                        "estimatedTime": "09:00",
                    },
                ],
                "optimizedWaypoints": [
                    {
                        "id": f"{route_id}-start",
                        "name": row["routeName"].split("->")[0].strip() or "RDC",
                        "address": row["routeName"],
                        "lat": 14.56,
                        "lng": 121.02,
                        "order": 1,
                        "estimatedTime": "08:00",
                    },
                    {
                        "id": f"{route_id}-end",
                        "name": row["customerName"],
                        "address": row["destination"],
                        "lat": 14.60,
                        "lng": 120.98,
                        "order": 2,
                        "estimatedTime": "08:45",
                    },
                ],
                "originalDistance": original_distance,
                "optimizedDistance": optimized_distance,
                "originalTime": original_time,
                "optimizedTime": optimized_time,
                "fuelSaved": round(distance_saved * 15.5, 2),
                "co2Reduced": round(distance_saved * 2.2, 2),
            }
        )
    return results


def apply_route_optimizations(conn, route_ids: list[str]) -> int:
    if not route_ids:
        return 0

    placeholders: list[str] = []
    params: dict[str, object] = {"note": f"Optimized at {datetime.utcnow().isoformat(timespec='seconds')}Z"}
    for idx, route_id in enumerate(route_ids):
        key = f"route_id_{idx}"
        placeholders.append(f":{key}")
        params[key] = route_id

    return execute_sql(
        conn,
        f"""
        UPDATE dbo.delivery_schedules
        SET route_notes = CONCAT(
            COALESCE(route_notes, ''),
            CASE WHEN COALESCE(route_notes, '') = '' THEN '' ELSE '; ' END,
            :note
        )
        WHERE delivery_number IN ({', '.join(placeholders)});
        """,
        params,
    )


def update_current_user_profile(
    conn,
    username: str,
    display_name: str | None = None,
    email: str | None = None,
    phone: str | None = None,
    location: str | None = None,
    password: str | None = None,
) -> dict | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1
            u.user_id AS userId,
            u.display_name AS displayName,
            u.email,
            COALESCE(u.phone_number, '') AS phone,
            c.customer_id AS customerId,
            COALESCE(c.location_text, '') AS location
        FROM dbo.users u
        LEFT JOIN dbo.customers c ON c.user_id = u.user_id
        WHERE u.username = :username;
        """,
        {"username": username},
    )
    if not rows:
        return None

    row = rows[0]
    next_display_name = row["displayName"]
    if display_name is not None and display_name.strip():
        next_display_name = display_name.strip()

    next_email = row["email"]
    if email is not None and email.strip():
        next_email = email.strip()

    next_phone = row.get("phone", "")
    if phone is not None:
        next_phone = phone.strip()

    next_location = row.get("location", "")
    if location is not None:
        next_location = location.strip()

    password_hash = _hash_password(password) if password else None

    execute_sql(
        conn,
        """
        UPDATE dbo.users
        SET
            display_name = :display_name,
            email = :email,
            phone_number = :phone_number,
            password_hash = COALESCE(:password_hash, password_hash),
            updated_at = SYSUTCDATETIME()
        WHERE user_id = :user_id;
        """,
        {
            "user_id": row["userId"],
            "display_name": next_display_name,
            "email": next_email,
            "phone_number": next_phone,
            "password_hash": password_hash,
        },
    )

    if row.get("customerId") is not None:
        execute_sql(
            conn,
            """
            UPDATE dbo.customers
            SET location_text = :location_text
            WHERE customer_id = :customer_id;
            """,
            {"customer_id": row["customerId"], "location_text": next_location},
        )

    return {
        "displayName": next_display_name,
        "email": next_email,
        "phone": next_phone,
        "location": next_location,
    }


def _get_user_row(conn, user_id: str) -> dict | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 user_id AS userId, display_name AS displayName, email, account_status AS status
        FROM dbo.users WHERE user_id = :user_id;
        """,
        {"user_id": user_id},
    )
    return rows[0] if rows else None


def approve_user(conn, user_id: str) -> dict | None:
    user = _get_user_row(conn, user_id)
    if not user:
        return None
    execute_sql(
        conn,
        "UPDATE dbo.users SET account_status = 'active', updated_at = SYSUTCDATETIME() WHERE user_id = :user_id;",
        {"user_id": user_id},
    )
    threading.Thread(
        target=send_account_approval_email,
        args=(user["email"], user["displayName"]),
        daemon=True,
    ).start()
    return {"userId": user_id, "status": "active"}


def reject_user(conn, user_id: str, reason: str = "") -> dict | None:
    user = _get_user_row(conn, user_id)
    if not user:
        return None
    execute_sql(
        conn,
        "UPDATE dbo.users SET account_status = 'rejected', updated_at = SYSUTCDATETIME() WHERE user_id = :user_id;",
        {"user_id": user_id},
    )
    threading.Thread(
        target=send_account_rejection_email,
        args=(user["email"], user["displayName"], reason),
        daemon=True,
    ).start()
    return {"userId": user_id, "status": "rejected"}


def reset_user_password_by_admin(conn, user_id: str) -> dict | None:
    user = _get_user_row(conn, user_id)
    if not user:
        return None
    alphabet = string.ascii_letters + string.digits
    temp_password = "".join(secrets.choice(alphabet) for _ in range(12))
    execute_sql(
        conn,
        "UPDATE dbo.users SET password_hash = :password_hash, updated_at = SYSUTCDATETIME() WHERE user_id = :user_id;",
        {"user_id": user_id, "password_hash": _hash_password(temp_password)},
    )
    threading.Thread(
        target=send_admin_password_reset_email,
        args=(user["email"], user["displayName"], temp_password),
        daemon=True,
    ).start()
    return {"userId": user_id, "tempPasswordSent": True}


def set_user_status(conn, user_id: str, status: str) -> int:
    user = _get_user_row(conn, user_id)
    if not user:
        return 0

    affected = execute_sql(
        conn,
        "UPDATE dbo.users SET account_status = :status, updated_at = SYSUTCDATETIME() WHERE user_id = :user_id;",
        {"user_id": user_id, "status": status},
    )

    # Notify user only when the account status transitions.
    if affected > 0 and status == "inactive" and user.get("status") != "inactive":
        threading.Thread(
            target=send_account_disabled_email,
            args=(user["email"], user["displayName"]),
            daemon=True,
        ).start()
    if affected > 0 and status == "active" and user.get("status") != "active":
        threading.Thread(
            target=send_account_enabled_email,
            args=(user["email"], user["displayName"]),
            daemon=True,
        ).start()

    return affected


def delete_user(conn, user_id: str) -> int:
    """Hard-delete a user.

    First removes safe leaf-table rows (notifications) that would block deletion,
    then deletes from dbo.users.  If business-data FK constraints still prevent
    deletion (e.g. orders, deliveries) the function returns -1 so the caller
    can surface a meaningful error to the client.

    Uses its own isolated connection so any FK failure does not poison the
    shared `conn` passed in from the router.
    """
    try:
        with _db_engine.begin() as del_conn:
            # Remove safe child records that would block the DELETE
            execute_sql(del_conn, "DELETE FROM dbo.user_notifications WHERE user_id = :uid;", {"uid": user_id})
            return execute_sql(del_conn, "DELETE FROM dbo.users WHERE user_id = :user_id;", {"user_id": user_id})
    except Exception:
        # User has business data (orders, deliveries, …) — cannot hard-delete
        return -1


# ── Warehouse / RDC Actions ────────────────────────────────────────────────────

def _resolve_rdc_id_by_name(conn, rdc_name: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 rdc_id AS rdcId FROM dbo.rdc_locations WHERE rdc_name = :rdc_name;
        """,
        {"rdc_name": rdc_name},
    )
    return int(rows[0]["rdcId"]) if rows else None


def _resolve_product_id_by_code(conn, product_code: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 product_id AS productId FROM dbo.products WHERE product_code = :product_code;
        """,
        {"product_code": product_code},
    )
    return int(rows[0]["productId"]) if rows else None


def _resolve_user_id_by_username2(conn, username: str) -> int | None:
    rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 user_id AS userId FROM dbo.users WHERE username = :username;
        """,
        {"username": username},
    )
    return int(rows[0]["userId"]) if rows else None


def create_stock_transfer(
    conn,
    *,
    from_rdc_name: str,
    to_rdc_name: str,
    product_code: str,
    quantity: int,
    requested_by_username: str,
) -> str:
    """Create a new inter-RDC stock transfer request and return the transfer_number."""
    from_rdc_id = _resolve_rdc_id_by_name(conn, from_rdc_name)
    if from_rdc_id is None:
        raise ValueError(f"Unknown source RDC: {from_rdc_name}")
    to_rdc_id = _resolve_rdc_id_by_name(conn, to_rdc_name)
    if to_rdc_id is None:
        raise ValueError(f"Unknown destination RDC: {to_rdc_name}")
    product_id = _resolve_product_id_by_code(conn, product_code)
    if product_id is None:
        raise ValueError(f"Unknown product code: {product_code}")
    user_id = _resolve_user_id_by_username2(conn, requested_by_username)
    if user_id is None:
        raise ValueError("Invalid requesting user")

    transfer_number = f"STR-{secrets.randbelow(1000000):06d}"
    execute_sql(
        conn,
        """
        INSERT INTO dbo.stock_transfer_requests
        (transfer_number, from_rdc_id, to_rdc_id, request_status, requested_by_user_id, requested_at)
        VALUES
        (:transfer_number, :from_rdc_id, :to_rdc_id, 'pending', :user_id, SYSUTCDATETIME());
        """,
        {
            "transfer_number": transfer_number,
            "from_rdc_id": from_rdc_id,
            "to_rdc_id": to_rdc_id,
            "user_id": user_id,
        },
    )

    req_row = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 stock_transfer_request_id AS reqId
        FROM dbo.stock_transfer_requests
        WHERE transfer_number = :transfer_number;
        """,
        {"transfer_number": transfer_number},
    )
    if not req_row:
        raise RuntimeError("Failed to insert stock transfer request")

    req_id = int(req_row[0]["reqId"])
    execute_sql(
        conn,
        """
        INSERT INTO dbo.stock_transfer_items
        (stock_transfer_request_id, product_id, quantity)
        VALUES (:req_id, :product_id, :quantity);
        """,
        {"req_id": req_id, "product_id": product_id, "quantity": max(1, int(quantity))},
    )
    return transfer_number


def update_stock_transfer_status(
    conn,
    *,
    transfer_number: str,
    status: str,
    approved_by_username: str | None = None,
) -> int:
    """Approve or reject a stock transfer request."""
    approver_id: int | None = None
    if approved_by_username:
        approver_id = _resolve_user_id_by_username2(conn, approved_by_username)

    if status == "approved" and approver_id is not None:
        return execute_sql(
            conn,
            """
            UPDATE dbo.stock_transfer_requests
            SET
                request_status = :status,
                approved_by_user_id = :approver_id,
                approved_at = SYSUTCDATETIME()
            WHERE transfer_number = :transfer_number;
            """,
            {"transfer_number": transfer_number, "status": status, "approver_id": approver_id},
        )
    return execute_sql(
        conn,
        """
        UPDATE dbo.stock_transfer_requests
        SET request_status = :status
        WHERE transfer_number = :transfer_number;
        """,
        {"transfer_number": transfer_number, "status": status},
    )


def create_low_stock_request(
    conn,
    *,
    product_code: str,
    rdc_name: str,
    current_stock: int,
    requested_qty: int,
    notes: str,
    requested_by_username: str,
) -> str:
    """Create a new low-stock / restock request and return the request_number."""
    product_id = _resolve_product_id_by_code(conn, product_code)
    if product_id is None:
        raise ValueError(f"Unknown product code: {product_code}")
    rdc_id = _resolve_rdc_id_by_name(conn, rdc_name)
    if rdc_id is None:
        raise ValueError(f"Unknown RDC: {rdc_name}")
    user_id = _resolve_user_id_by_username2(conn, requested_by_username)
    if user_id is None:
        raise ValueError("Invalid requesting user")

    request_number = f"LSR-{secrets.randbelow(1000000):06d}"
    execute_sql(
        conn,
        """
        INSERT INTO dbo.low_stock_requests
        (request_number, product_id, rdc_id, current_stock_qty, requested_qty,
         request_status, requested_by_user_id, requested_at, notes)
        VALUES
        (:request_number, :product_id, :rdc_id, :current_stock, :requested_qty,
         'pending', :user_id, SYSUTCDATETIME(), :notes);
        """,
        {
            "request_number": request_number,
            "product_id": product_id,
            "rdc_id": rdc_id,
            "current_stock": max(0, int(current_stock)),
            "requested_qty": max(1, int(requested_qty)),
            "user_id": user_id,
            "notes": (notes or "").strip(),
        },
    )
    return request_number


def adjust_inventory(
    conn,
    *,
    product_code: str,
    rdc_name: str,
    quantity: int,
    adjustment_type: str,
    notes: str,
    performed_by_username: str,
) -> int:
    """Adjust on-hand inventory and record a transaction."""
    product_id = _resolve_product_id_by_code(conn, product_code)
    if product_id is None:
        raise ValueError(f"Unknown product code: {product_code}")
    rdc_id = _resolve_rdc_id_by_name(conn, rdc_name)
    if rdc_id is None:
        raise ValueError(f"Unknown RDC: {rdc_name}")
    user_id = _resolve_user_id_by_username2(conn, performed_by_username)
    if user_id is None:
        raise ValueError("Invalid performing user")

    # Resolve inventory row
    inv_rows = fetch_all_dict(
        conn,
        """
        SELECT TOP 1 inventory_id AS invId, on_hand_qty AS onHand
        FROM dbo.inventory
        WHERE product_id = :product_id AND rdc_id = :rdc_id;
        """,
        {"product_id": product_id, "rdc_id": rdc_id},
    )
    if not inv_rows:
        raise ValueError("Inventory record not found for this product/RDC")

    inv_id = int(inv_rows[0]["invId"])
    on_hand = int(inv_rows[0]["onHand"])

    # Calculate new quantity
    qty = int(quantity)
    if adjustment_type == "add":
        new_qty = on_hand + qty
    elif adjustment_type == "remove":
        new_qty = max(0, on_hand - qty)
    else:
        # 'set' — direct override
        new_qty = max(0, qty)

    execute_sql(
        conn,
        """
        UPDATE dbo.inventory SET on_hand_qty = :new_qty WHERE inventory_id = :inv_id;
        """,
        {"new_qty": new_qty, "inv_id": inv_id},
    )

    transaction_number = f"TXN-{secrets.randbelow(1000000):06d}"
    ref_notes = (notes or f"{adjustment_type} adjustment").strip()
    affected = execute_sql(
        conn,
        """
        INSERT INTO dbo.inventory_transactions
        (transaction_number, inventory_id, movement_type, quantity,
         reference_code, performed_by_user_id, transaction_at)
        VALUES
        (:txn_num, :inv_id, :movement_type, :qty,
         :reference_code, :user_id, SYSUTCDATETIME());
        """,
        {
            "txn_num": transaction_number,
            "inv_id": inv_id,
            "movement_type": adjustment_type,
            "qty": abs(qty),
            "reference_code": ref_notes[:100],
            "user_id": user_id,
        },
    )
    return affected


def update_rdc_location(
    conn,
    *,
    rdc_id: int,
    rdc_name: str,
    address: str,
    manager_name: str,
    contact_phone: str,
) -> int:
    """Update editable fields of an RDC location row."""
    affected = execute_sql(
        conn,
        """
        UPDATE dbo.rdc_locations
        SET rdc_name = :rdc_name,
            address_line1 = :address,
            manager_name = :manager_name,
            contact_phone = :contact_phone
        WHERE rdc_id = :rdc_id;
        """,
        {
            "rdc_id": rdc_id,
            "rdc_name": rdc_name,
            "address": address,
            "manager_name": manager_name,
            "contact_phone": contact_phone,
        },
    )
    return affected
