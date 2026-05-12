import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KPICard } from '../components/shared/KPICard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable, type Column } from '../components/shared/DataTable';
import { type Product, type Order, type Invoice, type Payment, type Promotion, type Customer, type Driver, type DeliverySchedule } from '../types/domain';
import { type CartItem } from '../hooks/useAppState';
import { CheckoutModal } from '../components/customer/CheckoutModal';
import { LeafletTrackingMap } from '../components/customer/LeafletTrackingMap';
import { ShoppingBagIcon, PackageIcon, TruckIcon, ClockIcon, SearchIcon, PlusIcon, MinusIcon, ShoppingCartIcon, XIcon, CheckCircleIcon, CircleIcon, UserIcon, ReceiptIcon, DownloadIcon, CreditCardIcon, AlertCircleIcon, CalendarClockIcon, EditIcon, SaveIcon, LockIcon, MailIcon, PhoneIcon, MapIcon, TagIcon, BellIcon, ArrowLeftIcon, StarIcon, RotateCcwIcon, CheckCircle2Icon, SparklesIcon, PercentIcon, GiftIcon, TrashIcon } from 'lucide-react';
interface CustomerDashboardProps {
  activeNav: string;
  products: Product[];
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  confirmOrder: (payload: {
    items: { productCode: string; quantity: number }[];
    paymentMethod: 'bank-transfer' | 'credit-card';
    paymentReference?: string;
  }) => Promise<{ ok: boolean; error?: string; orderNumber?: string }>;
  orders: Order[];
  cancelOrder: (orderId: string) => void;
  invoices: Invoice[];
  payments: Payment[];
  payInvoice: (invoiceId: string, payload: {
    paymentMethod: 'bank-transfer' | 'credit-card';
    referenceNumber?: string;
  }) => Promise<{ ok: boolean; error?: string; paymentNumber?: string }>;
  promotions: Promotion[];
  notifications: {
    id: string;
    title: string;
    message: string;
    type: string;
    timestamp: string;
    read: boolean;
    role: string[];
  }[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  customers: Customer[];
  updateProfile: (payload: {
    displayName?: string;
    email?: string;
    phone?: string;
    location?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  createCustomerComplaint: (payload: {
    subject: string;
    description: string;
    priority?: 'low' | 'medium' | 'high';
    orderId?: string;
  }) => Promise<{ ok: boolean; error?: string; complaintNumber?: string }>;
  liveDrivers: Driver[];
  liveDeliverySchedules: DeliverySchedule[];
  displayName?: string;
  onNavChange?: (nav: string) => void;
  openCartOnNav?: boolean;
  onCartOpened?: () => void;
}
function ProductAddToCart({
  product,
  available,
  addToCart,
  unitPrice = product.price

}: {product: Product;available: number;addToCart: (item: CartItem) => void;unitPrice?: number;}) {
  const [qty, setQty] = useState(product.minOrder);
  const maxQty = available;
  const effectivePrice = unitPrice * qty;
  return <div className="mt-3 space-y-2">
      <div className="flex items-center gap-2">
        <button onClick={(e) => {
        e.stopPropagation();
        setQty(Math.max(product.minOrder, qty - product.minOrder));
      }} disabled={qty <= product.minOrder} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition-colors">
          <MinusIcon className="h-3.5 w-3.5" />
        </button>
        <input type="number" value={qty} min={product.minOrder} max={maxQty} step={product.minOrder} onClick={(e) => e.stopPropagation()} onChange={(e) => {
        const val = parseInt(e.target.value) || product.minOrder;
        setQty(Math.max(product.minOrder, Math.min(maxQty, val)));
      }} className="w-16 text-center text-sm font-semibold text-slate-900 border border-slate-200 rounded-lg py-1 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
        <button onClick={(e) => {
        e.stopPropagation();
        setQty(Math.min(maxQty, qty + product.minOrder));
      }} disabled={qty + product.minOrder > maxQty} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition-colors">
          <PlusIcon className="h-3.5 w-3.5" />
        </button>
        <span className="text-[10px] text-slate-400 ml-auto">
          {product.unit}s
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Total:{' '}
          <span className="font-semibold text-slate-700">
            â‚±
            {effectivePrice.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })}
          </span>
        </span>
      </div>
      <button onClick={(e) => {
      e.stopPropagation();
      if (available >= qty) {
        addToCart({
          productId: product.id,
          productName: product.name,
          quantity: qty,
          price: unitPrice,
          unit: product.unit
        });
      }
    }} disabled={available < product.minOrder} className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-purple-600 to-violet-600 text-white hover:from-purple-500 hover:to-violet-500 disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors">
        <ShoppingCartIcon className="h-4 w-4" />
        Add to Cart
      </button>
    </div>;
}
export function CustomerDashboard({
  activeNav,
  products,
  cart,
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart,
  cartTotal,
  cartCount,
  confirmOrder,
  orders,
  cancelOrder,
  invoices,
  payments,
  payInvoice,
  promotions,
  notifications,
  markAsRead,
  markAllAsRead,
  customers,
  updateProfile,
  createCustomerComplaint,
  liveDrivers,
  liveDeliverySchedules,
  displayName,
  onNavChange,
  openCartOnNav,
  onCartOpened
}: CustomerDashboardProps) {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [orderTab, setOrderTab] = useState<'current' | 'completed'>('current');
  const [returnFormState, setReturnFormState] = useState<{
    orderId: string;
    reason: string;
    details: string;
    submitted: boolean;
  } | null>(null);
  const [reviewFormState, setReviewFormState] = useState<{
    orderId: string;
    rating: number;
    text: string;
    submitted: boolean;
  } | null>(null);
  const [showAllPromotions, setShowAllPromotions] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    email: '',
    phone: '',
    location: ''
  });
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [billingActionId, setBillingActionId] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingModalInvoice, setBillingModalInvoice] = useState<Invoice | null>(null);
  const [billingPaymentMethod, setBillingPaymentMethod] = useState<'bank-transfer' | 'credit-card'>('bank-transfer');
  const [billingPaymentReference, setBillingPaymentReference] = useState('');
  const [trackingMessage, setTrackingMessage] = useState<string | null>(null);
  const primaryCustomer = customers[0] || {
    id: 'c-1',
    name: 'Customer',
    storeName: 'Store',
    location: '-',
    phone: '-',
    email: '-',
    totalOrders: 0,
    totalSpent: 0
  };
  useEffect(() => {
    setProfileForm({
      displayName: primaryCustomer.name || displayName || '',
      email: primaryCustomer.email || '',
      phone: primaryCustomer.phone || '',
      location: primaryCustomer.location || ''
    });
  }, [displayName, primaryCustomer.email, primaryCustomer.location, primaryCustomer.name, primaryCustomer.phone]);
  // Auto-open cart when navigated from top bar cart icon
  useEffect(() => {
    if (openCartOnNav && activeNav === 'Products') {
      setShowCart(true);
      onCartOpened?.();
    }
  }, [openCartOnNav, activeNav, onCartOpened]);
  const customerOrders = primaryCustomer.id ? orders.filter((o) => o.customerId === primaryCustomer.id) : [];
  const customerOrderIds = new Set(customerOrders.map((order) => order.id));
  const customerInvoices = invoices.filter((inv) => customerOrderIds.has(inv.orderId));
  const activePromotions = promotions.filter((p) => p.status === 'active');
  const scheduledPromotions = promotions.filter((p) => p.status === 'scheduled');
  const categoryColors = [
    'from-orange-500 to-amber-500',
    'from-blue-500 to-cyan-500',
    'from-teal-500 to-emerald-500',
    'from-fuchsia-500 to-pink-500',
    'from-violet-500 to-purple-500',
    'from-rose-500 to-red-500'
  ];
  const categories = Array.from(new Set(products.map((p) => p.category))).map((name, index) => ({
    name,
    color: categoryColors[index % categoryColors.length]
  }));
  const filteredProducts = products.filter((p) => {
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    const lowerSearch = searchQuery.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(lowerSearch) || p.sku.toLowerCase().includes(lowerSearch);
    return matchesCategory && matchesSearch;
  });
  const activeOrders = customerOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const deliveredOrders = customerOrders.filter((o) => o.status === 'delivered');
  const firstName = (primaryCustomer.name || displayName || 'Customer').split(' ')[0];
  const customerInitials = (primaryCustomer.name || displayName || 'CU').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const getPromoForProduct = (productId: string) => {
    return activePromotions.find((p) => p.applicableProducts.includes(productId));
  };
  const handleProfileSave = async () => {
    setProfileSubmitting(true);
    setProfileError(null);
    const result = await updateProfile(profileForm);
    setProfileSubmitting(false);
    if (!result.ok) {
      setProfileError(result.error || 'Unable to update profile');
      return;
    }
    setEditingProfile(false);
  };
  const handlePasswordUpdate = async () => {
    setPasswordError(null);
    if (!passwordForm.newPassword.trim()) {
      setPasswordError('New password is required');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    setPasswordSubmitting(true);
    const result = await updateProfile({ password: passwordForm.newPassword });
    setPasswordSubmitting(false);
    if (!result.ok) {
      setPasswordError(result.error || 'Unable to update password');
      return;
    }
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };
  const handleInvoiceDownload = (invoice: Invoice) => {
    const relatedOrder = customerOrders.find((order) => order.id === invoice.orderId);
    const contents = [
      `Invoice: ${invoice.id}`,
      `Order: ${invoice.orderId}`,
      `Customer: ${invoice.customerName}`,
      `Issued: ${invoice.issuedDate}`,
      `Due: ${invoice.dueDate}`,
      `Status: ${invoice.status}`,
      '',
      'Items:',
      ...(relatedOrder?.items.map((item) => `${item.productName} x${item.quantity} @ ${item.price}`) || []),
      '',
      `Subtotal: ${invoice.amount}`,
      `Tax: ${invoice.tax}`,
      `Total: ${invoice.total}`
    ].join('\n');
    const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${invoice.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };
  const handleInvoicePayment = async () => {
    if (!billingModalInvoice) {
      return;
    }
    if (!billingPaymentReference.trim()) {
      setBillingError('Payment reference is required');
      return;
    }
    setBillingActionId(billingModalInvoice.id);
    setBillingError(null);
    const result = await payInvoice(billingModalInvoice.id, {
      paymentMethod: billingPaymentMethod,
      referenceNumber: billingPaymentReference.trim()
    });
    setBillingActionId(null);
    if (!result.ok) {
      setBillingError(result.error || 'Unable to pay invoice');
      return;
    }
    setBillingModalInvoice(null);
    setBillingPaymentReference('');
  };
  const openBillingModal = (invoice: Invoice) => {
    setBillingError(null);
    setBillingPaymentMethod('bank-transfer');
    setBillingPaymentReference('');
    setBillingModalInvoice(invoice);
  };
  const submitOrderComplaint = async (payload: {
    orderId: string;
    subject: string;
    description: string;
    priority?: 'low' | 'medium' | 'high';
  }) => {
    const result = await createCustomerComplaint(payload);
    return result.ok;
  };
  // â”€â”€â”€ NOTIFICATIONS â”€â”€â”€
  if (activeNav === 'Notifications') {
    return <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Order confirmations, delivery updates, and promotions
            </p>
          </div>
          {notifications.length > 0 && <button onClick={markAllAsRead} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
              Clear All
            </button>}
        </div>

        <div className="space-y-3">
          {notifications.length === 0 ? <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
              <BellIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">No notifications yet</p>
            </div> : <AnimatePresence>
              {notifications.map((notif, i) => <motion.div key={notif.id} initial={{
            opacity: 0,
            y: 12
          }} animate={{
            opacity: 1,
            y: 0
          }} exit={{
            opacity: 0,
            scale: 0.95,
            transition: {
              duration: 0.2
            }
          }} transition={{
            duration: 0.3,
            delay: i * 0.04
          }} className={`relative bg-white rounded-xl border shadow-sm p-4 flex items-start gap-4 ${notif.read ? 'border-slate-200' : 'border-purple-200 bg-purple-50/30'}`}>
                  <button onClick={() => markAsRead(notif.id)} className="absolute top-3 right-3 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <XIcon className="h-4 w-4" />
                  </button>
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${notif.type === 'order-update' ? 'bg-blue-50' : notif.type === 'delivery-status' ? 'bg-teal-50' : notif.type === 'warning' ? 'bg-red-50' : 'bg-purple-50'}`}>
                    {notif.type === 'order-update' ? <ShoppingCartIcon className="h-5 w-5 text-blue-600" /> : notif.type === 'delivery-status' ? <TruckIcon className="h-5 w-5 text-teal-600" /> : notif.type === 'warning' ? <AlertCircleIcon className="h-5 w-5 text-red-600" /> : <TagIcon className="h-5 w-5 text-purple-600" />}
                  </div>
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-medium ${notif.read ? 'text-slate-700' : 'text-slate-900'}`}>
                        {notif.title}
                      </p>
                      {!notif.read && <span className="h-2 w-2 rounded-full bg-purple-500 flex-shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {notif.timestamp}
                    </p>
                  </div>
                </motion.div>)}
            </AnimatePresence>}
        </div>
      </div>;
  }
  // â”€â”€â”€ ACCOUNT â”€â”€â”€
  if (activeNav === 'Account') {
    const customer = primaryCustomer;
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">My Account</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your profile information
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 max-w-4xl">
          <motion.div initial={{
          opacity: 0,
          y: 16
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.4
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Profile Information
              </h3>
              <button onClick={() => {
              if (editingProfile) {
                void handleProfileSave();
              } else {
                setEditingProfile(true);
              }
            }} disabled={profileSubmitting} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 disabled:opacity-50 transition-colors">
                {editingProfile ? <>
                    <SaveIcon className="h-3 w-3" /> Save
                  </> : <>
                    <EditIcon className="h-3 w-3" /> Edit
                  </>}
              </button>
            </div>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-16 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xl font-bold">
                {customerInitials}
              </div>
              <div>
                <p className="text-lg font-semibold text-slate-900">
                  {customer.name}
                </p>
                <p className="text-sm text-slate-500">{customer.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Full Name
                </label>
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-slate-400" />
                  {editingProfile ? <input type="text" value={profileForm.displayName} onChange={(e) => setProfileForm((prev) => ({ ...prev, displayName: e.target.value }))} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" /> : <span className="text-sm text-slate-700">
                      {customer.name}
                    </span>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Email
                </label>
                <div className="flex items-center gap-2">
                  <MailIcon className="h-4 w-4 text-slate-400" />
                  {editingProfile ? <input type="email" value={profileForm.email} onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" /> : <span className="text-sm text-slate-700">
                      {customer.email}
                    </span>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Phone
                </label>
                <div className="flex items-center gap-2">
                  <PhoneIcon className="h-4 w-4 text-slate-400" />
                  {editingProfile ? <input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" /> : <span className="text-sm text-slate-700">
                      {customer.phone}
                    </span>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Location
                </label>
                <div className="flex items-center gap-2">
                  <MapIcon className="h-4 w-4 text-slate-400" />
                  {editingProfile ? <input type="text" value={profileForm.location} onChange={(e) => setProfileForm((prev) => ({ ...prev, location: e.target.value }))} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" /> : <span className="text-sm text-slate-700">
                      {customer.location}
                    </span>}
                </div>
              </div>
            </div>
            {profileError && <p className="mt-4 text-sm text-red-600">{profileError}</p>}
          </motion.div>

          <motion.div initial={{
          opacity: 0,
          y: 16
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.4,
          delay: 0.1
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Change Password
            </h3>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))} placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))} placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))} placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                </div>
              </div>
              {passwordError && <p className="text-sm text-red-600">{passwordError}</p>}
              <button onClick={() => {
              void handlePasswordUpdate();
            }} disabled={passwordSubmitting} className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white text-sm font-medium rounded-lg hover:from-purple-500 hover:to-violet-500 disabled:opacity-50 transition-colors">
                Update Password
              </button>
            </div>
          </motion.div>
        </div>
      </div>;
  }
  // â”€â”€â”€ BILLING â”€â”€â”€
  if (activeNav === 'Billing') {
    const totalOutstanding = customerInvoices.filter((i) => i.status === 'pending' || i.status === 'overdue').reduce((sum, i) => sum + i.total, 0);
    const totalPaid = customerInvoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
    const overdueCount = customerInvoices.filter((i) => i.status === 'overdue').length;
    const billingModalOrder = billingModalInvoice ? customerOrders.find((order) => order.id === billingModalInvoice.orderId) : null;
    const billingModalMethodLabel = billingPaymentMethod === 'bank-transfer' ? 'Bank Transfer' : 'Credit Card';
    const billingModalReferenceLabel = billingPaymentMethod === 'bank-transfer' ? 'Transfer Reference' : 'Card Reference';
    const billingModalItems = billingModalOrder?.items || [];
    const invoiceColumns: Column<Invoice>[] = [{
      key: 'id',
      header: 'Invoice ID',
      sortable: true,
      render: (inv) => <span className="font-mono text-xs font-semibold text-purple-700">
            {inv.id}
          </span>
    }, {
      key: 'orderId',
      header: 'Order',
      render: (inv) => <span className="font-mono text-xs">{inv.orderId}</span>
    }, {
      key: 'total',
      header: 'Amount',
      sortable: true,
      render: (inv) => <span className="font-semibold">â‚±{inv.total.toLocaleString()}</span>
    }, {
      key: 'status',
      header: 'Status',
      render: (inv) => <StatusBadge status={inv.status} />
    }, {
      key: 'issuedDate',
      header: 'Issued',
      sortable: true
    }, {
      key: 'dueDate',
      header: 'Due Date',
      sortable: true
    }, {
      key: 'actions',
      header: 'Actions',
      render: (inv) => <div className="flex items-center gap-2">
            {inv.status === 'paid' ? <button onClick={() => handleInvoiceDownload(inv)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                <DownloadIcon className="h-3 w-3" /> Download
              </button> : <button onClick={() => openBillingModal(inv)} disabled={billingActionId === inv.id} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 disabled:opacity-50 transition-colors">
                <CreditCardIcon className="h-3 w-3" /> Pay Now
              </button>}
          </div>
    }];
    const paymentColumns: Column<Payment>[] = [{
      key: 'id',
      header: 'Payment ID',
      render: (p) => <span className="font-mono text-xs font-semibold text-slate-600">
            {p.id}
          </span>
    }, {
      key: 'invoiceId',
      header: 'Invoice',
      render: (p) => <span className="font-mono text-xs">{p.invoiceId}</span>
    }, {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (p) => <span className="font-semibold">â‚±{p.amount.toLocaleString()}</span>
    }, {
      key: 'method',
      header: 'Method',
      render: (p) => <StatusBadge status={p.method} />
    }, {
      key: 'date',
      header: 'Date',
      sortable: true
    }, {
      key: 'reference',
      header: 'Reference',
      render: (p) => <span className="font-mono text-xs text-slate-500">
            {p.reference}
          </span>
    }, {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />
    }];
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Billing & Payments
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage invoices and payment history
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <KPICard title="Total Outstanding" value={`â‚±${totalOutstanding.toLocaleString()}`} icon={ReceiptIcon} color="amber" index={0} />
          <KPICard title="Total Paid" value={`â‚±${totalPaid.toLocaleString()}`} icon={CreditCardIcon} color="emerald" index={1} />
          <KPICard title="Overdue Invoices" value={`${overdueCount}`} icon={AlertCircleIcon} color="red" index={2} />
        </div>
        <div className="space-y-6">
          {billingError && <p className="text-sm text-red-600">{billingError}</p>}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Invoices
            </h3>
            <DataTable columns={invoiceColumns} data={customerInvoices} searchPlaceholder="Search invoices..." />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Payment History
            </h3>
            <DataTable columns={paymentColumns} data={payments} searchPlaceholder="Search payments..." />
          </div>
        </div>
        <AnimatePresence>
          {billingModalInvoice && <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/40" onClick={() => setBillingModalInvoice(null)} />
              <motion.div initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 16 }} className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Pay Invoice</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{billingModalInvoice.id} • ₱{billingModalInvoice.total.toLocaleString()}</p>
                    </div>
                    <button onClick={() => setBillingModalInvoice(null)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => setBillingPaymentMethod('bank-transfer')} className={`rounded-xl border-2 px-4 py-4 text-left transition-colors ${billingPaymentMethod === 'bank-transfer' ? 'border-sky-500 bg-sky-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <ReceiptIcon className={`h-4 w-4 ${billingPaymentMethod === 'bank-transfer' ? 'text-sky-600' : 'text-slate-500'}`} />
                          <span className="text-sm font-semibold text-slate-900">Bank Transfer</span>
                        </div>
                        <p className="text-xs text-slate-500">Enter a transfer reference before submitting.</p>
                      </button>
                      <button onClick={() => setBillingPaymentMethod('credit-card')} className={`rounded-xl border-2 px-4 py-4 text-left transition-colors ${billingPaymentMethod === 'credit-card' ? 'border-violet-500 bg-violet-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <CreditCardIcon className={`h-4 w-4 ${billingPaymentMethod === 'credit-card' ? 'text-violet-600' : 'text-slate-500'}`} />
                          <span className="text-sm font-semibold text-slate-900">Credit Card</span>
                        </div>
                        <p className="text-xs text-slate-500">Use a card reference or last 4 digits for reconciliation.</p>
                      </button>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Receipt Preview</p>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{billingModalInvoice.customerName}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">Order {billingModalInvoice.orderId} • {billingModalItems.length} item{billingModalItems.length === 1 ? '' : 's'}</p>
                        </div>
                        <StatusBadge status={billingModalInvoice.status} />
                      </div>
                      <div className="space-y-2">
                        {billingModalItems.slice(0, 3).map((item) => <div key={`${item.productId}-${item.productName}`} className="flex items-center justify-between gap-3 text-xs text-slate-600">
                            <span className="truncate">{item.productName} x{item.quantity}</span>
                            <span className="font-medium text-slate-800">{item.price.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}</span>
                          </div>)}
                        {billingModalItems.length > 3 && <p className="text-[11px] text-slate-500">+{billingModalItems.length - 3} more item{billingModalItems.length - 3 === 1 ? '' : 's'}</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                        <div className="rounded-xl bg-white px-3 py-2 border border-slate-200">
                          <p className="text-[10px] uppercase tracking-wide text-slate-400">Issued</p>
                          <p className="font-semibold text-slate-800 mt-1">{billingModalInvoice.issuedDate}</p>
                        </div>
                        <div className="rounded-xl bg-white px-3 py-2 border border-slate-200">
                          <p className="text-[10px] uppercase tracking-wide text-slate-400">Due</p>
                          <p className="font-semibold text-slate-800 mt-1">{billingModalInvoice.dueDate}</p>
                        </div>
                      </div>
                      <div className="space-y-2 border-t border-slate-200 pt-3 text-xs">
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Subtotal</span>
                          <span>{billingModalInvoice.amount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Tax</span>
                          <span>{billingModalInvoice.tax.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                          <span>Total to pay</span>
                          <span>{billingModalInvoice.total.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        {billingModalReferenceLabel}
                      </label>
                      <input value={billingPaymentReference} onChange={(e) => setBillingPaymentReference(e.target.value)} placeholder={billingPaymentMethod === 'bank-transfer' ? 'e.g. TRX-20260322-001' : 'e.g. **** 4821'} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                      <p className="font-semibold">Payment Summary</p>
                      <p className="mt-1">Method: {billingModalMethodLabel}</p>
                      <p className="mt-0.5">Reference: {billingPaymentReference.trim() || 'Required before submission'}</p>
                    </div>
                    {billingError && <p className="text-sm text-red-600">{billingError}</p>}
                    <div className="flex gap-3 pt-2">
                      <button onClick={() => setBillingModalInvoice(null)} className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
                      <button onClick={() => {
                    void handleInvoicePayment();
                  }} disabled={billingActionId === billingModalInvoice.id} className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white text-sm font-medium rounded-lg hover:from-purple-500 hover:to-violet-500 disabled:opacity-50 transition-colors">
                        {billingActionId === billingModalInvoice.id ? 'Processing...' : 'Confirm Payment'}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>}
        </AnimatePresence>
      </div>;
  }
  // â”€â”€â”€ PRODUCTS (with integrated Promotions) â”€â”€â”€
  if (activeNav === 'Products') {
    // Product Detail View
    if (selectedProduct) {
      const available = selectedProduct.stock - selectedProduct.reservedStock;
      const inCart = cart.find((c) => c.productId === selectedProduct.id);
      const promo = getPromoForProduct(selectedProduct.id);
      const discountedPrice = promo ? promo.type === 'percentage' ? selectedProduct.price * (1 - promo.value / 100) : promo.type === 'fixed' ? Math.max(0, selectedProduct.price - promo.value / (promo.minOrder || 1)) : selectedProduct.price : null;
      return <motion.div initial={{
        opacity: 0,
        x: 20
      }} animate={{
        opacity: 1,
        x: 0
      }} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <button onClick={() => setSelectedProduct(null)} className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-purple-600 transition-colors">
              <ArrowLeftIcon className="h-4 w-4" />
              Back to Products
            </button>
            <button onClick={() => setShowCart(true)} className="relative inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
              <ShoppingCartIcon className="h-4 w-4" />
              Cart
              {cartCount > 0 && <span className="ml-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">
                  {cartCount}
                </span>}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10">
            <div className="bg-slate-100 rounded-2xl flex items-center justify-center aspect-square relative overflow-hidden">
              {promo && <div className="absolute top-4 right-4 z-10 px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-bold shadow-lg">
                  {promo.type === 'percentage' ? `${promo.value}% OFF` : `â‚±${promo.value} OFF`}
                </div>}
              <img src={selectedProduct.image} alt={selectedProduct.name} className="h-full w-full object-cover" onError={(e) => {
              ;
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
            }} />
              <PackageIcon className="h-32 w-32 text-slate-300 hidden" />
            </div>

            <div className="flex flex-col">
              <div className="mb-2">
                <span className="inline-block px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
                  {selectedProduct.category}
                </span>
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 leading-tight">
                {selectedProduct.name}
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                SKU: <span className="font-mono">{selectedProduct.sku}</span>
              </p>

              <div className="mb-8">
                {promo && discountedPrice ? <div className="flex items-end gap-3">
                    <p className="text-4xl font-bold text-red-600">
                      â‚±{discountedPrice.toFixed(2)}
                    </p>
                    <p className="text-lg text-slate-400 line-through mb-1">
                      â‚±{selectedProduct.price.toFixed(2)}
                    </p>
                    <span className="text-sm text-slate-500 mb-1 ml-2">
                      per {selectedProduct.unit}
                    </span>
                  </div> : <div className="flex items-end gap-2">
                    <p className="text-4xl font-bold text-slate-900">
                      â‚±{selectedProduct.price.toFixed(2)}
                    </p>
                    <span className="text-sm text-slate-500 mb-1">
                      per {selectedProduct.unit}
                    </span>
                  </div>}
              </div>

              {promo && <div className="mb-6 p-3 rounded-xl bg-gradient-to-r from-purple-50 to-violet-50 border border-purple-200">
                  <div className="flex items-center gap-2 mb-1">
                    <SparklesIcon className="h-4 w-4 text-purple-600" />
                    <span className="text-xs font-bold text-purple-700">
                      {promo.name}
                    </span>
                  </div>
                  <p className="text-xs text-purple-600">{promo.description}</p>
                  {promo.minOrder && <p className="text-[10px] text-purple-500 mt-1">
                      Min. order: {promo.minOrder} units
                    </p>}
                </div>}

              <div className="bg-slate-50 rounded-xl p-5 mb-8 border border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-slate-700">
                    Availability
                  </span>
                  <span className={`text-sm font-bold ${available > 100 ? 'text-purple-600' : available > 0 ? 'text-amber-600' : 'text-red-600'}`}>
                    {available.toLocaleString()} {selectedProduct.unit}s in
                    stock
                  </span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden mb-3">
                  <div className={`h-full rounded-full transition-all duration-500 ${available > 100 ? 'bg-purple-500' : available > 0 ? 'bg-amber-500' : 'bg-red-500'}`} style={{
                  width: `${Math.min(100, available / selectedProduct.stock * 100)}%`
                }} />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Minimum order: {selectedProduct.minOrder}{' '}
                    {selectedProduct.unit}s
                  </span>
                  <span>Ships from: {selectedProduct.rdcLocation}</span>
                </div>
              </div>

              <div className="mt-auto">
                {inCart ? <div className="bg-purple-50 rounded-xl p-5 border border-purple-100">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-medium text-purple-800">
                        Currently in cart
                      </span>
                      <span className="text-lg font-bold text-purple-900">
                        â‚±
                        {(inCart.quantity * inCart.price).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => updateCartQuantity(selectedProduct.id, inCart.quantity - selectedProduct.minOrder)} className="p-3 rounded-lg bg-white border border-purple-200 text-purple-600 hover:bg-purple-100 transition-colors">
                        <MinusIcon className="h-5 w-5" />
                      </button>
                      <input type="number" value={inCart.quantity} min={selectedProduct.minOrder} max={available + inCart.quantity} step={selectedProduct.minOrder} onChange={(e) => {
                    const val = parseInt(e.target.value) || selectedProduct.minOrder;
                    const clamped = Math.max(selectedProduct.minOrder, Math.min(available + inCart.quantity, val));
                    updateCartQuantity(selectedProduct.id, clamped);
                  }} className="flex-1 text-center text-lg font-bold text-slate-900 border border-purple-200 rounded-lg py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      <button onClick={() => addToCart({
                    productId: selectedProduct.id,
                    productName: selectedProduct.name,
                    quantity: selectedProduct.minOrder,
                    price: discountedPrice ?? selectedProduct.price,
                    unit: selectedProduct.unit
                  })} className="p-3 rounded-lg bg-white border border-purple-200 text-purple-600 hover:bg-purple-100 transition-colors">
                        <PlusIcon className="h-5 w-5" />
                      </button>
                      <button onClick={() => removeFromCart(selectedProduct.id)} className="ml-2 p-3 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600 transition-colors">
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div> : <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                    <ProductAddToCart product={selectedProduct} available={available} addToCart={addToCart} unitPrice={discountedPrice ?? selectedProduct.price} />
                  </div>}
              </div>
            </div>
          </div>
        </motion.div>;
    }
    // Products Grid View
    return <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Product Catalogue
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Browse and order from our FMCG product range
            </p>
          </div>
          <button onClick={() => setShowCart(true)} className="relative inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white text-sm font-medium rounded-lg hover:from-purple-500 hover:to-violet-500 transition-colors">
            <ShoppingCartIcon className="h-4 w-4" />
            View Cart
            {cartCount > 0 && <span className="ml-1 bg-white text-purple-700 text-xs font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">
                {cartCount}
              </span>}
          </button>
        </div>

        {/* Active Promotions Banner */}
        {(activePromotions.length > 0 || scheduledPromotions.length > 0) && <motion.div initial={{
        opacity: 0,
        y: -8
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4
      }} className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <SparklesIcon className="h-4 w-4 text-purple-600" />
                <h3 className="text-sm font-bold text-purple-800">
                  Active Promotions & Offers
                </h3>
              </div>
              <button onClick={() => setShowAllPromotions(!showAllPromotions)} className="px-3 py-1.5 text-xs font-semibold rounded-lg border-2 border-purple-500 text-purple-700 bg-white hover:bg-purple-50 transition-colors">
                {showAllPromotions ? 'Show Less' : 'View All'}
              </button>
            </div>
            <div className={showAllPromotions ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3' : 'flex gap-3 overflow-x-auto pb-2'}>
              {(showAllPromotions ? [...activePromotions, ...scheduledPromotions] : activePromotions).map((promo, i) => <motion.div key={promo.id} initial={{
            opacity: 0,
            scale: 0.95
          }} animate={{
            opacity: 1,
            scale: 1
          }} transition={{
            duration: 0.3,
            delay: i * 0.06
          }} className={`${showAllPromotions ? '' : 'flex-shrink-0 w-72'} bg-white border-2 border-purple-400 rounded-xl p-4 shadow-sm`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {promo.type === 'percentage' ? <div className="h-7 w-7 rounded-lg bg-purple-100 flex items-center justify-center">
                          <PercentIcon className="h-3.5 w-3.5 text-purple-600" />
                        </div> : promo.type === 'bundle' ? <div className="h-7 w-7 rounded-lg bg-purple-100 flex items-center justify-center">
                          <GiftIcon className="h-3.5 w-3.5 text-purple-600" />
                        </div> : <div className="h-7 w-7 rounded-lg bg-purple-100 flex items-center justify-center">
                          <TagIcon className="h-3.5 w-3.5 text-purple-600" />
                        </div>}
                      <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">
                        {promo.type}
                      </span>
                    </div>
                    <StatusBadge status={promo.status} />
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mb-1">
                    {promo.name}
                  </h4>
                  <p className="text-xs text-slate-500 mb-3 line-clamp-2">
                    {promo.description}
                  </p>
                  <div className="flex items-end justify-between">
                    <span className="text-2xl font-extrabold text-purple-700">
                      {promo.type === 'percentage' ? `${promo.value}% OFF` : promo.type === 'fixed' ? `â‚±${promo.value} OFF` : 'Bundle'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {promo.status === 'active' ? `Until ${promo.endDate}` : `Starts ${promo.startDate}`}
                    </span>
                  </div>
                </motion.div>)}
              {!showAllPromotions && scheduledPromotions.map((promo, i) => <motion.div key={promo.id} initial={{
            opacity: 0,
            scale: 0.95
          }} animate={{
            opacity: 1,
            scale: 1
          }} transition={{
            duration: 0.3,
            delay: (activePromotions.length + i) * 0.06
          }} className="flex-shrink-0 w-72 bg-white border-2 border-slate-300 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center">
                          <CalendarClockIcon className="h-3.5 w-3.5 text-slate-500" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Coming Soon
                        </span>
                      </div>
                      <StatusBadge status={promo.status} />
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mb-1">
                      {promo.name}
                    </h4>
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2">
                      {promo.description}
                    </p>
                    <div className="flex items-end justify-between">
                      <span className="text-2xl font-extrabold text-slate-700">
                        {promo.type === 'percentage' ? `${promo.value}% OFF` : `â‚±${promo.value} OFF`}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Starts {promo.startDate}
                      </span>
                    </div>
                  </motion.div>)}
            </div>
          </motion.div>}

        {/* Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 mb-6 sm:mb-8">
          <button onClick={() => setCategoryFilter('All')} className={`relative overflow-hidden rounded-xl p-4 text-left transition-all ${categoryFilter === 'All' ? 'ring-2 ring-purple-500 ring-offset-2 shadow-md' : 'hover:shadow-md border border-slate-200 bg-white'}`}>
            <div className="relative z-10">
              <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center mb-2">
                <PackageIcon className="h-4 w-4 text-slate-600" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">All</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {products.length} items
              </p>
            </div>
          </button>

          {categories.map((cat) => {
          const count = products.filter((p) => p.category === cat.name).length;
          const isSelected = categoryFilter === cat.name;
          return <button key={cat.name} onClick={() => setCategoryFilter(cat.name)} className={`relative overflow-hidden rounded-xl p-4 text-left transition-all ${isSelected ? 'ring-2 ring-purple-500 ring-offset-2 shadow-md' : 'hover:shadow-md border border-slate-200 bg-white'}`}>
                <div className={`absolute inset-0 opacity-10 bg-gradient-to-br ${cat.color}`} />
                <div className="relative z-10">
                  <div className="h-9 w-9 rounded-lg bg-white shadow-sm flex items-center justify-center mb-2">
                    <PackageIcon className="h-4 w-4 text-slate-700" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {cat.name}
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {count} items
                  </p>
                </div>
              </button>;
        })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input type="text" placeholder="Search products by name or SKU..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-colors" />
          </div>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {filteredProducts.map((product, i) => {
          const available = product.stock - product.reservedStock;
          const inCart = cart.find((c) => c.productId === product.id);
          const promo = getPromoForProduct(product.id);
          const discountedPrice = promo ? promo.type === 'percentage' ? product.price * (1 - promo.value / 100) : promo.type === 'fixed' ? Math.max(0, product.price - promo.value / (promo.minOrder || 1)) : product.price : null;
          const stockPercent = product.stock > 0 ? Math.round(available / product.stock * 100) : 0;
          return <motion.div key={product.id} initial={{
            opacity: 0,
            y: 16
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            duration: 0.3,
            delay: i * 0.04
          }} onClick={() => setSelectedProduct(product)} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden relative cursor-pointer hover:shadow-md hover:border-purple-200 transition-all group">
                {promo && <div className="absolute top-2 right-2 z-10 px-2 py-1 rounded-md bg-red-500 text-white text-[10px] font-bold shadow-sm">
                    {promo.type === 'percentage' ? `${promo.value}% OFF` : `â‚±${promo.value} OFF`}
                  </div>}
                <div className="h-36 bg-slate-100 flex items-center justify-center overflow-hidden group-hover:bg-slate-50 transition-colors">
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => {
                ;
                (e.target as HTMLImageElement).style.display = 'none';
              }} />
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-semibold text-purple-600 uppercase tracking-wider">
                    {product.category}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1 line-clamp-2 leading-snug group-hover:text-purple-700 transition-colors">
                    {product.name}
                  </h3>
                  <div className="flex items-center justify-between mt-3">
                    <div>
                      {promo && discountedPrice ? <div className="flex items-center gap-2">
                          <p className="text-lg font-bold text-red-600">
                            â‚±{discountedPrice.toFixed(2)}
                          </p>
                          <p className="text-xs text-slate-400 line-through">
                            â‚±{product.price.toFixed(2)}
                          </p>
                        </div> : <p className="text-lg font-bold text-slate-900">
                          â‚±{product.price.toFixed(2)}
                        </p>}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      per {product.unit}
                    </span>
                  </div>

                  {/* Stock Info */}
                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-semibold ${available > 100 ? 'text-purple-600' : available > 0 ? 'text-amber-600' : 'text-red-600'}`}>
                        Available: {available.toLocaleString()} {product.unit}s
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${stockPercent > 50 ? 'bg-purple-500' : stockPercent > 20 ? 'bg-amber-500' : 'bg-red-500'}`} style={{
                    width: `${stockPercent}%`
                  }} />
                    </div>
                  </div>

                  {inCart ? <div className="mt-3 space-y-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateCartQuantity(product.id, inCart.quantity - product.minOrder)} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors">
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>
                        <input type="number" value={inCart.quantity} min={product.minOrder} max={available + inCart.quantity} step={product.minOrder} onChange={(e) => {
                    const val = parseInt(e.target.value) || product.minOrder;
                    const clamped = Math.max(product.minOrder, Math.min(available + inCart.quantity, val));
                    updateCartQuantity(product.id, clamped);
                  }} className="w-16 text-center text-sm font-semibold text-slate-900 border border-slate-200 rounded-lg py-1 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                        <button onClick={() => addToCart({
                    productId: product.id,
                    productName: product.name,
                    quantity: product.minOrder,
                    price: discountedPrice ?? product.price,
                    unit: product.unit
                  })} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors">
                          <PlusIcon className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => removeFromCart(product.id)} className="ml-auto p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors">
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div> : <ProductAddToCart product={product} available={available} addToCart={addToCart} unitPrice={discountedPrice ?? product.price} />}
                </div>
              </motion.div>;
        })}
        </div>

        {/* Cart Slide-over */}
        <AnimatePresence>
          {showCart && <>
              <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} exit={{
            opacity: 0
          }} className="fixed inset-0 bg-black/40 z-50" onClick={() => setShowCart(false)} />
              <motion.div initial={{
            x: '100%'
          }} animate={{
            x: 0
          }} exit={{
            x: '100%'
          }} transition={{
            type: 'spring',
            damping: 30,
            stiffness: 300
          }} className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                  <h3 className="text-lg font-bold text-slate-900">
                    Shopping Cart ({cart.length} items)
                  </h3>
                  <button onClick={() => setShowCart(false)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <XIcon className="h-5 w-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  {cart.length === 0 ? <div className="text-center py-12">
                      <ShoppingCartIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">
                        Your cart is empty
                      </p>
                    </div> : <div className="space-y-4">
                      {cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  const avail = prod ? prod.stock - prod.reservedStock : 0;
                  return <div key={item.productId} className="flex items-center gap-4 p-3 rounded-lg border border-slate-100">
                            <div className="h-14 w-14 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {prod?.image ? <img src={prod.image} alt={item.productName} className="h-full w-full object-cover" /> : <PackageIcon className="h-6 w-6 text-slate-400" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {item.productName}
                              </p>
                              <p className="text-xs text-slate-500">
                                â‚±{item.price.toFixed(2)} Ã— {item.quantity}
                              </p>
                              {prod && <p className="text-[10px] text-slate-400">
                                  {avail.toLocaleString()} available
                                </p>}
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-semibold text-slate-900">
                                â‚±{(item.price * item.quantity).toFixed(2)}
                              </p>
                              <button onClick={() => removeFromCart(item.productId)} className="text-xs text-red-500 hover:text-red-700 font-medium">
                                Remove
                              </button>
                            </div>
                          </div>;
                })}
                    </div>}
                </div>
                {cart.length > 0 && <div className="border-t border-slate-200 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-600">
                        Total
                      </span>
                      <span className="text-xl font-bold text-slate-900">
                        â‚±{cartTotal.toFixed(2)}
                      </span>
                    </div>
                    <button onClick={() => {
                setShowCart(false);
                setShowCheckout(true);
              }} className="w-full py-3 bg-gradient-to-r from-purple-600 to-violet-600 text-white text-sm font-semibold rounded-lg hover:from-purple-500 hover:to-violet-500 transition-colors">
                      Proceed to Checkout
                    </button>
                    <button onClick={clearCart} className="w-full py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                      Clear Cart
                    </button>
                  </div>}
              </motion.div>
            </>}
        </AnimatePresence>

        {showCheckout && <CheckoutModal cart={cart} cartTotal={cartTotal} products={products} onConfirm={confirmOrder} onClose={() => setShowCheckout(false)} />}
      </div>;
  }
  // â”€â”€â”€ MY ORDERS â”€â”€â”€
  if (activeNav === 'My Orders') {
    const currentOrdersList = customerOrders.filter((o) => ['pending', 'confirmed', 'processing', 'ready', 'assigned', 'shipped', 'in-transit'].includes(o.status));
    const completedOrdersList = customerOrders.filter((o) => o.status === 'delivered');
    const cancelledOrdersList = customerOrders.filter((o) => o.status === 'cancelled');
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">My Orders</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track current orders and view completed purchases
          </p>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 mb-6">
          <button onClick={() => setOrderTab('current')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${orderTab === 'current' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}>
            Current Orders ({currentOrdersList.length})
          </button>
          <button onClick={() => setOrderTab('completed')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${orderTab === 'completed' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}>
            Completed ({completedOrdersList.length})
          </button>
        </div>

        <div className="space-y-4">
          {orderTab === 'current' && (currentOrdersList.length === 0 ? <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
                <PackageIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">
                  You have no active orders
                </p>
              </div> : currentOrdersList.map((order, i) => <motion.div key={order.id} initial={{
          opacity: 0,
          y: 12
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.3,
          delay: i * 0.05
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-3 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 sm:gap-3 mb-1 flex-wrap">
                        <span className="font-mono text-xs sm:text-sm font-bold text-purple-700">
                          {order.id}
                        </span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 mb-2">
                        Ordered on {order.date} â€¢ Expected: {order.deliveryDate}
                      </p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2">
                        {order.items.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  return <div key={item.productId} className="flex items-center gap-2 bg-slate-50 rounded-lg px-2 py-1">
                              {prod?.image && <img src={prod.image} alt={item.productName} className="h-6 w-6 rounded object-cover" />}
                              <span className="text-xs text-slate-600">
                                {item.productName} Ã—{item.quantity}
                              </span>
                            </div>;
                })}
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        {order.items.length} item(s) â€¢ Total:{' '}
                        <span className="font-bold text-slate-900">
                          â‚±{order.total.toLocaleString()}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {(order.status === 'pending' || order.status === 'confirmed') && <button onClick={() => cancelOrder(order.id)} className="px-4 py-2 text-sm font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors flex items-center gap-1.5">
                          <XIcon className="h-4 w-4" />
                          Cancel Order
                        </button>}
                    </div>
                  </div>
                </motion.div>))}

          {orderTab === 'completed' && (completedOrdersList.length === 0 ? <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
                <CheckCircle2Icon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">
                  You have no completed orders yet
                </p>
              </div> : completedOrdersList.map((order, i) => <motion.div key={order.id} initial={{
          opacity: 0,
          y: 12
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.3,
          delay: i * 0.05
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-mono text-sm font-bold text-slate-700">
                          {order.id}
                        </span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-slate-500 mb-2">
                        Delivered on {order.deliveryDate}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {order.items.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  return <div key={item.productId} className="flex items-center gap-2 bg-slate-50 rounded-lg px-2 py-1">
                              {prod?.image && <img src={prod.image} alt={item.productName} className="h-6 w-6 rounded object-cover" />}
                              <span className="text-xs text-slate-600">
                                {item.productName} Ã—{item.quantity}
                              </span>
                            </div>;
                })}
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        {order.items.length} item(s) â€¢ Total:{' '}
                        <span className="font-bold text-slate-900">
                          â‚±{order.total.toLocaleString()}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button onClick={() => setReturnFormState(returnFormState?.orderId === order.id ? null : {
                orderId: order.id,
                reason: 'Defective',
                details: '',
                submitted: false
              })} className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors flex items-center gap-1.5">
                        <RotateCcwIcon className="h-4 w-4" /> Return
                      </button>
                      <button onClick={() => setReviewFormState(reviewFormState?.orderId === order.id ? null : {
                orderId: order.id,
                rating: 0,
                text: '',
                submitted: false
              })} className="px-4 py-2 text-sm font-medium rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors flex items-center gap-1.5">
                        <StarIcon className="h-4 w-4" /> Review
                      </button>
                    </div>
                  </div>

                  {/* Inline Return Form */}
                  <AnimatePresence>
                    {returnFormState?.orderId === order.id && <motion.div initial={{
              height: 0,
              opacity: 0
            }} animate={{
              height: 'auto',
              opacity: 1
            }} exit={{
              height: 0,
              opacity: 0
            }} className="bg-slate-50 border-b border-slate-100 overflow-hidden">
                        <div className="p-5">
                          {returnFormState.submitted ? <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50 p-4 rounded-lg">
                              <CheckCircle2Icon className="h-5 w-5" />
                              <p className="text-sm font-medium">
                                Return request submitted successfully.
                              </p>
                            </div> : <div>
                              <h4 className="text-sm font-bold text-slate-900 mb-3">
                                Request Return
                              </h4>
                              <div className="space-y-3 max-w-md">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Reason for Return
                                  </label>
                                  <select value={returnFormState.reason} onChange={(e) => setReturnFormState({
                        ...returnFormState,
                        reason: e.target.value
                      })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                                    <option value="Defective">
                                      Defective / Damaged Item
                                    </option>
                                    <option value="Wrong Item">
                                      Received Wrong Item
                                    </option>
                                    <option value="Expired">
                                      Item Expired
                                    </option>
                                    <option value="Other">Other</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Additional Details
                                  </label>
                                  <textarea rows={3} value={returnFormState.details} onChange={(e) => setReturnFormState({
                        ...returnFormState,
                        details: e.target.value
                      })} placeholder="Please provide more information..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                                </div>
                                <div className="flex gap-2 pt-2">
                                  <button onClick={async () => {
                        const ok = await submitOrderComplaint({
                          orderId: order.id,
                          subject: `Return Request for ${order.id}`,
                          description: `Reason: ${returnFormState.reason}\n\nDetails: ${returnFormState.details || 'N/A'}`,
                          priority: 'medium'
                        });
                        if (ok) {
                          setReturnFormState({
                            ...returnFormState,
                            submitted: true
                          });
                        }
                      }} className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors">
                                    Submit Request
                                  </button>
                                  <button onClick={() => setReturnFormState(null)} className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors">
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </div>}
                        </div>
                      </motion.div>}
                  </AnimatePresence>

                  {/* Inline Review Form */}
                  <AnimatePresence>
                    {reviewFormState?.orderId === order.id && <motion.div initial={{
              height: 0,
              opacity: 0
            }} animate={{
              height: 'auto',
              opacity: 1
            }} exit={{
              height: 0,
              opacity: 0
            }} className="bg-purple-50/50 border-b border-slate-100 overflow-hidden">
                        <div className="p-5">
                          {reviewFormState.submitted ? <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50 p-4 rounded-lg">
                              <CheckCircle2Icon className="h-5 w-5" />
                              <p className="text-sm font-medium">
                                Thank you for your review!
                              </p>
                            </div> : <div>
                              <h4 className="text-sm font-bold text-slate-900 mb-3">
                                Write a Review
                              </h4>
                              <div className="space-y-4 max-w-md">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-2">
                                    Rating
                                  </label>
                                  <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => <button key={star} onClick={() => setReviewFormState({
                          ...reviewFormState,
                          rating: star
                        })} className="p-1 focus:outline-none">
                                        <StarIcon className={`h-6 w-6 ${star <= reviewFormState.rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`} />
                                      </button>)}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Review Details
                                  </label>
                                  <textarea rows={3} value={reviewFormState.text} onChange={(e) => setReviewFormState({
                        ...reviewFormState,
                        text: e.target.value
                      })} placeholder="How was your experience?" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                                </div>
                                <div className="flex gap-2 pt-2">
                                  <button onClick={async () => {
                        const ok = await submitOrderComplaint({
                          orderId: order.id,
                          subject: `Product Review for ${order.id}`,
                          description: `Rating: ${reviewFormState.rating}/5\n\nReview: ${reviewFormState.text || 'No written review provided.'}`,
                          priority: 'low'
                        });
                        if (ok) {
                          setReviewFormState({
                            ...reviewFormState,
                            submitted: true
                          });
                        }
                      }} disabled={reviewFormState.rating === 0} className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                                    Submit Review
                                  </button>
                                  <button onClick={() => setReviewFormState(null)} className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors">
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </div>}
                        </div>
                      </motion.div>}
                  </AnimatePresence>
                </motion.div>))}
        </div>
      </div>;
  }
  // â”€â”€â”€ TRACK DELIVERY â”€â”€â”€
  if (activeNav === 'Track Delivery') {
    const trackingOrder = customerOrders.find((o) => o.status === 'in-transit' || o.status === 'shipped' || o.status === 'processing');
    const steps = ['pending', 'confirmed', 'processing', 'shipped', 'in-transit', 'delivered'];
    const trackingSchedule = trackingOrder ? liveDeliverySchedules.find((delivery) => delivery.orderId === trackingOrder.id) : undefined;
    const trackingDriver = trackingSchedule ? liveDrivers.find((driver) => driver.id === trackingSchedule.driverId) : liveDrivers.find((driver) => driver.id === trackingOrder?.driverId);
    const warehousePos = trackingSchedule?.warehouseLat != null && trackingSchedule?.warehouseLng != null ? [trackingSchedule.warehouseLat, trackingSchedule.warehouseLng] as [number, number] : null;
    const destinationPos = trackingSchedule?.destinationLat != null && trackingSchedule?.destinationLng != null ? [trackingSchedule.destinationLat, trackingSchedule.destinationLng] as [number, number] : null;
    const driverPos = trackingDriver?.currentLat != null && trackingDriver?.currentLng != null ? [trackingDriver.currentLat, trackingDriver.currentLng] as [number, number] : null;
    const timeline = trackingOrder ? [
      {
        label: 'Order placed',
        timestamp: trackingOrder.date
      },
      ...(steps.indexOf(trackingOrder.status) >= 1 ? [{
        label: 'Order confirmed',
        timestamp: trackingOrder.date
      }] : []),
      ...(steps.indexOf(trackingOrder.status) >= 2 ? [{
        label: `Processing at ${trackingOrder.rdcSource}`,
        timestamp: trackingOrder.date
      }] : []),
      ...(trackingSchedule ? [{
        label: `Delivery scheduled${trackingSchedule.route ? ` via ${trackingSchedule.route}` : ''}`,
        timestamp: trackingSchedule.scheduledDate
      }] : []),
      ...(steps.indexOf(trackingOrder.status) >= 3 ? [{
        label: 'Out for delivery',
        timestamp: trackingSchedule?.scheduledDate || trackingOrder.deliveryDate
      }] : []),
      ...(trackingOrder.status === 'delivered' ? [{
        label: 'Delivered',
        timestamp: trackingOrder.deliveryDate
      }] : [])
    ] : [];
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Track Delivery</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time delivery tracking for your orders
          </p>
        </div>
        {trackingOrder ? <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
                <div>
                  <p className="text-sm font-mono font-semibold text-purple-700">
                    {trackingOrder.id}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Expected delivery:{' '}
                    <span className="font-bold text-slate-900">
                      {trackingOrder.deliveryDate}
                    </span>
                  </p>
                </div>
                <StatusBadge status={trackingOrder.status} size="md" />
              </div>

              <div className="relative mb-12 overflow-x-auto pb-2 -mx-2 px-2">
                <div className="flex items-center justify-between min-w-[480px]">
                  {steps.map((step, i) => {
                const currentIdx = steps.indexOf(trackingOrder.status);
                const isCompleted = i <= currentIdx;
                const isCurrent = i === currentIdx;
                return <div key={step} className="flex flex-col items-center relative z-10">
                        <div className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center ${isCompleted ? 'bg-purple-500' : 'bg-slate-200'} ${isCurrent ? 'ring-4 ring-purple-100' : ''}`}>
                          {isCompleted ? <CheckCircleIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" /> : <CircleIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400" />}
                        </div>
                        <p className={`text-[9px] sm:text-[10px] font-medium mt-2 capitalize absolute top-9 sm:top-10 w-16 sm:w-20 text-center ${isCompleted ? 'text-purple-700' : 'text-slate-400'}`}>
                          {step.replace('-', ' ')}
                        </p>
                      </div>;
              })}
                </div>
                <div className="absolute top-3.5 sm:top-4 left-2 right-2 h-0.5 bg-slate-200 -z-0 min-w-[480px]">
                  <div className="h-full bg-purple-500 transition-all duration-500" style={{
                width: `${steps.indexOf(trackingOrder.status) / (steps.length - 1) * 100}%`
              }} />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h4 className="text-sm font-bold text-slate-900 mb-4">
                  Tracking History
                </h4>
                <div className="space-y-4">
                  {timeline.map((event, index) => <div key={`${event.label}-${index}`} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`h-3 w-3 rounded-full bg-purple-500 ${index === 0 ? 'ring-4 ring-purple-50' : ''}`} />
                        {index < timeline.length - 1 && <div className="w-px h-full bg-slate-200 my-1" />}
                      </div>
                      <div className={index < timeline.length - 1 ? 'pb-4' : ''}>
                        <p className="text-sm font-medium text-slate-900">
                          {event.label}
                        </p>
                        <p className="text-xs text-slate-500">
                          {event.timestamp}
                        </p>
                      </div>
                    </div>)}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* GPS Map */}
              <LeafletTrackingMap warehouseName={trackingOrder.rdcSource} warehousePos={warehousePos} destinationLabel={trackingSchedule?.destination || trackingOrder.customerName} destinationPos={destinationPos} driverName={trackingDriver?.name || trackingSchedule?.driverName} driverPos={driverPos} driverEta={trackingSchedule?.estimatedArrival ? `ETA ${trackingSchedule.estimatedArrival}` : undefined} />

              {/* Driver Info Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <TruckIcon className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {trackingDriver?.name || trackingSchedule?.driverName || 'Driver not assigned'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Driver â€¢ Plate: {trackingDriver?.vehicleId || trackingSchedule?.vehicleId || 'TBD'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  {trackingDriver ? `Current location: ${trackingDriver.currentLocation}` : 'Driver will be assigned soon'}
                </div>
              </div>

              <div className="p-5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="flex items-center gap-3 mb-3">
                  <CalendarClockIcon className="h-5 w-5 text-amber-600" />
                  <p className="text-sm font-bold text-amber-800">
                    Need to reschedule?
                  </p>
                </div>
                <p className="text-xs text-amber-700 mb-4 leading-relaxed">
                  Request a new delivery time if the current schedule doesn't
                  work for you.
                </p>
                {trackingMessage && <p className="text-xs text-emerald-700 mb-3">{trackingMessage}</p>}
                <button onClick={async () => {
                if (!trackingOrder) return;
                const result = await createCustomerComplaint({
                  orderId: trackingOrder.id,
                  subject: `Delivery Reschedule Request for ${trackingOrder.id}`,
                  description: `Customer requested a new delivery schedule for order ${trackingOrder.id}. Current ETA: ${trackingOrder.deliveryDate}. Please contact the customer to arrange a new slot.`,
                  priority: 'medium'
                });
                if (result.ok) {
                  setTrackingMessage('Reschedule request submitted. Support will contact you shortly.');
                }
              }} className="w-full py-2 text-xs font-bold rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors">
                  Request Reschedule
                </button>
              </div>
            </div>
          </div> : <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <TruckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">
              No active deliveries to track
            </p>
          </div>}
      </div>;
  }
  // â”€â”€â”€ DASHBOARD â”€â”€â”€
  return <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Welcome back, {firstName}!
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Here's an overview of your account
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Total Orders" value={`${primaryCustomer.totalOrders}`} change="+12%" trend="up" icon={ShoppingBagIcon} color="violet" index={0} />
        <KPICard title="Total Spent" value={`â‚±${primaryCustomer.totalSpent.toLocaleString()}`} change="+8.5%" trend="up" icon={PackageIcon} color="blue" index={1} />
        <KPICard title="Active Orders" value={`${activeOrders.length}`} icon={ClockIcon} color="amber" index={2} />
        <KPICard title="Delivered" value={`${deliveredOrders.length}`} change="+2" trend="up" icon={TruckIcon} color="emerald" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{
        opacity: 0,
        y: 16
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4,
        delay: 0.3
      }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Recent Orders
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {customerOrders.slice(0, 4).map((order) => <div key={order.id} className="px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-mono font-semibold text-purple-700">
                    {order.id}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {order.date} â€¢ {order.items.length} items
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-900">
                    â‚±{order.total.toLocaleString()}
                  </p>
                  <StatusBadge status={order.status} />
                </div>
              </div>)}
          </div>
        </motion.div>

        <motion.div initial={{
        opacity: 0,
        y: 16
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4,
        delay: 0.4
      }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => onNavChange?.('Products')} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors">
              <PackageIcon className="h-6 w-6 text-purple-600" />
              <span className="text-xs font-medium text-slate-700">
                Browse Products
              </span>
            </button>
            <button onClick={() => {
            onNavChange?.('Products');
            setTimeout(() => setShowCart(true), 100);
          }} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors">
              <ShoppingCartIcon className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-medium text-slate-700">
                View Cart
              </span>
            </button>
            <button onClick={() => onNavChange?.('Track Delivery')} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors">
              <TruckIcon className="h-6 w-6 text-amber-600" />
              <span className="text-xs font-medium text-slate-700">
                Track Delivery
              </span>
            </button>
            <button onClick={() => onNavChange?.('Billing')} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors">
              <ReceiptIcon className="h-6 w-6 text-fuchsia-600" />
              <span className="text-xs font-medium text-slate-700">
                Billing
              </span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>;
}
