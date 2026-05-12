from pathlib import Path
import secrets
from datetime import date

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel

from app.core.settings import settings
from app.db import get_conn
from app.services.admin_config import (
    create_admin_role,
    create_notification_rule,
    create_system_backup,
    delete_admin_role,
    delete_audit_log,
    delete_notification_rule,
    delete_system_backup,
    restore_system_backup,
    update_admin_role,
    update_notification_rule,
    upsert_admin_security_settings,
    upsert_admin_system_settings,
)
from app.services.auth import bearer_scheme, get_current_user_from_credentials
from app.services.actions import (
    adjust_inventory,
    apply_route_optimizations,
    approve_user,
    assign_driver_to_order,
    cancel_order,
    complete_pod,
    create_customer_complaint,
    create_customer_order,
    create_low_stock_request,
    create_product,
    create_promotion,
    create_stock_transfer,
    delete_user,
    delete_product,
    delete_promotion,
    get_route_optimizations,
    mark_all_notifications_read,
    mark_notification_read,
    mark_pod_photo_uploaded,
    mark_pod_signature_collected,
    reassign_delivery_driver,
    reject_user,
    report_delivery_delay,
    reset_user_password_by_admin,
    set_user_status,
    pay_customer_invoice,
    update_product,
    update_promotion,
    update_current_user_profile,
    update_delivery_status,
    update_driver_status,
    update_order_status,
    update_rdc_location,
    update_stock_transfer_status,
)

def _require_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    return get_current_user_from_credentials(credentials)


router = APIRouter(
    prefix="/api/actions",
    tags=["actions"],
    dependencies=[Depends(_require_authenticated_user)],
)


class OrderStatusPayload(BaseModel):
    status: str


class DriverStatusPayload(BaseModel):
    status: str


class AssignDriverPayload(BaseModel):
    driverId: str


class DeliveryStatusPayload(BaseModel):
    status: str


class DelayPayload(BaseModel):
    reason: str
    newEta: str


class NotificationsReadPayload(BaseModel):
    username: str
    role: str | None = None


class RouteOptimizationPayload(BaseModel):
    routeIds: list[str] | None = None


class ProfileUpdatePayload(BaseModel):
    displayName: str | None = None
    email: str | None = None
    phone: str | None = None
    location: str | None = None
    password: str | None = None


class CustomerOrderItemPayload(BaseModel):
    productCode: str
    quantity: int


class CustomerOrderPayload(BaseModel):
    items: list[CustomerOrderItemPayload]
    paymentMethod: str
    paymentReference: str | None = None


class InvoicePaymentPayload(BaseModel):
    paymentMethod: str
    referenceNumber: str | None = None


class CustomerComplaintPayload(BaseModel):
    subject: str
    description: str
    priority: str = "medium"
    orderId: str | None = None


class UserActionPayload(BaseModel):
    reason: str | None = None


class UserStatusPayload(BaseModel):
    status: str


class ProductPayload(BaseModel):
    name: str
    category: str
    price: float
    stock: int
    sku: str
    rdcLocation: str
    image: str | None = None
    unit: str | None = "pc"
    minOrder: int | None = 1


class PromotionPayload(BaseModel):
    name: str
    description: str
    type: str
    value: float
    startDate: str
    endDate: str
    minOrder: float | None = 0
    applicableProducts: list[str] | None = None


class SystemSettingsPayload(BaseModel):
    platformName: str
    defaultCurrency: str
    lowStockThreshold: str
    paymentGCash: bool
    paymentMaya: bool
    paymentBankTransfer: bool
    paymentCreditCard: bool
    maxDeliveryDistanceKm: str
    deliveryWindowStart: str
    deliveryWindowEnd: str


class SecuritySettingsPayload(BaseModel):
    passwordPolicy: str
    sessionTimeout: str
    twoFactorEnabled: bool


class RolePayload(BaseModel):
    code: str | None = None
    name: str
    description: str | None = None


class NotificationRulePayload(BaseModel):
    event: str
    recipients: str
    channel: str
    enabled: bool


class BackupPayload(BaseModel):
    type: str = "full"


