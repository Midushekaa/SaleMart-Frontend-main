from __future__ import annotations

from collections import defaultdict
from datetime import datetime

from app.db import fetch_all_dict
from app.services.admin_config import (
    ensure_admin_support_tables,
    load_admin_notification_rules,
    load_admin_roles,
    load_admin_security_settings,
    load_admin_system_settings,
)


KNOWN_LOCATION_COORDS: list[tuple[str, tuple[float, float]]] = [
    ("metro manila rdc", (14.5547, 121.0244)),
    ("makati", (14.5547, 121.0244)),
    ("manila", (14.5995, 120.9842)),
    ("tondo", (14.6167, 120.9667)),
    ("quezon city", (14.6760, 121.0437)),
    ("novaliches", (14.7210, 121.0360)),
    ("taguig", (14.5176, 121.0509)),
    ("pasay", (14.5378, 120.9876)),
    ("caloocan", (14.6507, 120.9668)),
    ("cebu", (10.3157, 123.8854)),
    ("davao", (7.1907, 125.4553)),
    ("iloilo", (10.7202, 122.5621)),
    ("cagayan de oro", (8.4542, 124.6319)),
    ("cdo", (8.4542, 124.6319)),
]


def _coords_for_text(value: str | None) -> tuple[float, float] | None:
    normalized = (value or "").strip().lower()
    if not normalized:
        return None
    for key, coords in KNOWN_LOCATION_COORDS:
        if key in normalized:
            return coords
    return None


def _infer_destination_coords(destination: str | None, customer_location: str | None) -> tuple[float, float] | None:
    return _coords_for_text(destination) or _coords_for_text(customer_location)


def _to_iso_date(value):
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date().isoformat()
    return str(value)


