import React, { useEffect, useState, Component } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KPICard } from '../components/shared/KPICard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable, type Column } from '../components/shared/DataTable';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer } from
'recharts';
import {
  type Product,
  type Order,
  type OrderStatus,
  type InventoryTransaction,
  type LowStockRequest,
  type WarehouseActivityLog,
  type StockTransferRequest,
  type Driver,
  type DeliverySchedule,
  type DeliveryProof,
  type Notification,
  type RDCLocation } from
'../types/domain';
import {
  WarehouseIcon,
  PackageIcon,
  ArrowLeftRightIcon,
  AlertTriangleIcon,
  RotateCcwIcon,
  ClipboardCheckIcon,
  CheckIcon,
  XIcon,
  TruckIcon,
  ScanLineIcon,
  FileSearchIcon,
  CalendarIcon,
  PackageCheckIcon,
  ActivityIcon,
  SearchIcon,
  PlusIcon,
  DownloadIcon,
  BoxIcon,
  ArrowUpRightIcon,
  ArrowDownLeftIcon,
  ShieldAlertIcon,
  CheckCircle2Icon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  EditIcon,
  Building2Icon,
  RouteIcon } from
'lucide-react';
// New Tracking Components
import { OrderTrackingCard } from '../components/warehouse/OrderTrackingCard';
import { TrackingPanel } from '../components/warehouse/TrackingPanel';
import { MapView } from '../components/warehouse/MapView';

function minutesUntilEta(etaValue: string): number {
  const parsed = Date.parse(etaValue.replace(' ', 'T'));
  if (Number.isNaN(parsed)) {
    return 45;
  }
  const mins = Math.round((parsed - Date.now()) / 60000);
  return Math.max(0, mins);
}
interface WarehouseDashboardProps {
  activeNav: string;
  products: Product[];
  orders: Order[];
  updateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  liveDrivers: Driver[];
  assignDriverToOrder: (orderId: string, driverId: string) => boolean;
  liveDeliverySchedules: DeliverySchedule[];
  inventoryTransactions: InventoryTransaction[];
  lowStockRequests: LowStockRequest[];
  warehouseActivityLogs: WarehouseActivityLog[];
  stockTransferRequests: StockTransferRequest[];
  rdcLocations: RDCLocation[];
  scheduleDelivery: (
    orderId: string,
    driverId: string,
    scheduledDate: string,
    timeSlot: string,
    priority: string
  ) => boolean;
  updateDeliveryStatus: (deliveryId: string, status: DeliverySchedule['status']) => void;
  reportDelay: (deliveryId: string, reason: string, newEta: string) => void;
  reassignDeliveryDriver: (deliveryId: string, newDriverId: string) => void;
  liveDeliveryProofs: DeliveryProof[];
  collectPodSignature: (podId: string) => void;
  uploadPodPhoto: (podId: string) => void;
  completePod: (podId: string) => void;
  optimizeRoutes: (routeIds?: string[]) => Promise<unknown[]>;
  applyRouteOptimization: (routeIds: string[]) => Promise<boolean>;
  updateProfile: (payload: { displayName?: string; email?: string; phone?: string; password?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  displayName: string;
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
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
}
export function WarehouseDashboard({
  activeNav,
  products,
  orders,
  updateOrderStatus,
  liveDrivers,
  assignDriverToOrder,
  liveDeliverySchedules,
  inventoryTransactions,
  lowStockRequests,
  warehouseActivityLogs,
  stockTransferRequests,
  rdcLocations,
  scheduleDelivery,
  updateDeliveryStatus: _updateDeliveryStatus,
  reportDelay: _reportDelay,
  reassignDeliveryDriver: _reassignDeliveryDriver,
  liveDeliveryProofs: _liveDeliveryProofs,
  collectPodSignature: _collectPodSignature,
  uploadPodPhoto: _uploadPodPhoto,
  completePod: _completePod,
  optimizeRoutes: _optimizeRoutes,
  applyRouteOptimization: _applyRouteOptimization,
  updateProfile,
  displayName,
  notifications: _notifications,
  unreadCount: _unreadCount,
  markAsRead: _markAsRead,
  markAllAsRead: _markAllAsRead,
  createStockTransfer,
  updateStockTransferStatus,
  createLowStockRequest,
  adjustInventory,
  updateRdcLocation
}: WarehouseDashboardProps) {
  const [inventoryFilter, setInventoryFilter] = useState('weekly');
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [restockModalOpen, setRestockModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [selectedHistoryOrder, setSelectedHistoryOrder] = useState<
    string | null>(
    null);
  // Delivery Scheduling State
  const [schedulingOrderId, setSchedulingOrderId] = useState<string | null>(
    null
  );
  const [scheduleForm, setScheduleForm] = useState({
    driverId: '',
    date: new Date().toISOString().split('T')[0],
    timeSlot: 'morning',
    priority: 'normal'
  });
  const [optimizationSuccess, setOptimizationSuccess] = useState(false);
  const [optimizedOrderIds, setOptimizedOrderIds] = useState<Set<string>>(
    new Set()
  );
  const [optimizingOrderId, setOptimizingOrderId] = useState<string | null>(
    null
  );
  const [expandedRouteOrderId, setExpandedRouteOrderId] = useState<
    string | null>(
    null);
  // RDC Profile State
  const [rdcList, setRdcList] = useState<RDCLocation[]>(rdcLocations);
  const [editingRdc, setEditingRdc] = useState<RDCLocation | null>(null);
  // Inventory Adjust Form
  const [adjustForm, setAdjustForm] = useState({
    productId: products[0]?.id || '',
    type: 'add' as 'add' | 'remove' | 'set',
    quantity: 1,
    notes: ''
  });
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustError, setAdjustError] = useState('');
  // Restock Request Form
  const [restockProductId, setRestockProductId] = useState('');
  const [restockQty, setRestockQty] = useState(500);
  const [restockNotes, setRestockNotes] = useState('');
  const [restockSubmitting, setRestockSubmitting] = useState(false);
  const [restockError, setRestockError] = useState('');
  // Transfer Form
  const [transferForm, setTransferForm] = useState({
    fromRdc: '',
    productId: products[0]?.id || '',
    quantity: 1,
    notes: ''
  });
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferError, setTransferError] = useState('');
  const trackedOrder = trackingOrderId ? orders.find((o) => o.id === trackingOrderId) : null;
  const trackedSchedule = trackedOrder ? liveDeliverySchedules.find((d) => d.orderId === trackedOrder.id) : null;
  const trackingDelivered = trackedOrder?.status === 'delivered' || trackedSchedule?.status === 'completed';
  const trackingEtaMins = trackingDelivered ? 0 : minutesUntilEta(trackedSchedule?.estimatedArrival || trackedOrder?.deliveryDate || '');
  const trackingDistance = trackingDelivered ? 0 : Number(Math.max(0, trackingEtaMins / 3.5).toFixed(1));
  const trackingRemainingSteps = Math.max(0, Math.min(10, Math.round(trackingDistance / 1.2)));
  const trackingDriverIndex = trackingDelivered ? 10 : 10 - trackingRemainingSteps;
  // Derived metrics
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);
  const lowStockProducts = products.filter(
    (p) => p.stock - p.reservedStock < 700
  );
  const incomingOrders = orders.filter((o) =>
  ['pending', 'confirmed', 'processing', 'ready', 'assigned'].includes(
    o.status
  )
  );
  const stockMovementData = [
  {
    date: 'Week 1',
    inbound: Math.round(totalStock * 0.12),
    outbound: Math.round(totalStock * 0.09),
    transfers: Math.round(stockTransferRequests.length * 15)
  },
  {
    date: 'Week 2',
    inbound: Math.round(totalStock * 0.11),
    outbound: Math.round(totalStock * 0.1),
    transfers: Math.round(stockTransferRequests.length * 18)
  },
  {
    date: 'Week 3',
    inbound: Math.round(totalStock * 0.1),
    outbound: Math.round(totalStock * 0.08),
    transfers: Math.round(stockTransferRequests.length * 12)
  },
  {
    date: 'Week 4',
    inbound: Math.round(totalStock * 0.13),
    outbound: Math.round(totalStock * 0.11),
    transfers: Math.round(stockTransferRequests.length * 20)
  }];
  const orderStatusCount: Record<string, number> = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const statusColor: Record<string, string> = {
    pending: '#f59e0b',
    confirmed: '#3b82f6',
    processing: '#6366f1',
    ready: '#10b981',
    assigned: '#8b5cf6',
    shipped: '#06b6d4',
    'in-transit': '#14b8a6',
    delivered: '#16a34a',
    cancelled: '#ef4444'
  };
  const orderStatusDistribution = Object.entries(orderStatusCount).map(([name, value]) => ({
    name,
    value,
    color: statusColor[name] || '#64748b'
  }));
  // â”€â”€â”€ DASHBOARD â”€â”€â”€
  if (activeNav === 'Dashboard') {
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Warehouse Dashboard
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Metro Manila Regional Distribution Center overview
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Total Stock Units"
            value={totalStock.toLocaleString()}
            change="+2.4%"
            trend="up"
            icon={PackageIcon}
            color="violet"
            index={0} />
          
          <KPICard
            title="Inventory Value"
            value={`â‚±${(totalValue / 1000000).toFixed(1)}M`}
            change="+5.1%"
            trend="up"
            icon={WarehouseIcon}
            color="blue"
            index={1} />
          
          <KPICard
            title="Pending Orders"
            value={`${incomingOrders.length}`}
            icon={ClipboardCheckIcon}
            color="amber"
            index={2} />
          
          <KPICard
            title="Low Stock Items"
            value={`${lowStockProducts.length}`}
            change="-2"
            trend="down"
            icon={AlertTriangleIcon}
            color="red"
            index={3} />
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.1
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Stock Movement
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={stockMovementData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }} />
                
