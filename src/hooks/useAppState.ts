import { useState, useCallback, useEffect } from 'react';
import {
  type AdminRoleConfig,
  type AdminSecuritySettings,
  type AdminSystemSettings,
  type UserRole,
  type Product,
  type NotificationRule,
  type Notification,
  type Order,
  type OrderStatus,
  type Invoice,
  type Payment,
  type Promotion,
  type Complaint,
  type StockTransferRequest,
  type Driver,
  type DeliverySchedule,
  type DeliveryProof,
  type Vehicle,
  type Customer,
  type InventoryTransaction,
  type LowStockRequest,
  type WarehouseActivityLog,
  type RDCLocation,
  type UserAccount,
  type AuditLogEntry,
  type SystemBackup } from
'../types/domain';

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  unit: string;
}

export interface RouteWaypoint {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  order: number;
  estimatedTime: string;
}

export interface RouteOptimizationResult {
  routeId: string;
  driverName: string;
  vehicleId: string;
  originalWaypoints: RouteWaypoint[];
  optimizedWaypoints: RouteWaypoint[];
  originalDistance: number;
  optimizedDistance: number;
  originalTime: number;
  optimizedTime: number;
  fuelSaved: number;
  co2Reduced: number;
}

interface AuthSession {
  token: string;
  expiresAt: string;
  user: {
    userId: string;
    username: string;
    email: string;
    displayName: string;
    role: UserRole;
    status: string;
  };
}

interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  userName: string;
  password: string;
  role: UserRole;
}

interface StaffRegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  userName: string;
  password: string;
  role: Exclude<UserRole, 'customer' | 'admin'>;
}

interface ProfileUpdatePayload {
  displayName?: string;
  email?: string;
  phone?: string;
  location?: string;
  password?: string;
}