def load_bootstrap(
    conn,
    role: str | None = None,
    username: str | None = None,
    user_id: str | None = None,
) -> dict:
    ensure_admin_support_tables(conn)

    product_category_rows = fetch_all_dict(
        conn,
        """
        SELECT category_name AS name
        FROM dbo.product_categories
        ORDER BY category_name;
        """,
    )
    product_categories = [str(row.get("name", "")).strip() for row in product_category_rows if row.get("name")]

    products = fetch_all_dict(
        conn,
        """
        SELECT
            p.product_code AS id,
            p.product_name AS name,
            pc.category_name AS category,
            CAST(p.unit_price AS float) AS price,
            i.on_hand_qty AS stock,
            i.reserved_qty AS reservedStock,
            p.sku,
            ISNULL(p.image_url, '') AS image,
            r.rdc_name AS rdcLocation,
            p.unit_of_measure AS unit,
            p.min_order_qty AS minOrder
        FROM dbo.products p
        INNER JOIN dbo.product_categories pc ON pc.category_id = p.category_id
        INNER JOIN dbo.inventory i ON i.product_id = p.product_id
        INNER JOIN dbo.rdc_locations r ON r.rdc_id = i.rdc_id
        WHERE ISNULL(p.is_active, 1) = 1
        ORDER BY p.product_code;
        """,
    )

    order_rows = fetch_all_dict(
        conn,
        """
        SELECT
            o.order_id,
            o.order_number AS id,
            c.customer_code AS customerId,
            o.store_name_snapshot AS customerName,
            o.order_status AS status,
            CONVERT(varchar(10), o.order_date, 23) AS [date],
            CAST(o.total_amount AS float) AS total,
            CONVERT(varchar(10), o.estimated_delivery_date, 23) AS deliveryDate,
            o.rdc_name_snapshot AS rdcSource,
            sp.staff_code AS salesRepId,
            d.driver_code AS driverId,
            o.payment_status AS paymentStatus
        FROM dbo.orders o
        INNER JOIN dbo.customers c ON c.customer_id = o.customer_id
        LEFT JOIN dbo.staff_profiles sp ON sp.staff_id = o.sales_rep_staff_id
        LEFT JOIN dbo.delivery_schedules ds ON ds.order_id = o.order_id
        LEFT JOIN dbo.drivers d ON d.driver_id = ds.driver_id
        ORDER BY o.order_date DESC, o.order_number DESC;
        """,
    )

    item_rows = fetch_all_dict(
        conn,
        """
        SELECT
            o.order_number AS orderNumber,
            p.product_code AS productId,
            oi.product_name_snapshot AS productName,
            oi.quantity,
            CAST(oi.unit_price AS float) AS price
        FROM dbo.order_items oi
        INNER JOIN dbo.orders o ON o.order_id = oi.order_id
        INNER JOIN dbo.products p ON p.product_id = oi.product_id
        ORDER BY o.order_number;
        """,
    )

    items_map: dict[str, list[dict]] = defaultdict(list)
    for item in item_rows:
        items_map[item["orderNumber"]].append(
            {
                "productId": item["productId"],
                "productName": item["productName"],
                "quantity": item["quantity"],
                "price": item["price"],
            }
        )

    orders = []
    for row in order_rows:
        row["items"] = items_map.get(row["id"], [])
        row.pop("order_id", None)
        orders.append(row)

    customers = fetch_all_dict(
        conn,
        """
        SELECT
            c.customer_code AS id,
            u.display_name AS name,
            c.store_name AS storeName,
            c.location_text AS location,
            u.phone_number AS phone,
            u.email,
            c.total_orders_count AS totalOrders,
            CAST(c.total_spent_amount AS float) AS totalSpent
        FROM dbo.customers c
        INNER JOIN dbo.users u ON u.user_id = c.user_id
        ORDER BY c.customer_code;
        """,
    )

    invoices = fetch_all_dict(
        conn,
        """
        SELECT
            i.invoice_number AS id,
            o.order_number AS orderId,
            i.customer_name_snapshot AS customerName,
            CAST(i.subtotal_amount AS float) AS amount,
            CAST(i.tax_amount AS float) AS tax,
            CAST(i.total_amount AS float) AS total,
            i.invoice_status AS status,
            CONVERT(varchar(10), i.issued_date, 23) AS issuedDate,
            CONVERT(varchar(10), i.due_date, 23) AS dueDate,
            CONVERT(varchar(10), i.paid_date, 23) AS paidDate
        FROM dbo.invoices i
        INNER JOIN dbo.orders o ON o.order_id = i.order_id
        ORDER BY i.issued_date DESC, i.invoice_number DESC;
        """,
    )

    payments = fetch_all_dict(
        conn,
        """
        SELECT
            p.payment_number AS id,
            i.invoice_number AS invoiceId,
            CAST(p.amount AS float) AS amount,
            p.payment_method AS method,
            CONVERT(varchar(10), p.payment_date, 23) AS [date],
            p.reference_number AS reference,
            p.payment_status AS status
        FROM dbo.payments p
        INNER JOIN dbo.invoices i ON i.invoice_id = p.invoice_id
        ORDER BY p.payment_date DESC, p.payment_number DESC;
        """,
    )

    promotions = fetch_all_dict(
        conn,
        """
        SELECT
            p.promotion_code AS id,
            p.promotion_name AS name,
            p.description,
            p.promotion_type AS type,
            CAST(p.discount_value AS float) AS value,
            CONVERT(varchar(10), p.start_date, 23) AS startDate,
            CONVERT(varchar(10), p.end_date, 23) AS endDate,
            p.promotion_status AS status,
            CAST(p.minimum_order_amount AS float) AS minOrder
        FROM dbo.promotions p
        ORDER BY p.start_date DESC;
        """,
    )
    promo_items = fetch_all_dict(
        conn,
        """
        SELECT pr.promotion_code AS promotionCode, pd.product_code AS productCode
        FROM dbo.promotion_products pp
        INNER JOIN dbo.promotions pr ON pr.promotion_id = pp.promotion_id
        INNER JOIN dbo.products pd ON pd.product_id = pp.product_id;
        """,
    )
    promo_map: dict[str, list[str]] = defaultdict(list)
    for pi in promo_items:
        promo_map[pi["promotionCode"]].append(pi["productCode"])
    for p in promotions:
        p["applicableProducts"] = promo_map.get(p["id"], [])

    complaints = fetch_all_dict(
        conn,
        """
        SELECT
            c.complaint_number AS id,
            cu.customer_code AS customerId,
            u.display_name AS customerName,
            o.order_number AS orderId,
            c.subject,
            c.description,
            c.complaint_status AS status,
            c.priority_level AS priority,
            CONVERT(varchar(10), c.created_at, 23) AS createdDate,
            CONVERT(varchar(10), c.resolved_at, 23) AS resolvedDate,
            assignee.display_name AS assignedTo
        FROM dbo.complaints c
        INNER JOIN dbo.customers cu ON cu.customer_id = c.customer_id
        INNER JOIN dbo.users u ON u.user_id = cu.user_id
        LEFT JOIN dbo.orders o ON o.order_id = c.order_id
        LEFT JOIN dbo.users assignee ON assignee.user_id = c.assigned_to_user_id
        ORDER BY c.created_at DESC;
        """,
    )

    stock_transfers = fetch_all_dict(
        conn,
        """
        SELECT
            s.transfer_number AS id,
            fr.rdc_name AS fromRdc,
            tr.rdc_name AS toRdc,
            pd.product_name AS productName,
            si.quantity,
            s.request_status AS status,
            req.display_name AS requestedBy,
            CONVERT(varchar(10), s.requested_at, 23) AS requestedDate,
            appr.display_name AS approvedBy,
            CONVERT(varchar(10), s.approved_at, 23) AS approvedDate
        FROM dbo.stock_transfer_items si
        INNER JOIN dbo.stock_transfer_requests s ON s.stock_transfer_request_id = si.stock_transfer_request_id
        INNER JOIN dbo.products pd ON pd.product_id = si.product_id
        INNER JOIN dbo.rdc_locations fr ON fr.rdc_id = s.from_rdc_id
        INNER JOIN dbo.rdc_locations tr ON tr.rdc_id = s.to_rdc_id
        INNER JOIN dbo.users req ON req.user_id = s.requested_by_user_id
        LEFT JOIN dbo.users appr ON appr.user_id = s.approved_by_user_id
        ORDER BY s.requested_at DESC;
        """,
    )

    vehicles = fetch_all_dict(
        conn,
        """
        SELECT
            vehicle_code AS id,
            plate_no AS plateNo,
            vehicle_type AS type,
            capacity_description AS capacity,
            vehicle_status AS status
        FROM dbo.vehicles
        ORDER BY vehicle_code;
        """,
    )

    drivers = fetch_all_dict(
        conn,
        """
        SELECT
            d.driver_code AS id,
            u.display_name AS name,
            u.phone_number AS phone,
            d.license_no AS licenseNo,
            v.vehicle_code AS vehicleId,
            d.driver_status AS status,
            ISNULL(COALESCE(d.current_location, latest_tracking.location_text), '') AS currentLocation,
            CAST(COALESCE(d.gps_latitude, latest_tracking.latitude) AS float) AS currentLat,
            CAST(COALESCE(d.gps_longitude, latest_tracking.longitude) AS float) AS currentLng
        FROM dbo.drivers d
        INNER JOIN dbo.staff_profiles sp ON sp.staff_id = d.staff_id
        INNER JOIN dbo.users u ON u.user_id = sp.user_id
        LEFT JOIN dbo.vehicles v ON v.vehicle_id = d.vehicle_id
        OUTER APPLY (
            SELECT TOP 1
                dte.location_text,
                dte.latitude,
                dte.longitude
            FROM dbo.delivery_schedules ds_track
            INNER JOIN dbo.delivery_tracking_events dte ON dte.delivery_id = ds_track.delivery_id
            WHERE ds_track.driver_id = d.driver_id
            ORDER BY dte.event_time DESC, dte.delivery_tracking_event_id DESC
        ) latest_tracking
        ORDER BY d.driver_code;
        """,
    )

    deliveries = fetch_all_dict(
        conn,
        """
        SELECT
            ds.delivery_number AS id,
            o.order_number AS orderId,
            d.driver_code AS driverId,
            u.display_name AS driverName,
            v.vehicle_code AS vehicleId,
            ds.route_name AS route,
            ds.delivery_status AS status,
            CONVERT(varchar(10), ds.scheduled_date, 23) AS scheduledDate,
            CONVERT(varchar(16), ds.estimated_arrival, 120) AS estimatedArrival,
            ds.customer_name_snapshot AS customerName,
            ds.destination_address AS destination,
            o.rdc_name_snapshot AS warehouseName,
            COALESCE(c.location_text, ds.destination_address, '') AS customerLocation,
            CAST(warehouse_stop.latitude AS float) AS warehouseLat,
            CAST(warehouse_stop.longitude AS float) AS warehouseLng,
            CAST(dropoff_stop.latitude AS float) AS destinationLat,
            CAST(dropoff_stop.longitude AS float) AS destinationLng
        FROM dbo.delivery_schedules ds
        INNER JOIN dbo.orders o ON o.order_id = ds.order_id
        LEFT JOIN dbo.customers c ON c.customer_id = o.customer_id
        LEFT JOIN dbo.drivers d ON d.driver_id = ds.driver_id
        LEFT JOIN dbo.staff_profiles sp ON sp.staff_id = d.staff_id
        LEFT JOIN dbo.users u ON u.user_id = sp.user_id
        LEFT JOIN dbo.vehicles v ON v.vehicle_id = ds.vehicle_id
        OUTER APPLY (
            SELECT TOP 1 rs.latitude, rs.longitude
            FROM dbo.route_plans rp
            INNER JOIN dbo.route_stops rs ON rs.route_plan_id = rp.route_plan_id
            WHERE rp.delivery_id = ds.delivery_id
              AND rs.stop_type = 'warehouse'
            ORDER BY COALESCE(rs.optimized_sequence, rs.original_sequence), rs.route_stop_id
        ) warehouse_stop
        OUTER APPLY (
            SELECT TOP 1 rs.latitude, rs.longitude
            FROM dbo.route_plans rp
            INNER JOIN dbo.route_stops rs ON rs.route_plan_id = rp.route_plan_id
            WHERE rp.delivery_id = ds.delivery_id
              AND rs.stop_type = 'dropoff'
            ORDER BY
                CASE WHEN rs.stop_address = ds.destination_address THEN 0 ELSE 1 END,
                CASE WHEN rs.stop_name = ds.customer_name_snapshot THEN 0 ELSE 1 END,
                COALESCE(rs.optimized_sequence, rs.original_sequence) DESC,
                rs.route_stop_id DESC
        ) dropoff_stop
        ORDER BY ds.scheduled_date DESC;
        """,
    )

    for driver in drivers:
        if driver.get("currentLat") is None or driver.get("currentLng") is None:
            coords = _coords_for_text(driver.get("currentLocation"))
            if coords:
                driver["currentLat"], driver["currentLng"] = coords

    for delivery in deliveries:
        if delivery.get("destinationLat") is None or delivery.get("destinationLng") is None:
            dest_coords = _infer_destination_coords(
                delivery.get("destination"),
                delivery.get("customerLocation"),
            )
            if dest_coords:
                delivery["destinationLat"], delivery["destinationLng"] = dest_coords
        if delivery.get("warehouseLat") is None or delivery.get("warehouseLng") is None:
            warehouse_coords = _coords_for_text(delivery.get("warehouseName"))
            if warehouse_coords:
                delivery["warehouseLat"], delivery["warehouseLng"] = warehouse_coords
        delivery.pop("warehouseName", None)
        delivery.pop("customerLocation", None)

    delivery_proofs = fetch_all_dict(
        conn,
        """
        SELECT
            dp.pod_number AS id,
            ds.delivery_number AS deliveryId,
            o.order_number AS orderId,
            staff_u.display_name AS driverName,
            dp.signature_collected AS signatureCollected,
            dp.photo_uploaded AS photoUploaded,
            CONVERT(varchar(16), dp.completed_at, 120) AS completedAt,
            dp.notes,
            dp.recipient_name AS recipientName
        FROM dbo.delivery_proofs dp
        INNER JOIN dbo.delivery_schedules ds ON ds.delivery_id = dp.delivery_id
        INNER JOIN dbo.orders o ON o.order_id = dp.order_id
        LEFT JOIN dbo.drivers d ON d.driver_id = ds.driver_id
        LEFT JOIN dbo.staff_profiles sp ON sp.staff_id = d.staff_id
        LEFT JOIN dbo.users staff_u ON staff_u.user_id = sp.user_id
        ORDER BY dp.completed_at DESC;
        """,
    )

    inventory_transactions = fetch_all_dict(
        conn,
        """
        SELECT
            it.transaction_number AS id,
            it.movement_type AS type,
            p.product_code AS productId,
            p.product_name AS productName,
            it.quantity,
            CONVERT(varchar(10), it.transaction_at, 23) AS [date],
            r.rdc_name AS rdcLocation,
            ISNULL(it.reference_code, '') AS reference,
            ISNULL(u.display_name, '') AS performedBy
        FROM dbo.inventory_transactions it
        INNER JOIN dbo.inventory i ON i.inventory_id = it.inventory_id
        INNER JOIN dbo.products p ON p.product_id = i.product_id
        INNER JOIN dbo.rdc_locations r ON r.rdc_id = i.rdc_id
        LEFT JOIN dbo.users u ON u.user_id = it.performed_by_user_id
        ORDER BY it.transaction_at DESC;
        """,
    )

    low_stock_requests = fetch_all_dict(
        conn,
        """
        SELECT
            l.request_number AS id,
            p.product_code AS productId,
            p.product_name AS productName,
            l.current_stock_qty AS currentStock,
            l.requested_qty AS requestedQty,
            r.rdc_name AS rdcLocation,
            l.request_status AS status,
            ru.display_name AS requestedBy,
            CONVERT(varchar(10), l.requested_at, 23) AS requestedDate,
            au.display_name AS approvedBy,
            CONVERT(varchar(10), l.approved_at, 23) AS approvedDate,
            l.notes
        FROM dbo.low_stock_requests l
        INNER JOIN dbo.products p ON p.product_id = l.product_id
        INNER JOIN dbo.rdc_locations r ON r.rdc_id = l.rdc_id
        INNER JOIN dbo.users ru ON ru.user_id = l.requested_by_user_id
        LEFT JOIN dbo.users au ON au.user_id = l.approved_by_user_id
        ORDER BY l.requested_at DESC;
        """,
    )

    warehouse_logs = fetch_all_dict(
        conn,
        """
        SELECT
            CAST(w.warehouse_activity_log_id AS nvarchar(20)) AS id,
            w.action,
            p.product_name AS productName,
            w.quantity,
            ISNULL(u.display_name, '') AS performedBy,
            CONVERT(varchar(16), w.occurred_at, 120) AS timestamp,
            w.activity_type AS type,
            w.details,
            w.zone_name AS zone
        FROM dbo.warehouse_activity_logs w
        LEFT JOIN dbo.products p ON p.product_id = w.product_id
        LEFT JOIN dbo.users u ON u.user_id = w.performed_by_user_id
        ORDER BY w.occurred_at DESC;
        """,
    )

    rdc_locations = fetch_all_dict(
        conn,
        """
        SELECT
            CAST(r.rdc_id AS nvarchar(20)) AS id,
            r.rdc_name AS name,
            r.address_line1 AS address,
            ISNULL(r.manager_name, '') AS manager,
            ISNULL(r.contact_phone, '') AS phone,
            COUNT(DISTINCT i.product_id) AS totalProducts,
            CAST(ISNULL(SUM(CAST(i.on_hand_qty AS float) * p.unit_price), 0) AS float) AS totalValue
        FROM dbo.rdc_locations r
        LEFT JOIN dbo.inventory i ON i.rdc_id = r.rdc_id
        LEFT JOIN dbo.products p ON p.product_id = i.product_id
        GROUP BY r.rdc_id, r.rdc_name, r.address_line1, r.manager_name, r.contact_phone
        ORDER BY r.rdc_name;
        """,
    )

    notifications = fetch_all_dict(
        conn,
        """
        SELECT
            n.notification_code AS id,
            n.notification_type AS type,
            n.title,
            n.message,
            CONVERT(varchar(16), n.created_at, 120) AS timestamp,
            CASE WHEN un.user_notification_id IS NULL THEN CAST(0 AS bit) ELSE un.is_read END AS [read],
            STRING_AGG(r.role_code, ',') AS roleCodes
        FROM dbo.notifications n
        INNER JOIN dbo.notification_roles nr ON nr.notification_id = n.notification_id
        INNER JOIN dbo.roles r ON r.role_id = nr.role_id
        LEFT JOIN dbo.users usr ON usr.username = :username
        LEFT JOIN dbo.user_notifications un ON un.notification_id = n.notification_id AND un.user_id = usr.user_id
        GROUP BY n.notification_code, n.notification_type, n.title, n.message, n.created_at, un.user_notification_id, un.is_read
        ORDER BY n.created_at DESC;
        """,
        {"username": username or ""},
    )
    for n in notifications:
        n["role"] = n.get("roleCodes", "").split(",") if n.get("roleCodes") else []
        n.pop("roleCodes", None)
        n["read"] = bool(n["read"])

    user_accounts = fetch_all_dict(
        conn,
        """
        SELECT
            CAST(u.user_id AS nvarchar(20)) AS id,
            u.display_name AS name,
            u.email,
            r.role_code AS role,
            u.account_status AS status,
            CONVERT(varchar(16), u.last_login_at, 120) AS lastLogin,
            '' AS avatar
        FROM dbo.users u
        INNER JOIN dbo.roles r ON r.role_id = u.role_id
        ORDER BY u.user_id;
        """,
    )

    audit_entries = fetch_all_dict(
        conn,
        """
        SELECT
            CAST(a.audit_log_id AS nvarchar(20)) AS id,
            a.action,
            COALESCE(u.display_name, 'System') AS [user],
            COALESCE(a.role_snapshot, '') AS role,
            CONVERT(varchar(16), a.logged_at, 120) AS timestamp,
            COALESCE(a.details, '') AS details,
            COALESCE(a.ip_address, '') AS ipAddress,
            a.severity
        FROM dbo.audit_logs a
        LEFT JOIN dbo.users u ON u.user_id = a.user_id
        ORDER BY a.logged_at DESC;
        """,
    )

    system_backups = fetch_all_dict(
        conn,
        """
        SELECT
            backup_code AS id,
            CONVERT(varchar(10), started_at, 23) AS [date],
            CONCAT(CAST(ISNULL(file_size_mb, 0) AS varchar(20)), ' MB') AS size,
            backup_type AS type,
            backup_status AS status,
            COALESCE(u.display_name, 'System') AS performedBy
        FROM dbo.system_backups b
        LEFT JOIN dbo.users u ON u.user_id = b.performed_by_user_id
        ORDER BY started_at DESC;
        """,
    )

    pending_regs = fetch_all_dict(
        conn,
        """
        SELECT
            CAST(u.user_id AS nvarchar(20)) AS id,
            u.display_name AS name,
            u.email,
            r.role_code AS role,
            '' AS rdcLocation,
            COALESCE(u.phone_number, '') AS phone,
            CONVERT(varchar(10), u.created_at, 23) AS submittedDate,
            u.account_status AS status
        FROM dbo.users u
        INNER JOIN dbo.roles r ON r.role_id = u.role_id
        WHERE u.account_status = 'pending'
        ORDER BY u.created_at DESC;
        """,
    )

    admin_system_settings = load_admin_system_settings(conn)
    admin_security_settings = load_admin_security_settings(conn)
    admin_roles = load_admin_roles(conn)
    admin_notification_rules = load_admin_notification_rules(conn)

    sales_monthly = fetch_all_dict(
        conn,
        """
        SELECT
            FORMAT(order_date, 'MMM') AS [month],
            CAST(SUM(total_amount) AS float) AS sales,
            COUNT(*) AS orders
        FROM dbo.orders
        GROUP BY YEAR(order_date), MONTH(order_date), FORMAT(order_date, 'MMM')
        ORDER BY YEAR(order_date), MONTH(order_date);
        """,
    )

    category_distribution = fetch_all_dict(
        conn,
        """
        SELECT
            pc.category_name AS name,
            CAST(SUM(oi.line_total) AS float) AS value
        FROM dbo.order_items oi
        INNER JOIN dbo.products p ON p.product_id = oi.product_id
        INNER JOIN dbo.product_categories pc ON pc.category_id = p.category_id
        GROUP BY pc.category_name
        ORDER BY value DESC;
        """,
    )

    rdc_performance = fetch_all_dict(
        conn,
        """
        SELECT
            r.rdc_name AS name,
            CAST(SUM(o.total_amount) AS float) AS sales,
            CAST(100.0 * SUM(CASE WHEN o.order_status = 'delivered' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) AS float) AS efficiency,
        COUNT(*) AS orders
        FROM dbo.orders o
        INNER JOIN dbo.rdc_locations r ON r.rdc_id = o.rdc_id
        GROUP BY r.rdc_name
        ORDER BY sales DESC;
        """,
    )

    top_products = fetch_all_dict(
        conn,
        """
        SELECT TOP 5
            p.product_name AS name,
            SUM(oi.quantity) AS units,
            CAST(SUM(oi.line_total) AS float) AS revenue
        FROM dbo.order_items oi
        INNER JOIN dbo.products p ON p.product_id = oi.product_id
        GROUP BY p.product_name
        ORDER BY revenue DESC;
        """,
    )

    demand_forecast = []
    for m in sales_monthly:
        val = m["sales"] or 0
        demand_forecast.append(
            {
                "month": m["month"],
                "current": val,
                "projected": round(val * 1.08, 2),
            }
        )

    if role:
        notifications = [n for n in notifications if role in n["role"]]

    if role == "customer":
        current_customer = fetch_all_dict(
            conn,
            """
            SELECT TOP 1 c.customer_code AS customerId
            FROM dbo.customers c
            INNER JOIN dbo.users u ON u.user_id = c.user_id
            WHERE u.username = :username OR CAST(u.user_id AS nvarchar(20)) = :user_id;
            """,
            {"username": username or "", "user_id": user_id or ""},
        )
        customer_id = current_customer[0]["customerId"] if current_customer else None

        if customer_id:
            customers = [c for c in customers if c.get("id") == customer_id]
            orders = [o for o in orders if o.get("customerId") == customer_id]
            complaints = [c for c in complaints if c.get("customerId") == customer_id]
        else:
            customers = []
            orders = []
            complaints = []

        customer_order_ids = {o.get("id") for o in orders}
        invoices = [i for i in invoices if i.get("orderId") in customer_order_ids]
        customer_invoice_ids = {i.get("id") for i in invoices}
        payments = [p for p in payments if p.get("invoiceId") in customer_invoice_ids]
        deliveries = [d for d in deliveries if d.get("orderId") in customer_order_ids]
        customer_delivery_ids = {d.get("id") for d in deliveries}
        delivery_proofs = [
            p
            for p in delivery_proofs
            if p.get("orderId") in customer_order_ids or p.get("deliveryId") in customer_delivery_ids
        ]

        drivers = []
        vehicles = []
        stock_transfers = []
        inventory_transactions = []
        low_stock_requests = []
        warehouse_logs = []
        rdc_locations = []
        audit_entries = []
        system_backups = []
        pending_regs = []
        user_accounts = []
        admin_system_settings = {}
        admin_security_settings = {}
        admin_roles = []
        admin_notification_rules = []
        sales_monthly = []
        category_distribution = []
        rdc_performance = []
        top_products = []
        demand_forecast = []

    if role != "admin":
        user_accounts = []
        audit_entries = []
        system_backups = []
        pending_regs = []

    return {
        "products": products,
        "productCategories": product_categories,
        "customers": customers,
        "orders": orders,
        "invoices": invoices,
        "payments": payments,
        "promotions": promotions,
        "complaints": complaints,
        "stockTransferRequests": stock_transfers,
        "drivers": drivers,
        "vehicles": vehicles,
        "deliverySchedules": deliveries,
        "deliveryProofs": delivery_proofs,
        "inventoryTransactions": inventory_transactions,
        "lowStockRequests": low_stock_requests,
        "warehouseActivityLogs": warehouse_logs,
        "rdcLocations": rdc_locations,
        "notifications": notifications,
        "analytics": {
            "monthlySalesData": sales_monthly,
            "categoryDistribution": category_distribution,
            "rdcPerformance": rdc_performance,
            "topProducts": top_products,
            "demandForecast": demand_forecast,
        },
        "admin": {
            "userAccounts": user_accounts,
            "auditLogEntries": audit_entries,
            "systemBackups": system_backups,
            "pendingRegistrations": pending_regs,
            "systemSettings": admin_system_settings,
            "securitySettings": admin_security_settings,
            "roles": admin_roles,
            "notificationRules": admin_notification_rules,
        },
    }