class StockTransferPayload(BaseModel):
    fromRdc: str
    toRdc: str
    productCode: str
    quantity: int


class StockTransferStatusPayload(BaseModel):
    status: str  # "approved" | "rejected"


class LowStockRequestPayload(BaseModel):
    productCode: str
    rdcName: str
    currentStock: int
    requestedQty: int
    notes: str | None = None


class InventoryAdjustPayload(BaseModel):
    productCode: str
    rdcName: str
    quantity: int
    adjustmentType: str  # "add" | "remove" | "set"
    notes: str | None = None


class UpdateRDCLocationPayload(BaseModel):
    name: str
    address: str
    manager: str
    phone: str


def _derive_promotion_status(start_date_str: str, end_date_str: str) -> str:
    try:
        start_dt = date.fromisoformat(start_date_str)
        end_dt = date.fromisoformat(end_date_str)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid promotion date format") from exc

    if end_dt < start_dt:
        raise HTTPException(status_code=400, detail="End date must be on or after start date")

    today = date.today()
    if end_dt < today:
        return "expired"
    if start_dt > today:
        return "scheduled"
    return "active"


@router.patch("/orders/{order_id}/status")
def patch_order_status(order_id: str, payload: OrderStatusPayload):
    with get_conn() as conn:
        affected = update_order_status(conn, order_id=order_id, status=payload.status)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"ok": True, "affected": affected}