interface AppState {
  isAuthenticated: boolean;
  displayName: string;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string; message?: string }>;
  registerStaff: (payload: StaffRegisterPayload) => Promise<{ ok: boolean; error?: string; message?: string }>;
  logout: () => void;
  currentRole: UserRole;
  switchRole: (role: UserRole) => void;
  activeNav: string;
  setActiveNav: (nav: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  liveProducts: Product[];
  productCategories: string[];
  reserveStock: (productId: string, quantity: number) => boolean;
  releaseStock: (productId: string, quantity: number) => void;
  confirmOrder: (payload: {
    items: { productCode: string; quantity: number }[];
    paymentMethod: 'bank-transfer' | 'credit-card';
    paymentReference?: string;
  }) => Promise<{ ok: boolean; error?: string; orderNumber?: string }>;
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  orders: Order[];
  updateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  cancelOrder: (orderId: string) => void;
  liveDrivers: Driver[];
  updateDriverStatus: (driverId: string, status: Driver['status']) => void;
  assignDriverToOrder: (orderId: string, driverId: string) => boolean;
  invoices: Invoice[];
  payments: Payment[];
  payInvoice: (invoiceId: string, payload: {
    paymentMethod: 'bank-transfer' | 'credit-card';
    referenceNumber?: string;
  }) => Promise<{ ok: boolean; error?: string; paymentNumber?: string }>;
  promotions: Promotion[];
  setPromotions: React.Dispatch<React.SetStateAction<Promotion[]>>;
  createPromotion: (payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updatePromotion: (promotionId: string, payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  removePromotion: (promotionId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  createCustomerComplaint: (payload: {
    subject: string;
    description: string;
    priority?: 'low' | 'medium' | 'high';
    orderId?: string;
  }) => Promise<{ ok: boolean; error?: string; complaintNumber?: string }>;
  stockTransferRequests: StockTransferRequest[];
  setStockTransferRequests: React.Dispatch<
    React.SetStateAction<StockTransferRequest[]>>;

  liveDeliverySchedules: DeliverySchedule[];
  updateDeliveryStatus: (
  deliveryId: string,
  status: DeliverySchedule['status'])
  => void;
  reportDelay: (deliveryId: string, reason: string, newEta: string) => void;
  reassignDeliveryDriver: (deliveryId: string, newDriverId: string) => void;
  liveDeliveryProofs: DeliveryProof[];
  collectPodSignature: (podId: string) => void;
  uploadPodPhoto: (podId: string) => void;
  completePod: (podId: string) => void;
  // Delivery scheduling
  scheduleDelivery: (
  orderId: string,
  driverId: string,
  scheduledDate: string,
  timeSlot: string,
  priority: string)
  => boolean;
  // Route optimization
  optimizedRouteIds: string[];
  markRouteOptimized: (routeId: string) => void;
  markAllRoutesOptimized: (routeIds: string[]) => void;
  optimizeRoutes: (routeIds?: string[]) => Promise<RouteOptimizationResult[]>;
  applyRouteOptimization: (routeIds: string[]) => Promise<boolean>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<{ ok: boolean; error?: string; message?: string }>;
  approveUser: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  rejectUser: (userId: string, reason?: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  resetUserPassword: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  setUserStatus: (userId: string, status: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  deleteUser: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  createProduct: (payload: {
    name: string;
    category: string;
    price: number;
    stock: number;
    sku: string;
    rdcLocation: string;
    image?: string;
    unit?: string;
    minOrder?: number;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updateProduct: (productId: string, payload: {
    name: string;
    category: string;
    price: number;
    stock: number;
    sku: string;
    rdcLocation: string;
    image?: string;
    unit?: string;
    minOrder?: number;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  removeProduct: (productId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  uploadProductImage: (file: File) => Promise<{ ok: boolean; error?: string; imageUrl?: string }>;
  customers: Customer[];
  vehicles: Vehicle[];
  inventoryTransactions: InventoryTransaction[];
  lowStockRequests: LowStockRequest[];
  warehouseActivityLogs: WarehouseActivityLog[];
  rdcLocations: RDCLocation[];
  userAccounts: UserAccount[];
  auditLogEntries: AuditLogEntry[];
  systemBackups: SystemBackup[];
  adminSystemSettings: AdminSystemSettings;
  adminSecuritySettings: AdminSecuritySettings;
  adminRoles: AdminRoleConfig[];
  notificationRules: NotificationRule[];
  updateAdminSystemSettings: (payload: AdminSystemSettings) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updateAdminSecuritySettings: (payload: AdminSecuritySettings) => Promise<{ ok: boolean; error?: string; message?: string }>;
  createAdminRole: (payload: { code?: string; name: string; description?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updateAdminRole: (roleId: string, payload: { name: string; description?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  deleteAdminRole: (roleId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  createNotificationRule: (payload: { event: string; recipients: string; channel: string; enabled: boolean }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updateNotificationRule: (ruleId: string, payload: { event: string; recipients: string; channel: string; enabled: boolean }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  deleteNotificationRule: (ruleId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  createSystemBackup: (backupType?: 'full' | 'incremental') => Promise<{ ok: boolean; error?: string; message?: string }>;
  restoreSystemBackup: (backupId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  deleteSystemBackup: (backupId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  deleteAuditLogEntry: (auditLogId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  // Warehouse / RDC actions
  createStockTransfer: (payload: {
    fromRdc: string;
    toRdc: string;
    productCode: string;
    quantity: number;
  }) => Promise<{ ok: boolean; error?: string; transferNumber?: string }>;
  updateStockTransferStatus: (transferNumber: string, status: 'approved' | 'rejected' | 'cancelled') => Promise<{ ok: boolean; error?: string }>;
  createLowStockRequest: (payload: {
    productCode: string;
    rdcName: string;
    currentStock: number;
    requestedQty: number;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string; requestNumber?: string }>;
  adjustInventory: (payload: {
    productCode: string;
    rdcName: string;
    quantity: number;
    adjustmentType: 'add' | 'remove' | 'set';
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateRdcLocation: (rdcId: string, payload: { name: string; address: string; manager: string; phone: string }) => Promise<{ ok: boolean; error?: string }>;
  pendingRegistrations: {
    id: string;
    name: string;
    email: string;
    role: string;
    rdcLocation: string;
    phone: string;
    submittedDate: string;
    status: string;
  }[];
  monthlySalesData: {
    month: string;
    sales: number;
    orders: number;
  }[];
  categoryDistribution: {
    name: string;
    value: number;
  }[];
  rdcPerformance: {
    name: string;
    sales: number;
    efficiency: number;
    orders: number;
  }[];
  topProducts: {
    name: string;
    units: number;
    revenue: number;
  }[];
  demandForecast: {
    month: string;
    projected: number;
    current: number;
  }[];
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function normalizeApiError(detail: unknown, fallback: string): string {
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    const message = detail
      .map((item) => {
        if (typeof item === 'string') {
          return item;
        }
        if (item && typeof item === 'object') {
          const msg = (item as { msg?: unknown }).msg;
          if (typeof msg === 'string' && msg.trim()) {
            return msg;
          }
        }
        return '';
      })
      .filter(Boolean)
      .join('; ');

    if (message) {
      return message;
    }
  }

  if (detail && typeof detail === 'object') {
    const msg = (detail as { message?: unknown; detail?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }

  return fallback;
}

const ROLE_USER_MAP: Record<UserRole, string> = {
  customer: 'maria.tan',
  warehouse: 'carlos.wh',
  logistics: 'fernando.log',
  manager: 'isabella.manager',
  admin: 'admin.isdn',
  sales: 'miguel.sales'
};

const ROLE_ALIASES: Record<string, UserRole> = {
  customer: 'customer',
  sales: 'manager',
  warehouse: 'warehouse',
  logistics: 'logistics',
  manager: 'manager',
  admin: 'admin',
  administrator: 'admin',
  system_admin: 'admin',
  'system admin': 'admin',
  rdc: 'warehouse',
  'rdc staff': 'warehouse',
  warehouse_staff: 'warehouse',
  logistics_staff: 'logistics'
};

function normalizeRole(role: unknown): UserRole {
  const key = String(role ?? '').trim().toLowerCase();
  return ROLE_ALIASES[key] || 'customer';
}

export function useAppState(): AppState {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentRole, setCurrentRole] = useState<UserRole>('customer');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [productCategories, setProductCategories] = useState<string[]>([]);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [liveDrivers, setLiveDrivers] = useState<Driver[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stockTransferRequests, setStockTransferRequests] = useState<
    StockTransferRequest[]>([]);
  const [liveDeliverySchedules, setLiveDeliverySchedules] = useState<
    DeliverySchedule[]>([]);
  const [liveDeliveryProofs, setLiveDeliveryProofs] = useState<DeliveryProof[]>([]);
  const [optimizedRouteIds, setOptimizedRouteIds] = useState<string[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [inventoryTransactions, setInventoryTransactions] = useState<InventoryTransaction[]>([]);
  const [lowStockRequests, setLowStockRequests] = useState<LowStockRequest[]>([]);
  const [warehouseActivityLogs, setWarehouseActivityLogs] = useState<WarehouseActivityLog[]>([]);
  const [rdcLocations, setRdcLocations] = useState<RDCLocation[]>([]);
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>([]);
  const [auditLogEntries, setAuditLogEntries] = useState<AuditLogEntry[]>([]);
  const [systemBackups, setSystemBackups] = useState<SystemBackup[]>([]);
  const [adminSystemSettings, setAdminSystemSettings] = useState<AdminSystemSettings>({
    platformName: 'IslandLink Sales Distribution Network',
    defaultCurrency: 'PHP - Philippine Peso (PHP)',
    lowStockThreshold: '100',
    paymentGCash: true,
    paymentMaya: true,
    paymentBankTransfer: true,
    paymentCreditCard: false,
    maxDeliveryDistanceKm: '150',
    deliveryWindowStart: '06:00',
    deliveryWindowEnd: '18:00'
  });
  const [adminSecuritySettings, setAdminSecuritySettings] = useState<AdminSecuritySettings>({
    passwordPolicy: 'Minimum 8 characters, 1 uppercase, 1 number',
    sessionTimeout: '30 min',
    twoFactorEnabled: true
  });
  const [adminRoles, setAdminRoles] = useState<AdminRoleConfig[]>([]);
  const [notificationRules, setNotificationRules] = useState<NotificationRule[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>([]);
  const [monthlySalesData, setMonthlySalesData] = useState<any[]>([]);
  const [categoryDistribution, setCategoryDistribution] = useState<any[]>([]);
  const [rdcPerformance, setRdcPerformance] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [demandForecast, setDemandForecast] = useState<any[]>([]);

  const currentUsername = session?.user.username || ROLE_USER_MAP[currentRole];
  const displayName = session?.user.displayName || session?.user.username || '';

  const authHeaders = useCallback(() => {
    if (!session?.token) {
      return {
        'Content-Type': 'application/json'
      };
    }
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`
    };
  }, [session]);

  const loadBootstrap = useCallback(() => {
    return fetch(
      `${API_BASE_URL}/api/bootstrap`,
      {
        headers: authHeaders()
      }
    )
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const detail = data?.detail || `Bootstrap failed (${res.status})`;
          throw new Error(detail);
        }
        return data;
      })
      .then((data) => {
        setLiveProducts(data.products || []);
        setProductCategories(data.productCategories || []);
        setNotifs(data.notifications || []);
        setOrders(data.orders || []);
        setLiveDrivers(data.drivers || []);
        setInvoices(data.invoices || []);
        setPayments(data.payments || []);
        setPromotions(data.promotions || []);
        setComplaints(data.complaints || []);
        setStockTransferRequests(data.stockTransferRequests || []);
        setLiveDeliverySchedules(data.deliverySchedules || []);
        setLiveDeliveryProofs(data.deliveryProofs || []);
        setCustomers(data.customers || []);
        setVehicles(data.vehicles || []);
        setInventoryTransactions(data.inventoryTransactions || []);
        setLowStockRequests(data.lowStockRequests || []);
        setWarehouseActivityLogs(data.warehouseActivityLogs || []);
        setRdcLocations(data.rdcLocations || []);

        setUserAccounts(data.admin?.userAccounts || []);
        setAuditLogEntries(data.admin?.auditLogEntries || []);
        setSystemBackups(data.admin?.systemBackups || []);
        setAdminSystemSettings({
          platformName: data.admin?.systemSettings?.platformName || 'IslandLink Sales Distribution Network',
          defaultCurrency: data.admin?.systemSettings?.defaultCurrency || 'PHP - Philippine Peso (PHP)',
          lowStockThreshold: String(data.admin?.systemSettings?.lowStockThreshold || '100'),
          paymentGCash: String(data.admin?.systemSettings?.paymentGCash || 'true') === 'true',
          paymentMaya: String(data.admin?.systemSettings?.paymentMaya || 'true') === 'true',
          paymentBankTransfer: String(data.admin?.systemSettings?.paymentBankTransfer || 'true') === 'true',
          paymentCreditCard: String(data.admin?.systemSettings?.paymentCreditCard || 'false') === 'true',
          maxDeliveryDistanceKm: String(data.admin?.systemSettings?.maxDeliveryDistanceKm || '150'),
          deliveryWindowStart: data.admin?.systemSettings?.deliveryWindowStart || '06:00',
          deliveryWindowEnd: data.admin?.systemSettings?.deliveryWindowEnd || '18:00'
        });
        setAdminSecuritySettings({
          passwordPolicy: data.admin?.securitySettings?.passwordPolicy || 'Minimum 8 characters, 1 uppercase, 1 number',
          sessionTimeout: data.admin?.securitySettings?.sessionTimeout || '30 min',
          twoFactorEnabled: String(data.admin?.securitySettings?.twoFactorEnabled || 'true') === 'true'
        });
        setAdminRoles(data.admin?.roles || []);
        setNotificationRules((data.admin?.notificationRules || []).map((rule: NotificationRule) => ({ ...rule, enabled: Boolean(rule.enabled) })));
        setPendingRegistrations(data.admin?.pendingRegistrations || []);

        setMonthlySalesData(data.analytics?.monthlySalesData || []);
        setCategoryDistribution(data.analytics?.categoryDistribution || []);
        setRdcPerformance(data.analytics?.rdcPerformance || []);
        setTopProducts(data.analytics?.topProducts || []);
        setDemandForecast(data.analytics?.demandForecast || []);
      });
  }, [authHeaders]);

  const postAction = useCallback((path: string, method = 'POST', body?: Record<string, any>) => {
    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: authHeaders(),
      body: body ? JSON.stringify(body) : undefined
    }).then((res) => {
      if (!res.ok) {
        throw new Error(`Action failed: ${path}`);
      }
      return res.json().catch(() => ({}));
    });
  }, [authHeaders]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let mounted = true;
    const refresh = () => {
      loadBootstrap().catch((err: Error) => {
        // Token failures should return user to login cleanly.
        if (mounted && /401|token|bearer/i.test(err.message)) {
          setSession(null);
          setIsAuthenticated(false);
        }
      });
    };

    refresh();
    const intervalId = window.setInterval(refresh, 15000);
    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, loadBootstrap]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(payload?.detail, 'Login failed')
        };
      }

      const authSession = payload as AuthSession;
      const normalizedRole = normalizeRole(authSession?.user?.role);
      const normalizedSession: AuthSession = {
        ...authSession,
        user: {
          ...authSession.user,
          role: normalizedRole
        }
      };

      setSession(normalizedSession);
      setCurrentRole(normalizedRole);
      setIsAuthenticated(true);
      setActiveNav('Dashboard');
      setSidebarOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to backend' };
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...payload,
          role: 'customer'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.detail || 'Registration failed' };
      }
      return { ok: true, message: data?.message || 'Registration submitted' };
    } catch {
      return { ok: false, error: 'Unable to connect to backend' };
    }
  }, []);

  const registerStaff = useCallback(async (payload: StaffRegisterPayload) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/register`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.detail || 'Unable to create staff account' };
      }
      await loadBootstrap().catch(() => {
        // Keep current view even if refresh fails.
      });
      return { ok: true, message: data?.message || 'User account created successfully' };
    } catch {
      return { ok: false, error: 'Unable to connect to backend' };
    }
  }, [authHeaders, loadBootstrap]);

  const logout = useCallback(() => {
    setSession(null);
    setIsAuthenticated(false);
  }, []);

  const switchRole = useCallback((role: UserRole) => {
    if (!session || role !== session.user.role) {
      return;
    }
    setCurrentRole(role);
    setActiveNav('Dashboard');
    setSidebarOpen(false);
  }, [session]);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === item.productId);
      if (existing) {
        return prev.map((c) =>
        c.productId === item.productId ?
        { ...c, quantity: c.quantity + item.quantity } :
        c
        );
      }
      return [...prev, item];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((c) => c.productId !== productId));
      } else {
        setCart((prev) =>
        prev.map((c) => c.productId === productId ? { ...c, quantity } : c)
        );
      }
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const reserveStock = useCallback(
    (productId: string, quantity: number): boolean => {
      const product = liveProducts.find((p) => p.id === productId);
      if (!product) return false;
      const available = product.stock - product.reservedStock;
      if (available < quantity) return false;

      setLiveProducts((prev) =>
      prev.map((p) =>
      p.id === productId ?
      { ...p, reservedStock: p.reservedStock + quantity } :
      p
      )
      );
      return true;
    },
    [liveProducts]
  );

  const releaseStock = useCallback((productId: string, quantity: number) => {
    setLiveProducts((prev) =>
    prev.map((p) =>
    p.id === productId ?
    { ...p, reservedStock: Math.max(0, p.reservedStock - quantity) } :
    p
    )
    );
  }, []);

  const confirmOrder = useCallback(async (payload: {
    items: { productCode: string; quantity: number }[];
    paymentMethod: 'bank-transfer' | 'credit-card';
    paymentReference?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/customer/orders`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to place order') };
      }
      setCart([]);
      await loadBootstrap().catch(() => {});
      return { ok: true, orderNumber: body?.orderNumber };
    } catch {
      return { ok: false, error: 'Unable to place order' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateOrderStatus = useCallback(
    (orderId: string, newStatus: OrderStatus) => {
      setOrders((prev) =>
      prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o)
      );

      postAction(`/api/actions/orders/${encodeURIComponent(orderId)}/status`, 'PATCH', {
        status: newStatus
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
    },
    [loadBootstrap, postAction]
  );

  const updateDriverStatus = useCallback(
    (driverId: string, status: Driver['status']) => {
      setLiveDrivers((prev) =>
      prev.map((d) => d.id === driverId ? { ...d, status } : d)
      );

      postAction(`/api/actions/drivers/${encodeURIComponent(driverId)}/status`, 'PATCH', {
        status
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
    },
    [loadBootstrap, postAction]
  );

  const assignDriverToOrder = useCallback(
    (orderId: string, driverId: string) => {
      const driver = liveDrivers.find((d) => d.id === driverId);
      if (!driver || driver.status !== 'available') return false;

      setOrders((prev) =>
      prev.map((o) =>
      o.id === orderId ?
      { ...o, status: 'assigned' as OrderStatus, driverId } :
      o
      )
      );
      setLiveDrivers((prev) =>
      prev.map((d) =>
      d.id === driverId ? { ...d, status: 'on-delivery' } : d
      )
      );

      postAction(`/api/actions/orders/${encodeURIComponent(orderId)}/assign-driver`, 'POST', {
        driverId
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
      return true;
    },
    [liveDrivers, loadBootstrap, postAction]
  );

  const cancelOrder = useCallback((orderId: string) => {
    setOrders((prev) =>
    prev.map((o) =>
    o.id === orderId && (o.status === 'pending' || o.status === 'confirmed') ?
    { ...o, status: 'cancelled' as const } :
    o
    )
    );

    postAction(`/api/actions/orders/${encodeURIComponent(orderId)}/cancel`)
      .then(() => loadBootstrap())
      .catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
  }, [loadBootstrap, postAction]);

  const unreadCount = notifs.filter(
    (n) => !n.read && n.role.includes(currentRole)
  ).length;

  const markAsRead = useCallback((id: string) => {
    setNotifs((prev) =>
    prev.map((n) => n.id === id ? { ...n, read: true } : n)
    );

    postAction(`/api/actions/notifications/${encodeURIComponent(id)}/read`, 'POST', {
      username: currentUsername,
      role: currentRole
    }).then(() => loadBootstrap()).catch(() => {
      // Keep optimistic UI; next refresh will reconcile.
    });
  }, [currentRole, currentUsername, loadBootstrap, postAction]);

  const markAllAsRead = useCallback(() => {
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));

    postAction('/api/actions/notifications/read-all', 'POST', {
      username: currentUsername,
      role: currentRole
    }).then(() => loadBootstrap()).catch(() => {
      // Keep optimistic UI; next refresh will reconcile.
    });
  }, [currentRole, currentUsername, loadBootstrap, postAction]);

  const updateDeliveryStatus = useCallback(
    (deliveryId: string, status: DeliverySchedule['status']) => {
      setLiveDeliverySchedules((prev) =>
      prev.map((d) => d.id === deliveryId ? { ...d, status } : d)
      );

      postAction(`/api/actions/deliveries/${encodeURIComponent(deliveryId)}/status`, 'PATCH', {
        status
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
    },
    [loadBootstrap, postAction]
  );

  const reportDelay = useCallback(
    (deliveryId: string, reason: string, newEta: string) => {
      setLiveDeliverySchedules((prev) =>
      prev.map((d) =>
      d.id === deliveryId ?
      { ...d, status: 'delayed' as const, estimatedArrival: newEta } :
      d
      )
      );

      postAction(`/api/actions/deliveries/${encodeURIComponent(deliveryId)}/delay`, 'POST', {
        reason,
        newEta
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
    },
    [loadBootstrap, postAction]
  );

  const reassignDeliveryDriver = useCallback(
    (deliveryId: string, newDriverId: string) => {
      const newDriver = liveDrivers.find((d) => d.id === newDriverId);
      if (!newDriver || newDriver.status !== 'available') return;

      setLiveDeliverySchedules((prev) => {
        const delivery = prev.find((d) => d.id === deliveryId);
        if (!delivery) return prev;
        // Free old driver
        setLiveDrivers((drivers) =>
        drivers.map((dr) =>
        dr.id === delivery.driverId ?
        { ...dr, status: 'available' as const } :
        dr.id === newDriverId ?
        { ...dr, status: 'on-delivery' as const } :
        dr
        )
        );
        return prev.map((d) =>
        d.id === deliveryId ?
        {
          ...d,
          driverId: newDriverId,
          driverName: newDriver.name,
          vehicleId: newDriver.vehicleId,
          status:
          d.status === 'delayed' ? 'in-progress' as const : d.status
        } :
        d
        );
      });

      postAction(`/api/actions/deliveries/${encodeURIComponent(deliveryId)}/reassign`, 'POST', {
        driverId: newDriverId
      }).then(() => loadBootstrap()).catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
    },
    [liveDrivers, loadBootstrap, postAction]
  );

  const collectPodSignature = useCallback((podId: string) => {
    setLiveDeliveryProofs((prev) =>
    prev.map((p) =>
    p.id === podId ? { ...p, signatureCollected: true } : p
    )
    );

    postAction(`/api/actions/pods/${encodeURIComponent(podId)}/collect-signature`)
      .then(() => loadBootstrap())
      .catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
  }, [loadBootstrap, postAction]);

  const uploadPodPhoto = useCallback((podId: string) => {
    setLiveDeliveryProofs((prev) =>
    prev.map((p) => p.id === podId ? { ...p, photoUploaded: true } : p)
    );

    postAction(`/api/actions/pods/${encodeURIComponent(podId)}/upload-photo`)
      .then(() => loadBootstrap())
      .catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
  }, [loadBootstrap, postAction]);

  const completePod = useCallback((podId: string) => {
    setLiveDeliveryProofs((prev) =>
    prev.map((p) =>
    p.id === podId ?
    {
      ...p,
      signatureCollected: true,
      photoUploaded: true,
      completedAt: new Date().
      toISOString().
      slice(0, 16).
      replace('T', ' ')
    } :
    p
    )
    );

    postAction(`/api/actions/pods/${encodeURIComponent(podId)}/complete`)
      .then(() => loadBootstrap())
      .catch(() => {
        // Keep optimistic UI; next refresh will reconcile.
      });
  }, [loadBootstrap, postAction]);

  const scheduleDelivery = useCallback(
    (
    orderId: string,
    driverId: string,
    scheduledDate: string,
    timeSlot: string,
    priority: string)
    : boolean => {
      const order = orders.find((o) => o.id === orderId);
      const driver = liveDrivers.find((d) => d.id === driverId);
      if (!order || !driver || driver.status !== 'available') return false;

      const vehicle = vehicles.find((v) => v.id === driver.vehicleId);
      const timeMap: Record<string, string> = {
        morning: '09:00',
        afternoon: '13:00',
        evening: '17:00'
      };
      const etaTime = timeMap[timeSlot] || '10:00';

      // Update order status to assigned
      setOrders((prev) =>
      prev.map((o) =>
      o.id === orderId ?
      { ...o, status: 'assigned' as OrderStatus, driverId } :
      o
      )
      );

      // Set driver to on-delivery
      setLiveDrivers((prev) =>
      prev.map((d) =>
      d.id === driverId ? { ...d, status: 'on-delivery' as const } : d
      )
      );

      // Create delivery schedule entry
      const newSchedule: DeliverySchedule = {
        id: `ds-${Date.now()}`,
        orderId,
        driverId,
        driverName: driver.name,
        vehicleId: driver.vehicleId,
        route: `${order.rdcSource} â†’ ${order.customerName}`,
        status: 'scheduled',
        scheduledDate,
        estimatedArrival: `${scheduledDate} ${etaTime}`,
        customerName: order.customerName,
        destination: order.rdcSource
      };

      setLiveDeliverySchedules((prev) => [...prev, newSchedule]);
      return true;
    },
    [orders, liveDrivers]
  );

  const markRouteOptimized = useCallback((routeId: string) => {
    setOptimizedRouteIds((prev) =>
    prev.includes(routeId) ? prev : [...prev, routeId]
    );
  }, []);

  const markAllRoutesOptimized = useCallback((routeIds: string[]) => {
    setOptimizedRouteIds((prev) => {
      const newIds = routeIds.filter((id) => !prev.includes(id));
      return [...prev, ...newIds];
    });
  }, []);

  const optimizeRoutes = useCallback(async (routeIds?: string[]) => {
    const data = await postAction('/api/actions/routes/optimize', 'POST', {
      routeIds: routeIds && routeIds.length > 0 ? routeIds : undefined
    });
    return (data?.results || []) as RouteOptimizationResult[];
  }, [postAction]);

  const applyRouteOptimization = useCallback(async (routeIds: string[]) => {
    if (!routeIds.length) {
      return false;
    }
    try {
      await postAction('/api/actions/routes/apply', 'POST', { routeIds });
      await loadBootstrap();
      return true;
    } catch {
      return false;
    }
  }, [loadBootstrap, postAction]);

  const createPromotion = useCallback(async (payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/promotions`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to create promotion')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Promotion created successfully' };
    } catch {
      return { ok: false, error: 'Unable to create promotion' };
    }
  }, [authHeaders, loadBootstrap]);

  const updatePromotion = useCallback(async (promotionId: string, payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/promotions/${encodeURIComponent(promotionId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to update promotion')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Promotion updated successfully' };
    } catch {
      return { ok: false, error: 'Unable to update promotion' };
    }
  }, [authHeaders, loadBootstrap]);

  const removePromotion = useCallback(async (promotionId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/promotions/${encodeURIComponent(promotionId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to delete promotion')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Promotion deleted successfully' };
    } catch {
      return { ok: false, error: 'Unable to delete promotion' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateProfile = useCallback(async (payload: ProfileUpdatePayload) => {
    const cleanPayload: ProfileUpdatePayload = {};
    if (typeof payload.displayName === 'string') {
      cleanPayload.displayName = payload.displayName.trim();
    }
    if (typeof payload.email === 'string') {
      cleanPayload.email = payload.email.trim();
    }
    if (typeof payload.phone === 'string') {
      cleanPayload.phone = payload.phone.trim();
    }
    if (typeof payload.location === 'string') {
      cleanPayload.location = payload.location.trim();
    }
    if (typeof payload.password === 'string' && payload.password.trim()) {
      cleanPayload.password = payload.password;
    }

    try {
      const data = await postAction('/api/actions/profile/update', 'POST', cleanPayload);
      const updated = data?.profile as { displayName?: string; email?: string } | undefined;

      setSession((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          user: {
            ...prev.user,
            displayName: updated?.displayName || cleanPayload.displayName || prev.user.displayName,
            email: updated?.email || cleanPayload.email || prev.user.email
          }
        };
      });

      await loadBootstrap().catch(() => {
        // Keep local session update even if bootstrap refresh fails.
      });

      return { ok: true, message: 'Profile updated successfully' };
    } catch {
      return { ok: false, error: 'Unable to update profile' };
    }
  }, [loadBootstrap, postAction]);

  const payInvoice = useCallback(async (invoiceId: string, payload: {
    paymentMethod: 'bank-transfer' | 'credit-card';
    referenceNumber?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/customer/invoices/${encodeURIComponent(invoiceId)}/pay`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to pay invoice') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, paymentNumber: body?.paymentNumber };
    } catch {
      return { ok: false, error: 'Unable to pay invoice' };
    }
  }, [authHeaders, loadBootstrap]);

  const createCustomerComplaint = useCallback(async (payload: {
    subject: string;
    description: string;
    priority?: 'low' | 'medium' | 'high';
    orderId?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/customer/complaints`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to submit request') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, complaintNumber: body?.complaintNumber };
    } catch {
      return { ok: false, error: 'Unable to submit request' };
    }
  }, [authHeaders, loadBootstrap]);

  const approveUser = useCallback(async (userId: string) => {
    try {
      await postAction(`/api/actions/users/${encodeURIComponent(userId)}/approve`, 'POST', {});
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Account approved. Notification email sent.' };
    } catch {
      return { ok: false, error: 'Unable to approve user' };
    }
  }, [loadBootstrap, postAction]);

  const rejectUser = useCallback(async (userId: string, reason?: string) => {
    try {
      await postAction(`/api/actions/users/${encodeURIComponent(userId)}/reject`, 'POST', { reason: reason ?? '' });
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Account rejected. Notification email sent.' };
    } catch {
      return { ok: false, error: 'Unable to reject user' };
    }
  }, [loadBootstrap, postAction]);

  const resetUserPassword = useCallback(async (userId: string) => {
    try {
      await postAction(`/api/actions/users/${encodeURIComponent(userId)}/reset-password`, 'POST', {});
      return { ok: true, message: 'Password reset. Temporary password emailed.' };
    } catch {
      return { ok: false, error: 'Unable to reset password' };
    }
  }, [postAction]);

  const setUserStatus = useCallback(async (userId: string, status: string) => {
    try {
      await postAction(`/api/actions/users/${encodeURIComponent(userId)}/status`, 'PATCH', { status });
      await loadBootstrap().catch(() => {});
      return { ok: true, message: `Account ${status === 'active' ? 'enabled' : 'disabled'}.` };
    } catch {
      return { ok: false, error: 'Unable to update user status' };
    }
  }, [loadBootstrap, postAction]);

  const deleteUser = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return { ok: false, error: body.detail || 'Unable to delete user' };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'User deleted.' };
    } catch {
      return { ok: false, error: 'Unable to delete user' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateAdminSystemSettings = useCallback(async (payload: AdminSystemSettings) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/system-settings`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update system settings') };
      }
      setAdminSystemSettings(payload);
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'System settings updated' };
    } catch {
      return { ok: false, error: 'Unable to update system settings' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateAdminSecuritySettings = useCallback(async (payload: AdminSecuritySettings) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/security-settings`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update security settings') };
      }
      setAdminSecuritySettings(payload);
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Security settings updated' };
    } catch {
      return { ok: false, error: 'Unable to update security settings' };
    }
  }, [authHeaders, loadBootstrap]);

  const createAdminRole = useCallback(async (payload: { code?: string; name: string; description?: string }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/roles`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to create role') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Role created' };
    } catch {
      return { ok: false, error: 'Unable to create role' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateAdminRole = useCallback(async (roleId: string, payload: { name: string; description?: string }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/roles/${encodeURIComponent(roleId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update role') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Role updated' };
    } catch {
      return { ok: false, error: 'Unable to update role' };
    }
  }, [authHeaders, loadBootstrap]);

  const deleteAdminRole = useCallback(async (roleId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/roles/${encodeURIComponent(roleId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to delete role') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Role deleted' };
    } catch {
      return { ok: false, error: 'Unable to delete role' };
    }
  }, [authHeaders, loadBootstrap]);

  const createNotificationRule = useCallback(async (payload: { event: string; recipients: string; channel: string; enabled: boolean }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/notification-rules`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to create notification rule') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Notification rule created' };
    } catch {
      return { ok: false, error: 'Unable to create notification rule' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateNotificationRule = useCallback(async (ruleId: string, payload: { event: string; recipients: string; channel: string; enabled: boolean }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/notification-rules/${encodeURIComponent(ruleId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update notification rule') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Notification rule updated' };
    } catch {
      return { ok: false, error: 'Unable to update notification rule' };
    }
  }, [authHeaders, loadBootstrap]);

  const deleteNotificationRule = useCallback(async (ruleId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/notification-rules/${encodeURIComponent(ruleId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to delete notification rule') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Notification rule deleted' };
    } catch {
      return { ok: false, error: 'Unable to delete notification rule' };
    }
  }, [authHeaders, loadBootstrap]);

  const createSystemBackup = useCallback(async (backupType: 'full' | 'incremental' = 'full') => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/backups`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ type: backupType })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to create backup') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Backup created' };
    } catch {
      return { ok: false, error: 'Unable to create backup' };
    }
  }, [authHeaders, loadBootstrap]);

  const restoreSystemBackup = useCallback(async (backupId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/backups/${encodeURIComponent(backupId)}/restore`, {
        method: 'POST',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to restore backup') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Backup restore recorded' };
    } catch {
      return { ok: false, error: 'Unable to restore backup' };
    }
  }, [authHeaders, loadBootstrap]);

  const deleteSystemBackup = useCallback(async (backupId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/backups/${encodeURIComponent(backupId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to delete backup') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Backup deleted' };
    } catch {
      return { ok: false, error: 'Unable to delete backup' };
    }
  }, [authHeaders, loadBootstrap]);

  const deleteAuditLogEntry = useCallback(async (auditLogId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/admin/audit-logs/${encodeURIComponent(auditLogId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to delete audit log') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Audit log deleted' };
    } catch {
      return { ok: false, error: 'Unable to delete audit log' };
    }
  }, [authHeaders, loadBootstrap]);

  const createProduct = useCallback(async (payload: {
    name: string;
    category: string;
    price: number;
    stock: number;
    sku: string;
    rdcLocation: string;
    image?: string;
    unit?: string;
    minOrder?: number;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/products`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to create product')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Product created successfully' };
    } catch {
      return { ok: false, error: 'Unable to create product' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateProduct = useCallback(async (productId: string, payload: {
    name: string;
    category: string;
    price: number;
    stock: number;
    sku: string;
    rdcLocation: string;
    image?: string;
    unit?: string;
    minOrder?: number;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/products/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to update product')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Product updated successfully' };
    } catch {
      return { ok: false, error: 'Unable to update product' };
    }
  }, [authHeaders, loadBootstrap]);

  const removeProduct = useCallback(async (productId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to remove product')
        };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, message: 'Product removed successfully' };
    } catch {
      return { ok: false, error: 'Unable to remove product' };
    }
  }, [authHeaders, loadBootstrap]);

  const uploadProductImage = useCallback(async (file: File) => {
    try {
      const data = new FormData();
      data.append('file', file);
      const headers: Record<string, string> = {};
      if (session?.token) {
        headers.Authorization = `Bearer ${session.token}`;
      }

      const res = await fetch(`${API_BASE_URL}/api/actions/products/upload-image`, {
        method: 'POST',
        headers,
        body: data
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: normalizeApiError(body?.detail, 'Unable to upload image')
        };
      }
      return { ok: true, imageUrl: body?.imageUrl };
    } catch {
      return { ok: false, error: 'Unable to upload image' };
    }
  }, [session]);

  const createStockTransfer = useCallback(async (payload: {
    fromRdc: string;
    toRdc: string;
    productCode: string;
    quantity: number;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/stock-transfers`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to create stock transfer') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, transferNumber: body?.transferNumber };
    } catch {
      return { ok: false, error: 'Unable to create stock transfer' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateStockTransferStatus = useCallback(async (
    transferNumber: string,
    status: 'approved' | 'rejected' | 'cancelled'
  ) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/actions/stock-transfers/${encodeURIComponent(transferNumber)}/status`,
        {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({ status })
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update transfer status') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to update transfer status' };
    }
  }, [authHeaders, loadBootstrap]);

  const createLowStockRequest = useCallback(async (payload: {
    productCode: string;
    rdcName: string;
    currentStock: number;
    requestedQty: number;
    notes?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/low-stock-requests`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to create restock request') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true, requestNumber: body?.requestNumber };
    } catch {
      return { ok: false, error: 'Unable to create restock request' };
    }
  }, [authHeaders, loadBootstrap]);

  const adjustInventory = useCallback(async (payload: {
    productCode: string;
    rdcName: string;
    quantity: number;
    adjustmentType: 'add' | 'remove' | 'set';
    notes?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/inventory/adjust`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to adjust inventory') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to adjust inventory' };
    }
  }, [authHeaders, loadBootstrap]);

  const updateRdcLocation = useCallback(async (rdcId: string, payload: { name: string; address: string; manager: string; phone: string }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/actions/rdc-locations/${encodeURIComponent(rdcId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: normalizeApiError(body?.detail, 'Unable to update RDC location') };
      }
      await loadBootstrap().catch(() => {});
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to update RDC location' };
    }
  }, [authHeaders, loadBootstrap]);

  return {
    isAuthenticated,
    displayName,
    login,
    register,
    registerStaff,
    logout,
    currentRole,
    switchRole,
    activeNav,
    setActiveNav,
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    cartTotal,
    cartCount,
    liveProducts,
    productCategories,
    reserveStock,
    releaseStock,
    confirmOrder,
    notifications: notifs.filter((n) => n.role.includes(currentRole)),
    unreadCount,
    markAsRead,
    markAllAsRead,
    orders,
    updateOrderStatus,
    cancelOrder,
    liveDrivers,
    updateDriverStatus,
    assignDriverToOrder,
    invoices,
    payments,
    payInvoice,
    promotions,
    setPromotions,
    createPromotion,
    updatePromotion,
    removePromotion,
    complaints,
    setComplaints,
    createCustomerComplaint,
    stockTransferRequests,
    setStockTransferRequests,
    liveDeliverySchedules,
    updateDeliveryStatus,
    reportDelay,
    reassignDeliveryDriver,
    liveDeliveryProofs,
    collectPodSignature,
    uploadPodPhoto,
    completePod,
    scheduleDelivery,
    optimizedRouteIds,
    markRouteOptimized,
    markAllRoutesOptimized,
    optimizeRoutes,
    applyRouteOptimization,
    updateProfile,
    approveUser,
    rejectUser,
    resetUserPassword,
    setUserStatus,
    deleteUser,
    createProduct,
    updateProduct,
    removeProduct,
    uploadProductImage,
    customers,
    vehicles,
    inventoryTransactions,
    lowStockRequests,
    warehouseActivityLogs,
    rdcLocations,
    userAccounts,
    auditLogEntries,
    systemBackups,
    adminSystemSettings,
    adminSecuritySettings,
    adminRoles,
    notificationRules,
    updateAdminSystemSettings,
    updateAdminSecuritySettings,
    createAdminRole,
    updateAdminRole,
    deleteAdminRole,
    createNotificationRule,
    updateNotificationRule,
    deleteNotificationRule,
    createSystemBackup,
    restoreSystemBackup,
    deleteSystemBackup,
    deleteAuditLogEntry,
    createStockTransfer,
    updateStockTransferStatus,
    createLowStockRequest,
    adjustInventory,
    updateRdcLocation,
    pendingRegistrations,
    monthlySalesData,
    categoryDistribution,
    rdcPerformance,
    topProducts,
    demandForecast
  };
}
