export type UserRole =
  | 'customer'
  | 'sales'
  | 'warehouse'
  | 'logistics'
  | 'manager'
  | 'admin';

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reservedStock: number;
  sku: string;
  image: string;
  rdcLocation: string;
  unit: string;
  minOrder: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'ready'
  | 'assigned'
  | 'shipped'
  | 'in-transit'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  status: OrderStatus;
  date: string;
  total: number;
  deliveryDate: string;
  rdcSource: string;
  salesRepId?: string;
  driverId?: string;
  paymentStatus: 'paid' | 'pending' | 'overdue';
}

export interface Customer {
  id: string;
  name: string;
  storeName: string;
  location: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNo: string;
  vehicleId: string;
  status: 'available' | 'on-delivery' | 'off-duty';
  currentLocation: string;
  currentLat?: number;
  currentLng?: number;
}

export interface Vehicle {
  id: string;
  plateNo: string;
  type: string;
  capacity: string;
  status: 'available' | 'in-use' | 'maintenance';
}

export interface RDCLocation {
  id: string;
  name: string;
  address: string;
  manager: string;
  phone: string;
  totalProducts: number;
  totalValue: number;
}

export interface InventoryTransaction {
  id: string;
  type:
    | 'purchase'
    | 'sale'
    | 'return'
    | 'damage'
    | 'transfer-in'
    | 'transfer-out'
    | 'adjustment'
    | 'reservation'
    | 'release';
  productId: string;
  productName: string;
  quantity: number;
  date: string;
  rdcLocation: string;
  reference: string;
  performedBy: string;
}

export interface DeliverySchedule {
  id: string;
  orderId: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  route: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'delayed';
  scheduledDate: string;
  estimatedArrival: string;
  customerName: string;
  destination: string;
  destinationLat?: number;
  destinationLng?: number;
  warehouseLat?: number;
  warehouseLng?: number;
}

export interface Notification {
  id: string;
  type: 'stock-alert' | 'order-update' | 'delivery-status' | 'system' | 'warning';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  role: UserRole[];
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'active' | 'inactive' | 'suspended' | 'pending' | 'rejected';
  lastLogin: string;
  avatar: string;
}

export interface Invoice {
  id: string;
  orderId: string;
  customerName: string;
  amount: number;
  tax: number;
  total: number;
  status: 'paid' | 'pending' | 'overdue';
  issuedDate: string;
  dueDate: string;
  paidDate?: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: 'bank-transfer' | 'gcash' | 'maya' | 'credit-card' | 'cash' | 'cheque';
  date: string;
  reference: string;
  status: 'completed' | 'pending' | 'failed';
}

export interface Promotion {
  id: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed' | 'bundle';
  value: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'scheduled' | 'expired';
  applicableProducts: string[];
  minOrder?: number;
}

export interface Complaint {
  id: string;
  customerId: string;
  customerName: string;
  orderId?: string;
  subject: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  createdDate: string;
  resolvedDate?: string;
  assignedTo?: string;
}

export interface DeliveryProof {
  id: string;
  deliveryId: string;
  orderId: string;
  driverName: string;
  signatureCollected: boolean;
  photoUploaded: boolean;
  completedAt: string;
  notes?: string;
  recipientName: string;
}

export interface StockTransferRequest {
  id: string;
  fromRdc: string;
  toRdc: string;
  productName: string;
  quantity: number;
  status: 'pending' | 'approved' | 'in-transit' | 'completed' | 'rejected';
  requestedBy: string;
  requestedDate: string;
  approvedBy?: string;
  approvedDate?: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  user: string;
  role: string;
  timestamp: string;
  details: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface SystemBackup {
  id: string;
  date: string;
  size: string;
  type: 'full' | 'incremental';
  status: 'completed' | 'in-progress' | 'failed';
  performedBy: string;
}

export interface AdminSystemSettings {
  platformName: string;
  defaultCurrency: string;
  lowStockThreshold: string;
  paymentGCash: boolean;
  paymentMaya: boolean;
  paymentBankTransfer: boolean;
  paymentCreditCard: boolean;
  maxDeliveryDistanceKm: string;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
}

export interface AdminSecuritySettings {
  passwordPolicy: string;
  sessionTimeout: string;
  twoFactorEnabled: boolean;
}

export interface AdminRoleConfig {
  id: string;
  code: string;
  name: string;
  description: string;
  userCount: number;
}

export interface NotificationRule {
  id: string;
  event: string;
  recipients: string;
  channel: string;
  enabled: boolean;
}

export interface LowStockRequest {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  requestedQty: number;
  rdcLocation: string;
  status: 'pending' | 'approved' | 'rejected' | 'fulfilled';
  requestedBy: string;
  requestedDate: string;
  approvedBy?: string;
  approvedDate?: string;
  notes?: string;
}

export interface WarehouseActivityLog {
  id: string;
  action: string;
  productName?: string;
  quantity?: number;
  performedBy: string;
  timestamp: string;
  type: 'scan' | 'movement' | 'audit' | 'adjustment' | 'dispatch' | 'receive';
  details: string;
  zone?: string;
}