@router.post("/orders/{order_id}/cancel")
def post_cancel_order(order_id: str):
    with get_conn() as conn:
        affected = cancel_order(conn, order_id=order_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Order not found or not cancellable")
    return {"ok": True, "affected": affected}


@router.post("/orders/{order_id}/assign-driver")
def post_assign_driver(order_id: str, payload: AssignDriverPayload):
    with get_conn() as conn:
        ok = assign_driver_to_order(conn, order_id=order_id, driver_id=payload.driverId)
    if not ok:
        raise HTTPException(status_code=400, detail="Unable to assign driver")
    return {"ok": True}


@router.patch("/drivers/{driver_id}/status")
def patch_driver_status(driver_id: str, payload: DriverStatusPayload):
    with get_conn() as conn:
        affected = update_driver_status(conn, driver_id=driver_id, status=payload.status)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Driver not found")
    return {"ok": True, "affected": affected}


@router.patch("/deliveries/{delivery_id}/status")
def patch_delivery_status(delivery_id: str, payload: DeliveryStatusPayload):
    with get_conn() as conn:
        affected = update_delivery_status(conn, delivery_id=delivery_id, status=payload.status)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return {"ok": True, "affected": affected}


@router.post("/deliveries/{delivery_id}/delay")
def post_delivery_delay(delivery_id: str, payload: DelayPayload):
    with get_conn() as conn:
        affected = report_delivery_delay(
            conn,
            delivery_id=delivery_id,
            reason=payload.reason,
            new_eta=payload.newEta,
        )
    if affected == 0:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return {"ok": True, "affected": affected}


@router.post("/deliveries/{delivery_id}/reassign")
def post_reassign_delivery(delivery_id: str, payload: AssignDriverPayload):
    with get_conn() as conn:
        ok = reassign_delivery_driver(conn, delivery_id=delivery_id, new_driver_id=payload.driverId)
    if not ok:
        raise HTTPException(status_code=400, detail="Unable to reassign delivery")
    return {"ok": True}


@router.post("/pods/{pod_id}/collect-signature")
def post_collect_signature(pod_id: str):
    with get_conn() as conn:
        affected = mark_pod_signature_collected(conn, pod_id=pod_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="POD not found")
    return {"ok": True, "affected": affected}


@router.post("/pods/{pod_id}/upload-photo")
def post_upload_photo(pod_id: str):
    with get_conn() as conn:
        affected = mark_pod_photo_uploaded(conn, pod_id=pod_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="POD not found")
    return {"ok": True, "affected": affected}


@router.post("/pods/{pod_id}/complete")
def post_complete_pod(pod_id: str):
    with get_conn() as conn:
        affected = complete_pod(conn, pod_id=pod_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="POD not found")
    return {"ok": True, "affected": affected}


@router.post("/notifications/{notification_id}/read")
def post_notification_read(
    notification_id: str,
    payload: NotificationsReadPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        ok = mark_notification_read(
            conn,
            notification_id=notification_id,
            username=current_user["username"],
        )
    if not ok:
        raise HTTPException(status_code=404, detail="Notification or user not found")
    return {"ok": True}


@router.post("/notifications/read-all")
def post_read_all(
    payload: NotificationsReadPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        affected = mark_all_notifications_read(
            conn,
            username=current_user["username"],
            role=payload.role or current_user["role"],
        )
    return {"ok": True, "affected": affected}


@router.post("/routes/optimize")
def post_optimize_routes(payload: RouteOptimizationPayload):
    with get_conn() as conn:
        results = get_route_optimizations(conn, route_ids=payload.routeIds)
    return {"ok": True, "results": results}


@router.post("/routes/apply")
def post_apply_route_optimizations(payload: RouteOptimizationPayload):
    route_ids = payload.routeIds or []
    if not route_ids:
        raise HTTPException(status_code=400, detail="No routes supplied")
    with get_conn() as conn:
        affected = apply_route_optimizations(conn, route_ids=route_ids)
    return {"ok": True, "affected": affected}


@router.post("/profile/update")
def post_profile_update(
    payload: ProfileUpdatePayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    if not any(
        [
            payload.displayName is not None,
            payload.email is not None,
            payload.phone is not None,
            payload.location is not None,
            payload.password is not None,
        ]
    ):
        raise HTTPException(status_code=400, detail="No profile changes supplied")

    with get_conn() as conn:
        updated = update_current_user_profile(
            conn,
            username=current_user["username"],
            display_name=payload.displayName,
            email=payload.email,
            phone=payload.phone,
            location=payload.location,
            password=payload.password,
        )

    if not updated:
        raise HTTPException(status_code=404, detail="User not found")

    return {"ok": True, "profile": updated}


@router.post("/customer/orders")
def post_customer_order(
    payload: CustomerOrderPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        try:
            created = create_customer_order(
                conn,
                username=current_user["username"],
                items=[item.model_dump() for item in payload.items],
                payment_method=payload.paymentMethod,
                payment_reference=payload.paymentReference,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, **created}


@router.post("/customer/invoices/{invoice_id}/pay")
def post_customer_invoice_payment(
    invoice_id: str,
    payload: InvoicePaymentPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        try:
            result = pay_customer_invoice(
                conn,
                username=current_user["username"],
                invoice_number=invoice_id,
                payment_method=payload.paymentMethod,
                reference_number=payload.referenceNumber,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, **result}


@router.post("/customer/complaints")
def post_customer_complaint(
    payload: CustomerComplaintPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        try:
            complaint_number = create_customer_complaint(
                conn,
                username=current_user["username"],
                subject=payload.subject,
                description=payload.description,
                priority=payload.priority,
                order_number=payload.orderId,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "complaintNumber": complaint_number}


def _require_admin(credentials: HTTPAuthorizationCredentials | None) -> dict:
    user = get_current_user_from_credentials(credentials)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


def _normalize_role_code(raw_code: str) -> str:
    code = (raw_code or "").strip().lower().replace(" ", "-")
    if not code:
        raise HTTPException(status_code=400, detail="Role code is required")
    return code


@router.post("/users/{user_id}/approve")
def post_approve_user(
    user_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        result = approve_user(conn, user_id=user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "result": result}


@router.post("/users/{user_id}/reject")
def post_reject_user(
    user_id: str,
    payload: UserActionPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        result = reject_user(conn, user_id=user_id, reason=payload.reason or "")
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "result": result}


@router.post("/users/{user_id}/reset-password")
def post_reset_user_password(
    user_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        result = reset_user_password_by_admin(conn, user_id=user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "result": result}


@router.patch("/users/{user_id}/status")
def patch_user_status(
    user_id: str,
    payload: UserStatusPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    if payload.status not in ("active", "inactive", "suspended"):
        raise HTTPException(status_code=400, detail="Invalid status value")
    with get_conn() as conn:
        affected = set_user_status(conn, user_id=user_id, status=payload.status)
    if affected == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "affected": affected}


@router.delete("/users/{user_id}")
def delete_user_account(
    user_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_user(conn, user_id=user_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="User not found")
    if affected == -1:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete this user because they have existing orders or other records. Disable the account instead.",
        )
    return {"ok": True, "affected": affected}


@router.post("/products")
def post_create_product(
    payload: ProductPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        try:
            affected = create_product(
                conn,
                name=payload.name.strip(),
                category=payload.category.strip(),
                price=payload.price,
                stock=payload.stock,
                sku=payload.sku.strip(),
                rdc_location=payload.rdcLocation.strip(),
                image_url=(payload.image or "").strip(),
                unit=(payload.unit or "pc").strip() or "pc",
                min_order=payload.minOrder or 1,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    if affected == 0:
        raise HTTPException(status_code=400, detail="Unable to create product")
    return {"ok": True, "affected": affected}


@router.patch("/products/{product_code}")
def patch_update_product(
    product_code: str,
    payload: ProductPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        try:
            affected = update_product(
                conn,
                product_code=product_code,
                name=payload.name.strip(),
                category=payload.category.strip(),
                price=payload.price,
                stock=payload.stock,
                sku=payload.sku.strip(),
                rdc_location=payload.rdcLocation.strip(),
                image_url=(payload.image or "").strip(),
                unit=(payload.unit or "pc").strip() or "pc",
                min_order=payload.minOrder or 1,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    if affected == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"ok": True, "affected": affected}


@router.delete("/products/{product_code}")
def delete_product_item(
    product_code: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_product(conn, product_code=product_code)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    if affected == -1:
        raise HTTPException(
            status_code=409,
            detail="Unable to fully delete product due to related records. Please contact admin to clean dependent data.",
        )
    return {"ok": True, "affected": affected}


@router.post("/products/upload-image")
async def post_upload_product_image(
    request: Request,
    file: UploadFile = File(...),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    allowed_exts = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
    ext = Path(file.filename or "").suffix.lower()
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Unsupported image format")

    products_dir = Path(settings.UPLOAD_DIR) / "products"
    products_dir.mkdir(parents=True, exist_ok=True)

    safe_name = f"prd_{secrets.token_hex(8)}{ext}"
    target = products_dir / safe_name
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded file is too large")

    target.write_bytes(content)

    rel_path = f"{settings.UPLOAD_URL_PREFIX.rstrip('/')}/products/{safe_name}"
    image_url = f"{str(request.base_url).rstrip('/')}{rel_path}"
    return {"ok": True, "imageUrl": image_url, "path": rel_path}


@router.post("/promotions")
def post_create_promotion(
    payload: PromotionPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    admin = _require_admin(credentials)
    promo_type = payload.type.strip().lower()
    if promo_type not in ("percentage", "fixed", "bundle"):
        raise HTTPException(status_code=400, detail="Invalid promotion type")

    status = _derive_promotion_status(payload.startDate.strip(), payload.endDate.strip())
    with get_conn() as conn:
        try:
            affected = create_promotion(
                conn,
                name=payload.name.strip(),
                description=payload.description.strip(),
                promo_type=promo_type,
                value=float(payload.value),
                start_date=payload.startDate.strip(),
                end_date=payload.endDate.strip(),
                status=status,
                min_order=float(payload.minOrder or 0),
                applicable_products=payload.applicableProducts or [],
                created_by_username=admin["username"],
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    if affected == 0:
        raise HTTPException(status_code=400, detail="Unable to create promotion")
    return {"ok": True, "affected": affected}


@router.patch("/promotions/{promotion_code}")
def patch_update_promotion(
    promotion_code: str,
    payload: PromotionPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    promo_type = payload.type.strip().lower()
    if promo_type not in ("percentage", "fixed", "bundle"):
        raise HTTPException(status_code=400, detail="Invalid promotion type")

    status = _derive_promotion_status(payload.startDate.strip(), payload.endDate.strip())
    with get_conn() as conn:
        try:
            affected = update_promotion(
                conn,
                promotion_code=promotion_code,
                name=payload.name.strip(),
                description=payload.description.strip(),
                promo_type=promo_type,
                value=float(payload.value),
                start_date=payload.startDate.strip(),
                end_date=payload.endDate.strip(),
                status=status,
                min_order=float(payload.minOrder or 0),
                applicable_products=payload.applicableProducts or [],
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    if affected == 0:
        raise HTTPException(status_code=404, detail="Promotion not found")
    return {"ok": True, "affected": affected}


@router.delete("/promotions/{promotion_code}")
def delete_promotion_item(
    promotion_code: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_promotion(conn, promotion_code=promotion_code)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Promotion not found")
    return {"ok": True, "affected": affected}


@router.patch("/admin/system-settings")
def patch_system_settings(
    payload: SystemSettingsPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = upsert_admin_system_settings(
            conn,
            {
                "platformName": payload.platformName,
                "defaultCurrency": payload.defaultCurrency,
                "lowStockThreshold": payload.lowStockThreshold,
                "paymentGCash": str(payload.paymentGCash).lower(),
                "paymentMaya": str(payload.paymentMaya).lower(),
                "paymentBankTransfer": str(payload.paymentBankTransfer).lower(),
                "paymentCreditCard": str(payload.paymentCreditCard).lower(),
                "maxDeliveryDistanceKm": payload.maxDeliveryDistanceKm,
                "deliveryWindowStart": payload.deliveryWindowStart,
                "deliveryWindowEnd": payload.deliveryWindowEnd,
            },
        )
    return {"ok": True, "affected": affected}


@router.patch("/admin/security-settings")
def patch_security_settings(
    payload: SecuritySettingsPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = upsert_admin_security_settings(
            conn,
            {
                "passwordPolicy": payload.passwordPolicy,
                "sessionTimeout": payload.sessionTimeout,
                "twoFactorEnabled": str(payload.twoFactorEnabled).lower(),
            },
        )
    return {"ok": True, "affected": affected}


@router.post("/admin/roles")
def post_admin_role(
    payload: RolePayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    code = _normalize_role_code(payload.code or payload.name)
    with get_conn() as conn:
        try:
            affected = create_admin_role(conn, code=code, name=payload.name.strip(), description=(payload.description or "").strip())
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "affected": affected}


@router.patch("/admin/roles/{role_id}")
def patch_admin_role(
    role_id: str,
    payload: RolePayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = update_admin_role(conn, role_id=role_id, name=payload.name.strip(), description=(payload.description or "").strip())
    if affected == 0:
        raise HTTPException(status_code=404, detail="Role not found")
    return {"ok": True, "affected": affected}


@router.delete("/admin/roles/{role_id}")
def delete_admin_role_item(
    role_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_admin_role(conn, role_id=role_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Role not found")
    if affected == -1:
        raise HTTPException(status_code=409, detail="Cannot delete a role that is assigned to users")
    return {"ok": True, "affected": affected}


@router.post("/admin/notification-rules")
def post_notification_rule(
    payload: NotificationRulePayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = create_notification_rule(
            conn,
            event=payload.event.strip(),
            recipients=payload.recipients.strip(),
            channel=payload.channel.strip(),
            enabled=payload.enabled,
        )
    return {"ok": True, "affected": affected}


@router.patch("/admin/notification-rules/{rule_id}")
def patch_notification_rule(
    rule_id: str,
    payload: NotificationRulePayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = update_notification_rule(
            conn,
            rule_id=rule_id,
            event=payload.event.strip(),
            recipients=payload.recipients.strip(),
            channel=payload.channel.strip(),
            enabled=payload.enabled,
        )
    if affected == 0:
        raise HTTPException(status_code=404, detail="Notification rule not found")
    return {"ok": True, "affected": affected}


@router.delete("/admin/notification-rules/{rule_id}")
def delete_notification_rule_item(
    rule_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_notification_rule(conn, rule_id=rule_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Notification rule not found")
    return {"ok": True, "affected": affected}


@router.post("/admin/backups")
def post_create_backup(
    payload: BackupPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    admin = _require_admin(credentials)
    with get_conn() as conn:
        affected = create_system_backup(conn, backup_type=payload.type, performed_by_user_id=str(admin.get("userId") or ""))
    return {"ok": True, "affected": affected}


@router.post("/admin/backups/{backup_code}/restore")
def post_restore_backup(
    backup_code: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    admin = _require_admin(credentials)
    with get_conn() as conn:
        affected = restore_system_backup(conn, backup_code=backup_code, performed_by_user_id=str(admin.get("userId") or ""))
    if affected == 0:
        raise HTTPException(status_code=404, detail="Backup not found")
    return {"ok": True, "affected": affected}


@router.delete("/admin/backups/{backup_code}")
def delete_backup_item(
    backup_code: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_system_backup(conn, backup_code=backup_code)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Backup not found")
    return {"ok": True, "affected": affected}


@router.delete("/admin/audit-logs/{audit_log_id}")
def delete_audit_log_item(
    audit_log_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_admin(credentials)
    with get_conn() as conn:
        affected = delete_audit_log(conn, audit_log_id=audit_log_id)
    if affected == 0:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return {"ok": True, "affected": affected}


# ── Warehouse / RDC endpoints ──────────────────────────────────────────────────

@router.post("/stock-transfers")
def post_create_stock_transfer(
    payload: StockTransferPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    if payload.quantity < 1:
        raise HTTPException(status_code=400, detail="Quantity must be at least 1")
    with get_conn() as conn:
        try:
            transfer_number = create_stock_transfer(
                conn,
                from_rdc_name=payload.fromRdc.strip(),
                to_rdc_name=payload.toRdc.strip(),
                product_code=payload.productCode.strip(),
                quantity=payload.quantity,
                requested_by_username=current_user["username"],
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "transferNumber": transfer_number}


@router.patch("/stock-transfers/{transfer_number}/status")
def patch_stock_transfer_status(
    transfer_number: str,
    payload: StockTransferStatusPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    allowed = {"approved", "rejected", "cancelled"}
    if payload.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Status must be one of: {', '.join(allowed)}")
    with get_conn() as conn:
        affected = update_stock_transfer_status(
            conn,
            transfer_number=transfer_number,
            status=payload.status,
            approved_by_username=current_user["username"] if payload.status == "approved" else None,
        )
    if affected == 0:
        raise HTTPException(status_code=404, detail="Stock transfer not found")
    return {"ok": True, "affected": affected}


@router.post("/low-stock-requests")
def post_create_low_stock_request(
    payload: LowStockRequestPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    with get_conn() as conn:
        try:
            request_number = create_low_stock_request(
                conn,
                product_code=payload.productCode.strip(),
                rdc_name=payload.rdcName.strip(),
                current_stock=payload.currentStock,
                requested_qty=payload.requestedQty,
                notes=payload.notes or "",
                requested_by_username=current_user["username"],
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "requestNumber": request_number}


@router.post("/inventory/adjust")
def post_adjust_inventory(
    payload: InventoryAdjustPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    allowed_types = {"add", "remove", "set"}
    if payload.adjustmentType not in allowed_types:
        raise HTTPException(status_code=400, detail=f"adjustmentType must be one of: {', '.join(allowed_types)}")
    with get_conn() as conn:
        try:
            affected = adjust_inventory(
                conn,
                product_code=payload.productCode.strip(),
                rdc_name=payload.rdcName.strip(),
                quantity=payload.quantity,
                adjustment_type=payload.adjustmentType,
                notes=payload.notes or "",
                performed_by_username=current_user["username"],
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "affected": affected}


@router.patch("/rdc-locations/{rdc_id}", tags=["warehouse"])
def patch_rdc_location(
    rdc_id: int,
    payload: UpdateRDCLocationPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    _require_authenticated_user(credentials)
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="RDC name cannot be empty")
    with get_conn() as conn:
        try:
            affected = update_rdc_location(
                conn,
                rdc_id=rdc_id,
                rdc_name=payload.name.strip(),
                address=payload.address.strip(),
                manager_name=payload.manager.strip(),
                contact_phone=payload.phone.strip(),
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    if affected == 0:
        raise HTTPException(status_code=404, detail="RDC location not found")
    return {"ok": True, "affected": affected}