                <YAxis
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }} />
                
                <Tooltip />
                <Legend
                  iconType="circle"
                  wrapperStyle={{
                    fontSize: '12px'
                  }} />
                
                <Line
                  type="monotone"
                  dataKey="inbound"
                  name="Inbound"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{
                    r: 3
                  }} />
                
                <Line
                  type="monotone"
                  dataKey="outbound"
                  name="Outbound"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{
                    r: 3
                  }} />
                
                <Line
                  type="monotone"
                  dataKey="transfers"
                  name="Transfers"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{
                    r: 3
                  }} />
                
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.2
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Order Status Distribution
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={orderStatusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value">
                  
                  {orderStatusDistribution.map((entry, index) =>
                  <Cell key={`cell-${index}`} fill={entry.color} />
                  )}
                </Pie>
                <Tooltip />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  wrapperStyle={{
                    fontSize: '12px'
                  }} />
                
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.3
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm">
            
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-sm font-semibold text-slate-900">
                Recent Activity
              </h3>
              <span className="text-xs text-purple-600 font-medium cursor-pointer">
                View All
              </span>
            </div>
            <div className="divide-y divide-slate-50">
              {warehouseActivityLogs.slice(0, 6).map((log) => {
                const colors = {
                  scan: 'bg-blue-50 text-blue-600',
                  movement: 'bg-purple-50 text-purple-600',
                  audit: 'bg-violet-50 text-violet-600',
                  adjustment: 'bg-amber-50 text-amber-600',
                  dispatch: 'bg-emerald-50 text-emerald-600',
                  receive: 'bg-cyan-50 text-cyan-600'
                }[log.type];
                return (
                  <div
                    key={log.id}
                    className="px-5 py-3.5 flex items-center justify-between">
                    
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center ${colors}`}>
                        
                        {log.type === 'scan' &&
                        <ScanLineIcon className="h-4 w-4" />
                        }
                        {log.type === 'movement' &&
                        <ArrowLeftRightIcon className="h-4 w-4" />
                        }
                        {log.type === 'audit' &&
                        <FileSearchIcon className="h-4 w-4" />
                        }
                        {log.type === 'adjustment' &&
                        <RotateCcwIcon className="h-4 w-4" />
                        }
                        {log.type === 'dispatch' &&
                        <TruckIcon className="h-4 w-4" />
                        }
                        {log.type === 'receive' &&
                        <PackageIcon className="h-4 w-4" />
                        }
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {log.action}
                        </p>
                        <p className="text-xs text-slate-500">
                          {log.productName || log.details}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {log.timestamp.split(' ')[1]}
                    </span>
                  </div>);

              })}
            </div>
          </motion.div>

          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.4
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm">
            
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-sm font-semibold text-slate-900">
                Low Stock Alerts
              </h3>
              <span className="text-xs text-red-600 font-medium cursor-pointer">
                Action Required
              </span>
            </div>
            <div className="p-5 space-y-4">
              {lowStockProducts.slice(0, 5).map((p) => {
                const available = p.stock - p.reservedStock;
                const percent = Math.round(available / 1000 * 100);
                return (
                  <div key={p.id} className="flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {p.name}
                        </span>
                        <span className="text-xs font-bold text-red-600">
                          {available} left
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-red-500 rounded-full"
                          style={{
                            width: `${Math.min(100, percent)}%`
                          }} />
                        
                      </div>
                    </div>
                    <button className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-700 rounded-md hover:bg-red-100 transition-colors">
                      Restock
                    </button>
                  </div>);

              })}
            </div>
          </motion.div>
        </div>
      </div>);

  }
  // â”€â”€â”€ ORDER PROCESSING â”€â”€â”€
  if (activeNav === 'Order Processing') {
    const filtered =
    statusFilter === 'all' ?
    incomingOrders :
    incomingOrders.filter((o) => o.status === statusFilter);
    const availableDrivers = liveDrivers.filter((d) => d.status === 'available');
    const handleAssignDriver = () => {
      if (selectedOrderId && selectedDriverId) {
        assignDriverToOrder(selectedOrderId, selectedDriverId);
        setAssignModalOpen(false);
        setSelectedOrderId(null);
        setSelectedDriverId(null);
      }
    };
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Order Processing</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            View and process incoming orders and assign drivers
          </p>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {[
          'all',
          'pending',
          'confirmed',
          'processing',
          'ready',
          'assigned'].
          map((s) =>
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-2 text-xs font-medium rounded-full transition-colors capitalize ${statusFilter === s ? 'bg-purple-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            
              {s === 'all' ? 'All Orders' : s}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((order, i) =>
          <motion.div
            key={order.id}
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            transition={{
              duration: 0.3,
              delay: i * 0.05
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col">
            
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-sm font-bold text-purple-700">
                  {order.id}
                </span>
                <StatusBadge status={order.status} />
              </div>
              <p className="text-sm font-medium text-slate-900 mb-1">
                {order.customerName}
              </p>
              <p className="text-xs text-slate-500 mb-4">
                {order.rdcSource} â€¢ {order.date}
              </p>

              <div className="bg-slate-50 rounded-lg p-3 mb-4 flex-1">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Order Items ({order.items.length})
                </p>
                <div className="space-y-2">
                  {order.items.slice(0, 3).map((item) =>
                <div
                  key={item.productId}
                  className="flex justify-between text-xs">
                  
                      <span className="text-slate-700 truncate pr-2">
                        {item.productName}
                      </span>
                      <span className="text-slate-900 font-medium whitespace-nowrap">
                        x{item.quantity}
                      </span>
                    </div>
                )}
                  {order.items.length > 3 &&
                <p className="text-xs text-purple-600 font-medium pt-1">
                      + {order.items.length - 3} more items
                    </p>
                }
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 mb-4">
                <span className="text-sm text-slate-500">Total Amount</span>
                <span className="text-lg font-bold text-slate-900">
                  â‚±{order.total.toLocaleString()}
                </span>
              </div>

              <div className="flex gap-2 mt-auto">
                {order.status === 'pending' &&
              <>
                    <button
                  onClick={() => updateOrderStatus(order.id, 'confirmed')}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors">
                  
                      Confirm
                    </button>
                    <button
                  onClick={() => updateOrderStatus(order.id, 'cancelled')}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                  
                      Cancel
                    </button>
                  </>
              }
                {order.status === 'confirmed' &&
              <button
                onClick={() => updateOrderStatus(order.id, 'processing')}
                className="w-full py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                
                    Start Prep
                  </button>
              }
                {order.status === 'processing' &&
              <button
                onClick={() => updateOrderStatus(order.id, 'ready')}
                className="w-full py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors">
                
                    Mark Ready
                  </button>
              }
                {order.status === 'ready' &&
              <button
                onClick={() => {
                  setSelectedOrderId(order.id);
                  setAssignModalOpen(true);
                }}
                className="w-full py-2 text-xs font-medium rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors">
                
                    Assign Driver
                  </button>
              }
                {order.status === 'assigned' &&
              <div className="w-full py-2 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 text-center border border-slate-200">
                    Driver Assigned
                  </div>
              }
              </div>
            </motion.div>
          )}
          {filtered.length === 0 &&
          <div className="col-span-full bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
              <ClipboardCheckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">
                No orders matching this filter
              </p>
            </div>
          }
        </div>

        {/* Driver Assignment Modal */}
        {assignModalOpen &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 flex flex-col max-h-[90vh]">
            
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Assign Driver
                  </h3>
                  <p className="text-sm text-slate-500">
                    Order: {selectedOrderId}
                  </p>
                </div>
                <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setSelectedOrderId(null);
                  setSelectedDriverId(null);
                }}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-4">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Available Drivers ({availableDrivers.length})
                </h4>
                <div className="space-y-3 overflow-y-auto max-h-[50vh] pr-2">
                  {availableDrivers.length === 0 ?
                <div className="text-center py-8 bg-slate-50 rounded-lg border border-slate-100">
                      <UserIcon className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">
                        No drivers currently available.
                      </p>
                    </div> :

                availableDrivers.map((driver) =>
                <div
                  key={driver.id}
                  onClick={() => setSelectedDriverId(driver.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedDriverId === driver.id ? 'border-violet-500 bg-violet-50 ring-1 ring-violet-500' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}>
                  
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold">
                              {driver.name.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {driver.name}
                              </p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPinIcon className="h-3 w-3" />{' '}
                                {driver.currentLocation}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={driver.status} />
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-100/60 flex justify-between text-xs text-slate-500">
                          <span>{driver.phone}</span>
                          <span>Vehicle: {driver.vehicleId}</span>
                        </div>
                      </div>
                )
                }
                </div>
              </div>

              <div className="mt-auto pt-4 flex gap-3">
                <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setSelectedOrderId(null);
                  setSelectedDriverId(null);
                }}
                className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50">
                
                  Cancel
                </button>
                <button
                onClick={handleAssignDriver}
                disabled={!selectedDriverId}
                className="flex-1 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed">
                
                  Confirm Assignment
                </button>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ DRIVER ASSIGNMENT â”€â”€â”€
  if (activeNav === 'Driver Assignment') {
    const assignedOrders = orders.filter((o) =>
    ['assigned', 'shipped', 'in-transit', 'delivered'].includes(o.status)
    );
    const availableDrivers = liveDrivers.filter((d) => d.status === 'available');
    const busyDrivers = liveDrivers.filter((d) => d.status === 'on-delivery');
    const handleReassign = (orderId: string) => {
      setSelectedOrderId(orderId);
      setAssignModalOpen(true);
    };
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Driver Assignment
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage delivery assignments and track driver availability
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Assigned Orders"
            value={`${orders.filter((o) => o.status === 'assigned').length}`}
            icon={ClipboardCheckIcon}
            color="violet"
            index={0} />
          
          <KPICard
            title="In Transit"
            value={`${orders.filter((o) => o.status === 'in-transit').length}`}
            icon={TruckIcon}
            color="purple"
            index={1} />
          
          <KPICard
            title="Available Drivers"
            value={`${availableDrivers.length}`}
            icon={UserIcon}
            color="emerald"
            index={2} />
          
          <KPICard
            title="Busy Drivers"
            value={`${busyDrivers.length}`}
            icon={ClockIcon}
            color="amber"
            index={3} />
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Delivery Assignment List */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Delivery Assignments
            </h3>
            {assignedOrders.length === 0 ?
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
                <TruckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">
                  No delivery assignments yet. Assign drivers from Order
                  Processing.
                </p>
              </div> :

            <div className="space-y-4">
                {assignedOrders.map((order, i) => {
                const assignedDriver = order.driverId ?
                liveDrivers.find((d) => d.id === order.driverId) :
                liveDrivers.find((d) => d.status === 'on-delivery');
                return assignedDriver ?
                <OrderTrackingCard
                  key={order.id}
                  order={order}
                  driver={assignedDriver}
                  index={i}
                  onTrack={(id) => setTrackingOrderId(id)}
                  onUpdateStatus={updateOrderStatus}
                  onReassign={handleReassign} /> :

                null;
              })}
              </div>
            }
          </div>

          {/* Driver Availability Panel */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Driver Availability
            </h3>
            <div className="space-y-3">
              {liveDrivers.map((driver) => {
                const activeOrder =
                driver.status === 'on-delivery' ?
                assignedOrders.find(
                  (o) =>
                  o.driverId === driver.id && (
                  o.status === 'shipped' ||
                  o.status === 'in-transit' ||
                  o.status === 'assigned')
                ) :
                null;
                return (
                  <motion.div
                    key={driver.id}
                    initial={{
                      opacity: 0,
                      x: 10
                    }}
                    animate={{
                      opacity: 1,
                      x: 0
                    }}
                    className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold ${driver.status === 'available' ? 'bg-emerald-100 text-emerald-700' : driver.status === 'on-delivery' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                            
                            {driver.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {driver.name}
                            </p>
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <MapPinIcon className="h-3 w-3" />{' '}
                              {driver.currentLocation}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={driver.status} />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 pt-2 border-t border-slate-50">
                        <span>{driver.phone}</span>
                        <span className="font-mono">{driver.licenseNo}</span>
                      </div>
                    </div>

                    {driver.status === 'on-delivery' && activeOrder &&
                    <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-600 truncate mr-2">
                          Order: {activeOrder.id}
                        </span>
                        <button
                        onClick={() => setTrackingOrderId(activeOrder.id)}
                        className="text-xs font-bold text-violet-600 hover:text-violet-700 flex items-center gap-1 flex-shrink-0">
                        
                          <NavigationIcon className="h-3 w-3" /> Track Live
                        </button>
                      </div>
                    }
                  </motion.div>);

              })}
            </div>
          </div>
        </div>

        {/* Enhanced Driver Tracking Modal */}
        <AnimatePresence>
          {trackingOrderId &&
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
              <motion.div
              initial={{
                opacity: 0,
                y: 20,
                scale: 0.95
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1
              }}
              exit={{
                opacity: 0,
                y: 20,
                scale: 0.95
              }}
              transition={{
                duration: 0.4,
                ease: [0.23, 1, 0.32, 1]
              }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col lg:flex-row max-h-[90vh]">
              
                <TrackingPanel
                order={orders.find((o) => o.id === trackingOrderId)!}
                driver={(() => {
                  const trackedOrder = orders.find(
                    (o) => o.id === trackingOrderId
                  );
                  return trackedOrder?.driverId ?
                  liveDrivers.find(
                    (d) => d.id === trackedOrder.driverId
                  ) || liveDrivers[0] :
                  liveDrivers.find((d) => d.status === 'on-delivery') ||
                  liveDrivers[0];
                })()}
                etaMins={trackingEtaMins}
                distanceRemaining={trackingDistance}
                isDelivered={
                orders.find((o) => o.id === trackingOrderId)?.status ===
                'delivered'
                }
                onClose={() => setTrackingOrderId(null)} />
              
                <div className="flex-1 relative bg-slate-100 min-h-[400px] lg:min-h-full">
                  <MapView
                  driverIndex={trackingDriverIndex}
                  isDelivered={
                  orders.find((o) => o.id === trackingOrderId)?.status ===
                  'delivered'
                  }
                  warehouseLabel={
                  orders.find((o) => o.id === trackingOrderId)?.rdcSource ||
                  'Warehouse'
                  }
                  destinationLabel={
                  orders.find((o) => o.id === trackingOrderId)?.
                  customerName || 'Destination'
                  } />
                
                </div>
              </motion.div>
            </div>
          }
        </AnimatePresence>

        {/* Reassign Driver Modal */}
        {assignModalOpen &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 flex flex-col max-h-[90vh]">
            
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Assign Driver
                  </h3>
                  <p className="text-sm text-slate-500">
                    Order: {selectedOrderId}
                  </p>
                </div>
                <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setSelectedOrderId(null);
                  setSelectedDriverId(null);
                }}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="mb-4">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Available Drivers (
                  {liveDrivers.filter((d) => d.status === 'available').length})
                </h4>
                <div className="space-y-3 overflow-y-auto max-h-[50vh] pr-2">
                  {liveDrivers.filter((d) => d.status === 'available').
                length === 0 ?
                <div className="text-center py-8 bg-slate-50 rounded-lg border border-slate-100">
                      <UserIcon className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">
                        No drivers currently available.
                      </p>
                    </div> :

                liveDrivers.
                filter((d) => d.status === 'available').
                map((driver) =>
                <div
                  key={driver.id}
                  onClick={() => setSelectedDriverId(driver.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedDriverId === driver.id ? 'border-violet-500 bg-violet-50 ring-1 ring-violet-500' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}>
                  
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold">
                                {driver.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900">
                                  {driver.name}
                                </p>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                  <MapPinIcon className="h-3 w-3" />{' '}
                                  {driver.currentLocation}
                                </p>
                              </div>
                            </div>
                            <StatusBadge status={driver.status} />
                          </div>
                          <div className="mt-3 pt-3 border-t border-slate-100/60 flex justify-between text-xs text-slate-500">
                            <span>{driver.phone}</span>
                            <span>Vehicle: {driver.vehicleId}</span>
                          </div>
                        </div>
                )
                }
                </div>
              </div>
              <div className="mt-auto pt-4 flex gap-3">
                <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setSelectedOrderId(null);
                  setSelectedDriverId(null);
                }}
                className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50">
                
                  Cancel
                </button>
                <button
                onClick={() => {
                  if (selectedOrderId && selectedDriverId) {
                    assignDriverToOrder(selectedOrderId, selectedDriverId);
                    setAssignModalOpen(false);
                    setSelectedOrderId(null);
                    setSelectedDriverId(null);
                  }
                }}
                disabled={!selectedDriverId}
                className="flex-1 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed">
                
                  Confirm Assignment
                </button>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ INVENTORY â”€â”€â”€
  if (activeNav === 'Inventory') {
    const inventoryColumns: Column<Product>[] = [
    {
      key: 'sku',
      header: 'SKU',
      sortable: true,
      render: (p) =>
      <span className="font-mono text-xs text-slate-600">{p.sku}</span>

    },
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (p) =>
      <div>
            <p className="text-sm font-medium text-slate-900">{p.name}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">
              {p.category}
            </p>
          </div>

    },
    {
      key: 'stock',
      header: 'Total Stock',
      sortable: true,
      render: (p) =>
      <span className="font-semibold">{p.stock.toLocaleString()}</span>

    },
    {
      key: 'reservedStock',
      header: 'Reserved',
      render: (p) =>
      <span className="text-amber-600 font-medium">{p.reservedStock}</span>

    },
    {
      key: 'available',
      header: 'Available',
      render: (p) => {
        const avail = p.stock - p.reservedStock;
        const isLow = avail < 700;
        return (
          <div className="flex flex-col gap-1">
              <span
              className={`font-bold ${isLow ? 'text-red-600' : 'text-emerald-600'}`}>
              
                {avail.toLocaleString()}
              </span>
              <div className="h-1 w-16 bg-slate-100 rounded-full overflow-hidden">
                <div
                className={`h-full ${isLow ? 'bg-red-500' : 'bg-emerald-500'}`}
                style={{
                  width: `${Math.min(100, avail / 2000 * 100)}%`
                }} />
              
              </div>
            </div>);

      }
    },
    {
      key: 'price',
      header: 'Unit Price',
      render: (p) => <span>â‚±{p.price.toFixed(2)}</span>
    },
    {
      key: 'value',
      header: 'Total Value',
      sortable: true,
      render: (p) =>
      <span className="font-medium">
            â‚±{(p.stock * p.price).toLocaleString()}
          </span>

    },
    {
      key: 'actions',
      header: 'Actions',
      render: () =>
      <button
        onClick={() => setAdjustModalOpen(true)}
        className="px-2 py-1 text-xs font-medium rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
        
            Adjust
          </button>

    }];

    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Inventory Management
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Complete inventory overview for Metro Manila RDC
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAdjustModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors">
              
              <PlusIcon className="h-4 w-4" /> Add Stock
            </button>
            <button className="inline-flex items-center gap-2 px-3 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-900 transition-colors">
              <DownloadIcon className="h-4 w-4" /> Export
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {['all', 'daily', 'weekly', 'monthly'].map((f) =>
          <button
            key={f}
            onClick={() => setInventoryFilter(f)}
            className={`px-4 py-2 text-xs font-medium rounded-full transition-colors capitalize ${inventoryFilter === f ? 'bg-purple-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            
              {f === 'all' ? 'All Items' : f}
            </button>
          )}
        </div>

        <DataTable
          columns={inventoryColumns}
          data={products}
          searchPlaceholder="Search by product name or SKU..." />
        

        {adjustModalOpen &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Stock Adjustment
                </h3>
                <button
                onClick={() => { setAdjustModalOpen(false); setAdjustError(''); }}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                {adjustError && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{adjustError}</p>}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Product
                  </label>
                  <select
                    value={adjustForm.productId}
                    onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                    {products.map((p) =>
                  <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                  )}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Type
                    </label>
                    <select
                      value={adjustForm.type}
                      onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value as 'add' | 'remove' | 'set' })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                      <option value="add">Add Stock (+)</option>
                      <option value="remove">Remove Stock (-)</option>
                      <option value="set">Set Quantity</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Quantity
                    </label>
                    <input
                    type="number"
                    min="1"
                    value={adjustForm.quantity}
                    onChange={(e) => setAdjustForm({ ...adjustForm, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Reason / Notes
                  </label>
                  <textarea
                  rows={2}
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                
                </div>
                <button
                disabled={adjustSubmitting}
                onClick={async () => {
                  const selectedProduct = products.find((p) => p.id === adjustForm.productId);
                  if (!selectedProduct) return;
                  setAdjustSubmitting(true);
                  setAdjustError('');
                  const rdcName = selectedProduct.rdcLocation || rdcLocations[0]?.name || '';
                  const result = await adjustInventory({
                    productCode: selectedProduct.id,
                    rdcName,
                    quantity: adjustForm.quantity,
                    adjustmentType: adjustForm.type,
                    notes: adjustForm.notes
                  });
                  setAdjustSubmitting(false);
                  if (result.ok) {
                    setAdjustModalOpen(false);
                    setAdjustError('');
                    setAdjustForm({ productId: products[0]?.id || '', type: 'add', quantity: 1, notes: '' });
                  } else {
                    setAdjustError(result.error || 'Failed to submit adjustment');
                  }
                }}
                className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-60">
                
                  {adjustSubmitting ? 'Submitting...' : 'Submit Adjustment'}
                </button>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ LOW STOCK ALERTS â”€â”€â”€
  if (activeNav === 'Low Stock Alerts') {
    const requestColumns: Column<LowStockRequest>[] = [
    {
      key: 'id',
      header: 'Request ID',
      render: (r) =>
      <span className="font-mono text-xs font-semibold text-purple-700">
            {r.id}
          </span>

    },
    {
      key: 'productName',
      header: 'Product',
      sortable: true
    },
    {
      key: 'currentStock',
      header: 'Current',
      render: (r) =>
      <span className="text-red-600 font-bold">{r.currentStock}</span>

    },
    {
      key: 'requestedQty',
      header: 'Requested',
      render: (r) => <span className="font-bold">{r.requestedQty}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />
    },
    {
      key: 'requestedDate',
      header: 'Date',
      sortable: true
    },
    {
      key: 'approvedBy',
      header: 'Approved By',
      render: (r) =>
      <span className="text-xs text-slate-500">{r.approvedBy || '-'}</span>

    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Low Stock Alerts</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor low inventory and request restocks from Head Office
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KPICard
            title="Total Alerts"
            value={`${lowStockProducts.length}`}
            icon={AlertTriangleIcon}
            color="red"
            index={0} />
          
          <KPICard
            title="Pending Requests"
            value={`${lowStockRequests.filter((r) => r.status === 'pending').length}`}
            icon={ClockIcon}
            color="amber"
            index={1} />
          
          <KPICard
            title="Approved"
            value={`${lowStockRequests.filter((r) => r.status === 'approved').length}`}
            icon={CheckCircle2Icon}
            color="blue"
            index={2} />
          
          <KPICard
            title="Fulfilled"
            value={`${lowStockRequests.filter((r) => r.status === 'fulfilled').length}`}
            icon={PackageCheckIcon}
            color="emerald"
            index={3} />
          
        </div>

        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Action Required: Low Stock Items
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {lowStockProducts.map((p, i) => {
            const avail = p.stock - p.reservedStock;
            return (
              <motion.div
                key={p.id}
                initial={{
                  opacity: 0,
                  y: 16
                }}
                animate={{
                  opacity: 1,
                  y: 0
                }}
                transition={{
                  delay: i * 0.05
                }}
                className="bg-white border border-red-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
                
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                <p className="text-sm font-bold text-slate-900 mb-1 truncate">
                  {p.name}
                </p>
                <p className="text-xs text-slate-500 mb-3">
                  SKU: <span className="font-mono">{p.sku}</span>
                </p>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-2xl font-extrabold text-red-600">
                    {avail}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">
                    Available
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full mb-4 overflow-hidden">
                  <div
                    className="h-full bg-red-500"
                    style={{
                      width: `${Math.min(100, avail / 1000 * 100)}%`
                    }} />
                  
                </div>
                <button
                  onClick={() => { setRestockProductId(p.id); setRestockModalOpen(true); }}
                  className="w-full py-2 text-xs font-bold rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                  
                  Request Restock
                </button>
              </motion.div>);

          })}
        </div>

        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Restock Request History
        </h3>
        <DataTable
          columns={requestColumns}
          data={lowStockRequests}
          searchPlaceholder="Search requests..." />
        

        {restockModalOpen &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Request Restock
                </h3>
                <button
                onClick={() => { setRestockModalOpen(false); setRestockError(''); }}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                {restockError && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{restockError}</p>}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Product
                  </label>
                  <select
                    value={restockProductId || (lowStockProducts[0]?.id || '')}
                    onChange={(e) => setRestockProductId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                    {lowStockProducts.map((p) =>
                  <option key={p.id} value={p.id}>
                        {p.name} (Current: {p.stock - p.reservedStock})
                      </option>
                  )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Requested Quantity
                  </label>
                  <input
                  type="number"
                  value={restockQty}
                  min={1}
                  onChange={(e) => setRestockQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Notes to Head Office
                  </label>
                  <textarea
                  rows={3}
                  value={restockNotes}
                  onChange={(e) => setRestockNotes(e.target.value)}
                  placeholder="Reason for request..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                
                </div>
                <button
                disabled={restockSubmitting}
                onClick={async () => {
                  const pid = restockProductId || (lowStockProducts[0]?.id || '');
                  const selectedProduct = products.find((p) => p.id === pid);
                  if (!selectedProduct) return;
                  const currentStock = selectedProduct.stock - selectedProduct.reservedStock;
                  const rdcName = selectedProduct.rdcLocation || rdcLocations[0]?.name || '';
                  setRestockSubmitting(true);
                  setRestockError('');
                  const result = await createLowStockRequest({
                    productCode: selectedProduct.id,
                    rdcName,
                    currentStock,
                    requestedQty: restockQty,
                    notes: restockNotes
                  });
                  setRestockSubmitting(false);
                  if (result.ok) {
                    setRestockModalOpen(false);
                    setRestockError('');
                    setRestockNotes('');
                    setRestockQty(500);
                  } else {
                    setRestockError(result.error || 'Failed to submit request');
                  }
                }}
                className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-60">
                
                  {restockSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ TRANSFERS â”€â”€â”€
  if (activeNav === 'Transfers') {
    const incoming = stockTransferRequests.filter(
      (t) => t.toRdc === 'Metro Manila RDC'
    );
    const outgoing = stockTransferRequests.filter(
      (t) => t.fromRdc === 'Metro Manila RDC'
    );
    const activeTransferCount = stockTransferRequests.filter(t => t.status === 'in-transit' || t.status === 'approved').length;
    const pendingApprovalCount = stockTransferRequests.filter(t => t.status === 'pending').length;
    const completedTransferCount = stockTransferRequests.filter(t => t.status === 'completed').length;
    const rejectedTransferCount = stockTransferRequests.filter(t => t.status === 'rejected').length;
    const otherRdcs = rdcLocations.filter(r => r.name !== 'Metro Manila RDC');
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Stock Transfers
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage inter-RDC stock transfers
            </p>
          </div>
          <button
            onClick={() => setTransferModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors">
            
            <PlusIcon className="h-4 w-4" /> New Transfer
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <KPICard
            title="Active Transfers"
            value={`${activeTransferCount}`}
            icon={ArrowLeftRightIcon}
            color="blue"
            index={0} />
          
          <KPICard
            title="Pending Approval"
            value={`${pendingApprovalCount}`}
            icon={ClockIcon}
            color="amber"
            index={1} />
          
          <KPICard
            title="Completed"
            value={`${completedTransferCount}`}
            icon={CheckCircle2Icon}
            color="emerald"
            index={2} />
          
          <KPICard
            title="Rejected"
            value={`${rejectedTransferCount}`}
            icon={XIcon}
            color="red"
            index={3} />
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <ArrowDownLeftIcon className="h-4 w-4 text-emerald-600" />{' '}
              Incoming Transfers
            </h3>
            <div className="space-y-3">
              {incoming.map((t) =>
              <div
                key={t.id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-xs font-bold text-purple-700">
                      {t.id}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {t.productName}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    From:{' '}
                    <span className="font-medium text-slate-700">
                      {t.fromRdc}
                    </span>
                  </p>
                  <div className="flex justify-between items-end mt-3 pt-3 border-t border-slate-100">
                    <span className="text-lg font-bold text-emerald-600">
                      +{t.quantity}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {t.requestedDate}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <ArrowUpRightIcon className="h-4 w-4 text-blue-600" /> Outgoing
              Transfers
            </h3>
            <div className="space-y-3">
              {outgoing.map((t) =>
              <div
                key={t.id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-xs font-bold text-purple-700">
                      {t.id}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {t.productName}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    To:{' '}
                    <span className="font-medium text-slate-700">
                      {t.toRdc}
                    </span>
                  </p>
                  <div className="flex justify-between items-end mt-3 pt-3 border-t border-slate-100">
                    <span className="text-lg font-bold text-blue-600">
                      -{t.quantity}
                    </span>
                    {t.status === 'pending' &&
                  <div className="flex gap-2">
                        <button onClick={() => updateStockTransferStatus(t.id, 'approved')} className="px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 rounded hover:bg-emerald-100">
                          Approve
                        </button>
                        <button onClick={() => updateStockTransferStatus(t.id, 'rejected')} className="px-3 py-1 text-xs font-medium bg-red-50 text-red-700 rounded hover:bg-red-100">
                          Reject
                        </button>
                      </div>
                  }
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {transferModalOpen &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Request Transfer
                </h3>
                <button
                onClick={() => setTransferModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    From RDC
                  </label>
                  <select
                    value={transferForm.fromRdc}
                    onChange={e => setTransferForm(f => ({ ...f, fromRdc: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                    <option value="">Select RDC...</option>
                    {otherRdcs.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Product
                  </label>
                  <select
                    value={transferForm.productId}
                    onChange={e => setTransferForm(f => ({ ...f, productId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                    <option value="">Select product...</option>
                    {products.map((p) =>
                  <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                  )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Quantity
                  </label>
                  <input
                  type="number"
                  value={transferForm.quantity}
                  onChange={e => setTransferForm(f => ({ ...f, quantity: e.target.value }))}
                  min={1}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Notes
                  </label>
                  <textarea
                  rows={2}
                  value={transferForm.notes}
                  onChange={e => setTransferForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                
                </div>
                {transferError && <p className="text-xs text-red-600 mt-1">{transferError}</p>}
                <button
                onClick={async () => {
                  if (!transferForm.fromRdc || !transferForm.productId || !transferForm.quantity) return;
                  const selProduct = products.find(p => p.id === transferForm.productId);
                  if (!selProduct) return;
                  setTransferSubmitting(true);
                  setTransferError(null);
                  const res = await createStockTransfer({
                    fromRdc: transferForm.fromRdc,
                    toRdc: 'Metro Manila RDC',
                    productCode: selProduct.sku,
                    quantity: Number(transferForm.quantity),
                  });
                  setTransferSubmitting(false);
                  if (res.ok) {
                    setTransferModalOpen(false);
                    setTransferForm({ fromRdc: '', productId: '', quantity: '', notes: '' });
                    setTransferError(null);
                  } else {
                    setTransferError(res.error || 'Failed to submit transfer');
                  }
                }}
                disabled={transferSubmitting}
                className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50">
                  {transferSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ ORDER HISTORY â”€â”€â”€
  if (activeNav === 'Order History') {
    const deliveredOrders = orders.filter((o) => o.status === 'delivered');
    const getDurationDays = (start: string, end: string) => {
      const d1 = new Date(start);
      const d2 = new Date(end);
      return Math.max(
        1,
        Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24))
      );
    };
    const orderMetrics = deliveredOrders.map((o) => {
      const duration = getDurationDays(o.date, o.deliveryDate);
      return {
        ...o,
        duration,
        isLate: duration > 3
      };
    });
    const totalDeliveries = orderMetrics.length;
    const lateDeliveries = orderMetrics.filter((o) => o.isLate).length;
    const onTimeDeliveries = totalDeliveries - lateDeliveries;
    const avgDuration =
    totalDeliveries > 0 ?
    (
    orderMetrics.reduce((sum, o) => sum + o.duration, 0) /
    totalDeliveries).
    toFixed(1) :
    '0';
    const within24 = orderMetrics.filter((o) => o.duration <= 1).length;
    const before24Count = Math.max(1, Math.floor(within24 * 0.4));
    const within24Count = Math.max(1, within24 - before24Count);
    const speedData = [
    {
      name: 'Before 24hrs',
      value: before24Count,
      color: '#059669'
    },
    {
      name: 'Within 24hrs',
      value: within24Count,
      color: '#10b981'
    },
    {
      name: 'Within 48hrs',
      value: orderMetrics.filter((o) => o.duration === 2).length,
      color: '#14b8a6'
    },
    {
      name: 'Within 72hrs',
      value: orderMetrics.filter((o) => o.duration === 3).length,
      color: '#3b82f6'
    },
    {
      name: 'Late (>3 days)',
      value: lateDeliveries,
      color: '#ef4444'
    }].
    filter((d) => d.value > 0);
    const routeStats = orderMetrics.reduce(
      (acc, o) => {
        if (!acc[o.rdcSource])
        acc[o.rdcSource] = {
          route: o.rdcSource,
          total: 0,
          late: 0
        };
        acc[o.rdcSource].total += 1;
        if (o.isLate) acc[o.rdcSource].late += 1;
        return acc;
      },
      {} as Record<
        string,
        {
          route: string;
          total: number;
          late: number;
        }>

    );
    const routeData = Object.values(routeStats).
    map((r) => ({
      ...r,
      onTime: r.total - r.late,
      delayPercent: r.total > 0 ? Math.round(r.late / r.total * 100) : 0
    })).
    sort((a, b) => b.delayPercent - a.delayPercent);
    const historyColumns: Column<(typeof orderMetrics)[0]>[] = [
    {
      key: 'id',
      header: 'Order ID',
      render: (o) =>
      <span className="font-mono text-xs font-bold text-purple-700">
            {o.id}
          </span>

    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: true
    },
    {
      key: 'rdcSource',
      header: 'Route',
      sortable: true
    },
    {
      key: 'date',
      header: 'Order Date',
      sortable: true
    },
    {
      key: 'deliveryDate',
      header: 'Delivery Date',
      sortable: true
    },
    {
      key: 'duration',
      header: 'Duration',
      sortable: true,
      render: (o) => <span>{o.duration} days</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (o) =>
      <StatusBadge status={o.isLate ? 'delayed' : 'completed'} />

    },
    {
      key: 'actions',
      header: 'Actions',
      render: (o) =>
      <button
        onClick={() => setSelectedHistoryOrder(o.id)}
        className="px-3 py-1 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
        
            View Details
          </button>

    }];

    const selectedOrderData = selectedHistoryOrder ?
    orderMetrics.find((o) => o.id === selectedHistoryOrder) :
    null;
    const selectedSchedule = selectedHistoryOrder ?
    deliverySchedules.find((s) => s.orderId === selectedHistoryOrder) :
    null;
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Order History</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Completed order analytics and delivery performance
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Total Deliveries"
            value={`${totalDeliveries}`}
            icon={PackageCheckIcon}
            color="slate"
            index={0} />
          
          <KPICard
            title="On-Time Deliveries"
            value={`${onTimeDeliveries}`}
            icon={CheckCircle2Icon}
            color="emerald"
            index={1} />
          
          <KPICard
            title="Late Deliveries"
            value={`${lateDeliveries}`}
            icon={AlertTriangleIcon}
            color="red"
            index={2} />
          
          <KPICard
            title="Avg Delivery Time"
            value={`${avgDuration} days`}
            icon={ClockIcon}
            color="blue"
            index={3} />
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.1
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Delivery Speed Distribution
            </h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={speedData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value">
                    
                    {speedData.map((entry, index) =>
                    <Cell key={`cell-${index}`} fill={entry.color} />
                    )}
                  </Pie>
                  <Tooltip />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    wrapperStyle={{
                      fontSize: '12px'
                    }} />
                  
                </PieChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.4,
              delay: 0.2
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Deliveries by Route
            </h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={routeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="route"
                    tick={{
                      fontSize: 10,
                      fill: '#64748b'
                    }}
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                    height={60} />
                  
                  <YAxis
                    tick={{
                      fontSize: 12,
                      fill: '#64748b'
                    }} />
                  
                  <Tooltip />
                  <Bar
                    dataKey="total"
                    name="Total Deliveries"
                    fill="#0d9488"
                    radius={[4, 4, 0, 0]} />
                  
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{
            opacity: 0,
            y: 16
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 0.4,
            delay: 0.3
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm mb-6 overflow-hidden">
          
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Route Performance Analysis
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Route
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Total Deliveries
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    On-Time
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Late
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Delay %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routeData.map((route, idx) => {
                  const isWorst = idx === 0 && route.delayPercent > 0;
                  return (
                    <tr
                      key={route.route}
                      className={`hover:bg-slate-50 transition-colors ${isWorst ? 'bg-red-50/50' : ''}`}>
                      
                      <td className="px-5 py-3 text-sm font-medium text-slate-900">
                        {route.route}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">
                        {route.total}
                      </td>
                      <td className="px-5 py-3 text-sm text-emerald-600 font-medium">
                        {route.onTime}
                      </td>
                      <td className="px-5 py-3 text-sm text-red-600 font-medium">
                        {route.late}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${isWorst ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                          
                          {route.delayPercent}%
                        </span>
                      </td>
                    </tr>);

                })}
                {routeData.length === 0 &&
                <tr>
                    <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-sm text-slate-500">
                    
                      No delivery data available.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div
          initial={{
            opacity: 0,
            y: 16
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 0.4,
            delay: 0.4
          }}>
          
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Completed Orders
          </h3>
          <DataTable
            columns={historyColumns}
            data={orderMetrics}
            searchPlaceholder="Search by order ID, customer, or route..."
            pageSize={10} />
          
        </motion.div>

        {selectedHistoryOrder && selectedOrderData &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
            
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
                    Order Details
                    <StatusBadge
                    status={
                    selectedOrderData.isLate ? 'delayed' : 'completed'
                    } />
                  
                  </h3>
                  <p className="text-sm text-slate-500 font-mono mt-1">
                    {selectedOrderData.id}
                  </p>
                </div>
                <button
                onClick={() => setSelectedHistoryOrder(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Customer Information
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {selectedOrderData.customerName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Delivery Route
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {selectedOrderData.rdcSource}
                    </p>
                  </div>
                  {selectedSchedule &&
                <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Assigned Driver
                      </p>
                      <p className="text-sm font-medium text-slate-900">
                        {selectedSchedule.driverName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Vehicle: {selectedSchedule.vehicleId}
                      </p>
                    </div>
                }
                </div>

                <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Order Placed
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {selectedOrderData.date}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Delivered On
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {selectedOrderData.deliveryDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Total Duration
                    </p>
                    <p
                    className={`text-sm font-bold ${selectedOrderData.isLate ? 'text-red-600' : 'text-emerald-600'}`}>
                    
                      {selectedOrderData.duration} days
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Order Items
                </p>
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2 text-xs font-medium text-slate-500">
                          Item
                        </th>
                        <th className="px-4 py-2 text-xs font-medium text-slate-500 text-right">
                          Qty
                        </th>
                        <th className="px-4 py-2 text-xs font-medium text-slate-500 text-right">
                          Price
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedOrderData.items.map((item, idx) =>
                    <tr key={idx}>
                          <td className="px-4 py-2 text-sm text-slate-900">
                            {item.productName}
                          </td>
                          <td className="px-4 py-2 text-sm text-slate-600 text-right">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-2 text-sm text-slate-600 text-right">
                            â‚±{item.price.toFixed(2)}
                          </td>
                        </tr>
                    )}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td
                        colSpan={2}
                        className="px-4 py-3 text-sm font-bold text-slate-900 text-right">
                        
                          Total
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-purple-700 text-right">
                          â‚±{selectedOrderData.total.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </motion.div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ DELIVERY SCHEDULING â”€â”€â”€
  if (activeNav === 'Delivery Scheduling' || activeNav === 'Delivery Prep') {
    const readyOrders = orders.filter((o) => o.status === 'ready');
    const scheduledOrders = orders.filter(
      (o) => o.status === 'assigned' && o.driverId
    );
    const handleSchedule = (orderId: string) => {
      if (!scheduleForm.driverId) return alert('Please select a driver');
      const success = scheduleDelivery(
        orderId,
        scheduleForm.driverId,
        scheduleForm.date,
        scheduleForm.timeSlot,
        scheduleForm.priority
      );
      if (success) {
        setSchedulingOrderId(null);
        setScheduleForm({
          driverId: '',
          date: new Date().toISOString().split('T')[0],
          timeSlot: 'morning',
          priority: 'normal'
        });
      }
    };
    const handleOptimize = () => {
      // Simulate optimization
      setOptimizationSuccess(true);
      setTimeout(() => setOptimizationSuccess(false), 3000);
    };
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Delivery Scheduling
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Plan routes, assign drivers, and schedule deliveries
            </p>
          </div>
          <button
            onClick={handleOptimize}
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-sm">
            
            <ActivityIcon className="h-4 w-4" />
            Auto-Optimize Routes
          </button>
        </div>

        <AnimatePresence>
          {optimizationSuccess &&
          <motion.div
            initial={{
              opacity: 0,
              y: -10
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            exit={{
              opacity: 0,
              y: -10
            }}
            className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
            
              <CheckCircle2Icon className="h-5 w-5 text-emerald-600" />
              <p className="text-sm font-bold text-emerald-800">
                Routes Optimized Successfully! Deliveries have been sequenced
                for maximum efficiency.
              </p>
            </motion.div>
          }
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ready Orders */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col h-[calc(100vh-12rem)]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Ready for Scheduling
              </h3>
              <span className="bg-white text-slate-600 text-xs font-bold px-2 py-0.5 rounded-full shadow-sm border border-slate-200">
                {readyOrders.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {readyOrders.length === 0 ?
              <div className="text-center py-12">
                  <PackageCheckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">
                    No orders ready for scheduling
                  </p>
                </div> :

              readyOrders.map((order) =>
              <div
                key={order.id}
                className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="font-mono text-sm font-bold text-purple-700 block mb-1">
                          {order.id}
                        </span>
                        <p className="text-sm font-bold text-slate-900">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPinIcon className="h-3 w-3" /> {order.rdcSource}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block mb-1">
                          {order.date}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">
                          â‚±{order.total.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-3 mb-4">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Order Items
                      </p>
                      <div className="space-y-1.5">
                        {order.items.slice(0, 3).map((item) =>
                    <div
                      key={item.productId}
                      className="flex justify-between text-xs">
                      
                            <span className="text-slate-600 truncate pr-2">
                              {item.productName}
                            </span>
                            <span className="font-bold text-slate-900">
                              x{item.quantity}
                            </span>
                          </div>
                    )}
                        {order.items.length > 3 &&
                    <p className="text-xs font-bold text-purple-600 pt-1">
                            + {order.items.length - 3} more items
                          </p>
                    }
                      </div>
                    </div>

                    {schedulingOrderId === order.id ?
                <div className="bg-purple-50 rounded-lg p-4 border border-purple-100 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-purple-900 mb-1">
                            Assign Driver
                          </label>
                          <select
                      className="w-full text-sm rounded-md border-purple-200 focus:ring-purple-500 focus:border-purple-500"
                      value={scheduleForm.driverId}
                      onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        driverId: e.target.value
                      })
                      }>
                      
                            <option value="">Select a driver...</option>
                            {liveDrivers.
                      filter((d) => d.status === 'available').
                      map((d) =>
                      <option key={d.id} value={d.id}>
                                  {d.name} ({d.vehicleId})
                                </option>
                      )}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-purple-900 mb-1">
                              Date
                            </label>
                            <input
                        type="date"
                        className="w-full text-sm rounded-md border-purple-200 focus:ring-purple-500 focus:border-purple-500"
                        value={scheduleForm.date}
                        onChange={(e) =>
                        setScheduleForm({
                          ...scheduleForm,
                          date: e.target.value
                        })
                        } />
                      
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-purple-900 mb-1">
                              Time Slot
                            </label>
                            <select
                        className="w-full text-sm rounded-md border-purple-200 focus:ring-purple-500 focus:border-purple-500"
                        value={scheduleForm.timeSlot}
                        onChange={(e) =>
                        setScheduleForm({
                          ...scheduleForm,
                          timeSlot: e.target.value
                        })
                        }>
                        
                              <option value="morning">
                                Morning (8AM-12PM)
                              </option>
                              <option value="afternoon">
                                Afternoon (1PM-5PM)
                              </option>
                              <option value="evening">Evening (6PM-9PM)</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-purple-900 mb-1">
                            Priority
                          </label>
                          <select
                      className="w-full text-sm rounded-md border-purple-200 focus:ring-purple-500 focus:border-purple-500"
                      value={scheduleForm.priority}
                      onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        priority: e.target.value
                      })
                      }>
                      
                            <option value="normal">Normal</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button
                      onClick={() => setSchedulingOrderId(null)}
                      className="flex-1 py-2 text-xs font-bold rounded-md bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 transition-colors">
                      
                            Cancel
                          </button>
                          <button
                      onClick={() => handleSchedule(order.id)}
                      className="flex-1 py-2 text-xs font-bold rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors">
                      
                            Confirm Schedule
                          </button>
                        </div>
                      </div> :

                <button
                  onClick={() => setSchedulingOrderId(order.id)}
                  className="w-full py-2.5 text-sm font-bold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                  
                        <CalendarIcon className="h-4 w-4" />
                        Schedule Delivery
                      </button>
                }
                  </div>
              )
              }
            </div>
          </div>

          {/* Scheduled Orders */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col h-[calc(100vh-12rem)]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Scheduled & Optimized
              </h3>
              <span className="bg-white text-slate-600 text-xs font-bold px-2 py-0.5 rounded-full shadow-sm border border-slate-200">
                {scheduledOrders.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {scheduledOrders.length === 0 ?
              <div className="text-center py-12">
                  <RouteIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">
                    No scheduled deliveries
                  </p>
                </div> :

              scheduledOrders.map((order, index) => {
                const schedule = liveDeliverySchedules.find(
                  (s) => s.orderId === order.id
                );
                const isOptimized = optimizedOrderIds.has(order.id);
                const isOptimizing = optimizingOrderId === order.id;
                const isExpanded = expandedRouteOrderId === order.id;
                const handleOptimizeOrder = () => {
                  setOptimizingOrderId(order.id);
                  setTimeout(() => {
                    setOptimizingOrderId(null);
                    setOptimizedOrderIds(
                      (prev) => new Set([...prev, order.id])
                    );
                    setExpandedRouteOrderId(order.id);
                  }, 1500);
                };
                const handleDispatch = () => {
                  updateOrderStatus(order.id, 'shipped');
                  setOptimizedOrderIds((prev) => {
                    const next = new Set(prev);
                    next.delete(order.id);
                    return next;
                  });
                  setExpandedRouteOrderId(null);
                };
                return (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{
                      opacity: 0,
                      y: 8
                    }}
                    animate={{
                      opacity: 1,
                      y: 0
                    }}
                    transition={{
                      duration: 0.25,
                      delay: index * 0.04
                    }}
                    className={`bg-white rounded-xl p-4 shadow-sm border relative overflow-hidden ${isOptimized ? 'border-emerald-300' : 'border-slate-200'}`}>
                    
                      <div
                      className={`absolute top-0 left-0 w-1 h-full ${isOptimized ? 'bg-emerald-500' : 'bg-purple-400'}`}>
                    </div>

                      <div className="flex justify-between items-start mb-3 pl-2">
                        <div className="flex items-center gap-2">
                          <span
                          className={`flex items-center justify-center h-5 w-5 rounded-full text-xs font-bold ${isOptimized ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'}`}>
                          
                            {index + 1}
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-700">
                            {order.id}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isOptimized &&
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                              <CheckCircle2Icon className="h-3 w-3" />
                              Optimized
                            </span>
                        }
                          <StatusBadge status={order.status} />
                        </div>
                      </div>

                      <div className="pl-2 mb-3">
                        <p className="text-sm font-bold text-slate-900">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.rdcSource}
                        </p>
                      </div>

                      {schedule &&
                    <div className="pl-2 grid grid-cols-2 gap-3 mb-3">
                          <div className="bg-slate-50 p-2 rounded-md">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">
                              Driver
                            </p>
                            <p className="text-xs font-bold text-slate-700 truncate">
                              {schedule.driverName}
                            </p>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-md">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">
                              Scheduled
                            </p>
                            <p className="text-xs font-bold text-slate-700">
                              {schedule.scheduledDate}
                            </p>
                          </div>
                        </div>
                    }

                      {/* Route Optimization Details (expanded after optimize) */}
                      <AnimatePresence>
                        {isExpanded && isOptimized && schedule &&
                      <motion.div
                        initial={{
                          opacity: 0,
                          height: 0
                        }}
                        animate={{
                          opacity: 1,
                          height: 'auto'
                        }}
                        exit={{
                          opacity: 0,
                          height: 0
                        }}
                        transition={{
                          duration: 0.3
                        }}
                        className="pl-2 mb-3">
                        
                            <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200 space-y-3">
                              <div className="flex items-center gap-2 mb-1">
                                <NavigationIcon className="h-4 w-4 text-emerald-600" />
                                <p className="text-xs font-bold text-emerald-800">
                                  Route Optimization Details
                                </p>
                              </div>

                              {/* Route Path Visual */}
                              <div className="flex items-start gap-2">
                                <div className="flex flex-col items-center gap-0.5 pt-1">
                                  <div className="h-2.5 w-2.5 rounded-full bg-purple-500 border-2 border-purple-200" />
                                  <div className="w-0.5 h-6 bg-slate-300" />
                                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-emerald-200" />
                                </div>
                                <div className="flex-1 space-y-2">
                                  <div>
                                    <p className="text-[10px] text-slate-500 uppercase font-bold">
                                      Origin
                                    </p>
                                    <p className="text-xs font-bold text-slate-800">
                                      {schedule.route.split('â†’')[0]?.trim()}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500 uppercase font-bold">
                                      Destination
                                    </p>
                                    <p className="text-xs font-bold text-slate-800">
                                      {schedule.destination}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Route Stats */}
                              <div className="grid grid-cols-3 gap-2">
                                <div className="bg-white p-2 rounded-md text-center">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    Sequence
                                  </p>
                                  <p className="text-sm font-extrabold text-purple-700">
                                    #{index + 1}
                                  </p>
                                </div>
                                <div className="bg-white p-2 rounded-md text-center">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    Est. Distance
                                  </p>
                                  <p className="text-sm font-extrabold text-slate-800">
                                    {(12 + index * 5.3).toFixed(1)} km
                                  </p>
                                </div>
                                <div className="bg-white p-2 rounded-md text-center">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    ETA
                                  </p>
                                  <p className="text-sm font-extrabold text-slate-800">
                                    {schedule.estimatedArrival.split(' ')[1] ||
                                schedule.estimatedArrival}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="bg-white p-2 rounded-md">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    Vehicle
                                  </p>
                                  <p className="text-xs font-bold text-slate-700">
                                    {schedule.vehicleId}
                                  </p>
                                </div>
                                <div className="bg-white p-2 rounded-md">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    Priority
                                  </p>
                                  <p className="text-xs font-bold text-slate-700 capitalize">
                                    {scheduleForm.priority || 'Normal'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                      }
                      </AnimatePresence>

                      {/* Action Buttons */}
                      <div className="pl-2 space-y-2">
                        {!isOptimized && !isOptimizing &&
                      <button
                        onClick={handleOptimizeOrder}
                        className="w-full py-2.5 text-sm font-bold rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors border border-purple-200 flex items-center justify-center gap-2">
                        
                            <ActivityIcon className="h-4 w-4" />
                            Optimize Route
                          </button>
                      }

                        {isOptimizing &&
                      <div className="w-full py-2.5 text-sm font-bold rounded-lg bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center gap-2">
                            <motion.div
                          animate={{
                            rotate: 360
                          }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            ease: 'linear'
                          }}>
                          
                              <ActivityIcon className="h-4 w-4" />
                            </motion.div>
                            Optimizing...
                          </div>
                      }

                        {isOptimized &&
                      <>
                            <button
                          onClick={() =>
                          setExpandedRouteOrderId(
                            isExpanded ? null : order.id
                          )
                          }
                          className="w-full py-2 text-xs font-bold rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors border border-slate-200 flex items-center justify-center gap-1.5">
                          
                              {isExpanded ?
                          <>
                                  <XIcon className="h-3.5 w-3.5" />
                                  Hide Route Details
                                </> :

                          <>
                                  <NavigationIcon className="h-3.5 w-3.5" />
                                  View Route Details
                                </>
                          }
                            </button>
                            <button
                          onClick={handleDispatch}
                          className="w-full py-2.5 text-sm font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                          
                              <TruckIcon className="h-4 w-4" />
                              Dispatch to Logistics
                            </button>
                          </>
                      }
                      </div>
                    </motion.div>);

              })
              }
            </div>
          </div>
        </div>
      </div>);

  }
  // â”€â”€â”€ RETURNS â”€â”€â”€
  if (activeNav === 'Returns') {
    const returns = inventoryTransactions.filter(
      (t) => t.type === 'return' || t.type === 'damage'
    );
    const today = new Date().toISOString().split('T')[0];
    const totalReturnsCount = inventoryTransactions.filter(t => t.type === 'return').length;
    const damagedGoodsCount = inventoryTransactions.filter(t => t.type === 'damage').length;
    const processedTodayCount = returns.filter(t => t.date && t.date.startsWith(today)).length;
    const returnColumns: Column<InventoryTransaction>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (t) =>
      <span className="font-mono text-xs font-semibold text-purple-700">
            {t.reference}
          </span>

    },
    {
      key: 'productName',
      header: 'Product',
      sortable: true
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (t) =>
      <span className="font-bold text-slate-900">{t.quantity}</span>

    },
    {
      key: 'type',
      header: 'Type',
      render: (t) => <StatusBadge status={t.type} />
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true
    },
    {
      key: 'performedBy',
      header: 'Processed By'
    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Returns & Damages
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Process product returns and damaged goods
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <KPICard
            title="Total Returns"
            value={`${totalReturnsCount}`}
            icon={RotateCcwIcon}
            color="amber"
            index={0} />
          
          <KPICard
            title="Damaged Goods"
            value={`${damagedGoodsCount}`}
            icon={AlertTriangleIcon}
            color="red"
            index={1} />
          
          <KPICard
            title="Processed Today"
            value={`${processedTodayCount}`}
            icon={CheckCircle2Icon}
            color="emerald"
            index={2} />
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                Process Return
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Order Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ORD-2024-001"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Product
                  </label>
                  <select className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                    {products.slice(0, 5).map((p) =>
                    <option key={p.id}>{p.name}</option>
                    )}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                    
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Reason
                    </label>
                    <select className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400">
                      <option>Defective</option>
                      <option>Wrong Item</option>
                      <option>Expired</option>
                      <option>Damaged in Transit</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none" />
                  
                </div>
                <button className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700">
                  Submit Return
                </button>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Returns History
            </h3>
            <DataTable
              columns={returnColumns}
              data={returns}
              searchPlaceholder="Search returns..." />
            
          </div>
        </div>
      </div>);

  }
  // â”€â”€â”€ AUDIT REPORTS â”€â”€â”€
  if (activeNav === 'Audit Reports') {
    const audits = warehouseActivityLogs.filter((l) => l.type === 'audit');
    const auditItemsCounted = products.reduce((sum, p) => sum + p.stock, 0).toLocaleString();
    const auditDiscrepancies = audits.filter(l => l.details.toLowerCase().includes('discrepan')).length;
    const lastAuditEntry = audits.length > 0 ? audits[0] : null;
    const lastAuditLabel = lastAuditEntry
      ? new Date(lastAuditEntry.timestamp.split(' ')[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : 'N/A';
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Audit Reports</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Inventory audit summaries and history
            </p>
          </div>
          <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors">
            <FileSearchIcon className="h-4 w-4" /> Generate Audit
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Items Counted"
            value={auditItemsCounted}
            icon={PackageIcon}
            color="violet"
            index={0} />
          
          <KPICard
            title="Discrepancies"
            value={`${auditDiscrepancies}`}
            icon={AlertTriangleIcon}
            color="amber"
            index={1} />
          
          <KPICard
            title="Last Audit"
            value={lastAuditLabel}
            icon={CalendarIcon}
            color="blue"
            index={2} />
          
          <KPICard
            title="Audit Score"
            value="99.8%"
            icon={ShieldAlertIcon}
            color="emerald"
            index={3} />
          
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Recent Audits
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {audits.map((audit) =>
            <div
              key={audit.id}
              className="px-5 py-4 flex items-center justify-between">
              
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-violet-50 flex items-center justify-center">
                    <FileSearchIcon className="h-5 w-5 text-violet-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {audit.zone}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {audit.details}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">
                    {audit.timestamp.split(' ')[0]}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Auditor: {audit.performedBy}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>);

  }
  // â”€â”€â”€ RDC PROFILE â”€â”€â”€
  if (activeNav === 'RDC Profile') {
    const rdc = rdcList[0];
    if (!rdc) return null;
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">RDC Profile</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Regional Distribution Center Overview
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <KPICard
            title="Total RDCs"
            value="1"
            icon={Building2Icon}
            color="violet"
            index={0} />
          
          <KPICard
            title="Total Products"
            value={rdc.totalProducts.toLocaleString()}
            icon={PackageIcon}
            color="violet"
            index={1} />
          
          <KPICard
            title="Inventory Value"
            value={`â‚±${(rdc.totalValue / 1000000).toFixed(1)}M`}
            icon={WarehouseIcon}
            color="violet"
            index={2} />
          
        </div>

        <motion.div
          initial={{
            opacity: 0,
            y: 16
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 0.4
          }}
          className="bg-white rounded-xl border border-purple-200 shadow-sm overflow-hidden">
          
          {/* Purple Header Banner */}
          <div className="bg-gradient-to-r from-purple-600 to-purple-500 px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <Building2Icon className="h-7 w-7 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{rdc.name}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <MapPinIcon className="h-3.5 w-3.5 text-purple-200" />
                  <span className="text-sm text-purple-100">{rdc.address}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Content */}
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Manager & Contact */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Manager & Contact
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg border border-purple-100">
                    <UserIcon className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-xs text-purple-400">Manager</p>
                      <p className="text-sm font-medium text-slate-900">
                        {rdc.manager}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg border border-purple-100">
                    <PhoneIcon className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-xs text-purple-400">Phone</p>
                      <p className="text-sm font-medium text-slate-900">
                        {rdc.phone}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Location
                </h4>
                <div className="flex items-center gap-2 mb-3">
                  <MapPinIcon className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium text-slate-900">
                    {rdc.address}
                  </span>
                </div>
                <div className="h-32 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center gap-2">
                  <MapPinIcon className="h-5 w-5 text-purple-300" />
                  <span className="text-xs text-purple-400 font-medium">
                    Map view available
                  </span>
                </div>
              </div>
            </div>

            {/* Inventory Stats */}
            <div className="mb-6">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Inventory Statistics
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 text-center">
                  <p className="text-2xl font-bold text-purple-700">
                    {rdc.totalProducts}
                  </p>
                  <p className="text-xs text-purple-500 mt-1">Total Products</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 text-center">
                  <p className="text-2xl font-bold text-purple-700">
                    â‚±{(rdc.totalValue / 1000000).toFixed(2)}M
                  </p>
                  <p className="text-xs text-purple-500 mt-1">
                    Inventory Value
                  </p>
                </div>
              </div>
            </div>

            {/* Edit Button */}
            <button
              onClick={() =>
              setEditingRdc({
                ...rdc
              })
              }
              className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors inline-flex items-center justify-center gap-2">
              
              <EditIcon className="h-4 w-4" /> Edit RDC Profile
            </button>
          </div>
        </motion.div>

        {/* Edit Modal */}
        {editingRdc &&
        <>
            <div
            className="fixed inset-0 bg-black/40 z-50"
            onClick={() => setEditingRdc(null)} />
          
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
              initial={{
                opacity: 0,
                scale: 0.95
              }}
              animate={{
                opacity: 1,
                scale: 1
              }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
              
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-bold text-slate-900">
                    Edit RDC Profile
                  </h3>
                  <button
                  onClick={() => setEditingRdc(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  
                    <XIcon className="h-5 w-5" />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      RDC Name
                    </label>
                    <input
                    type="text"
                    value={editingRdc.name}
                    onChange={(e) =>
                    setEditingRdc({
                      ...editingRdc,
                      name: e.target.value
                    })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Address / Location
                    </label>
                    <input
                    type="text"
                    value={editingRdc.address}
                    onChange={(e) =>
                    setEditingRdc({
                      ...editingRdc,
                      address: e.target.value
                    })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Manager Name
                    </label>
                    <input
                    type="text"
                    value={editingRdc.manager}
                    onChange={(e) =>
                    setEditingRdc({
                      ...editingRdc,
                      manager: e.target.value
                    })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Phone Number
                    </label>
                    <input
                    type="text"
                    value={editingRdc.phone}
                    onChange={(e) =>
                    setEditingRdc({
                      ...editingRdc,
                      phone: e.target.value
                    })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                  
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Total Products
                      </label>
                      <input
                      type="number"
                      value={editingRdc.totalProducts}
                      onChange={(e) =>
                      setEditingRdc({
                        ...editingRdc,
                        totalProducts: parseInt(e.target.value) || 0
                      })
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                    
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Inventory Value (â‚±)
                      </label>
                      <input
                      type="number"
                      value={editingRdc.totalValue}
                      onChange={(e) =>
                      setEditingRdc({
                        ...editingRdc,
                        totalValue: parseInt(e.target.value) || 0
                      })
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400" />
                    
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-5">
                  <button
                  onClick={() => setEditingRdc(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                  
                    Cancel
                  </button>
                  <button
                  onClick={async () => {
                    const res = await updateRdcLocation(editingRdc.id, {
                      name: editingRdc.name,
                      address: editingRdc.address,
                      manager: editingRdc.manager,
                      phone: editingRdc.phone,
                    });
                    if (res.ok) {
                      setRdcList((prev) =>
                        prev.map((r) => r.id === editingRdc.id ? editingRdc : r)
                      );
                      setEditingRdc(null);
                    }
                  }}
                  className="flex-1 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors">
                  
                    Save Changes
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        }
      </div>);

  }
  return null;
}
