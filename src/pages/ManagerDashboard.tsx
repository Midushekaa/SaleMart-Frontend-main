import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { KPICard } from '../components/shared/KPICard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable, type Column } from '../components/shared/DataTable';
import {
  type Order,
  type Customer,
  type Product,
  type Complaint,
  type Promotion,
  type StockTransferRequest } from
'../data/mockData';
import { UserIcon } from 'lucide-react';
import {
  DollarSignIcon,
  ShoppingCartIcon,
  PackageIcon,
  TrendingUpIcon,
  BarChart3Icon,
  UserCheckIcon,
  TagIcon,
  LinkIcon,
  CheckIcon,
  XIcon,
  PlusIcon,
  AlertTriangleIcon,
  UsersIcon,
  MessageSquareIcon,
  CalendarIcon,
  TruckIcon,
  GaugeIcon,
  TrendingDownIcon,
} from
'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend } from
'recharts';
interface ManagerDashboardProps {
  activeNav: string;
  products: Product[];
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  promotions: Promotion[];
  setPromotions: React.Dispatch<React.SetStateAction<Promotion[]>>;
  stockTransferRequests: StockTransferRequest[];
  orders: Order[];
  customers: Customer[];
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
    color?: string;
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
  displayName?: string;
  onApproveUser?: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onRejectUser?: (userId: string, reason?: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onCreatePromotion?: (payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdatePromotion?: (promotionId: string, payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onRemovePromotion?: (promotionId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateProfile?: (payload: {
    displayName?: string;
    email?: string;
    phone?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
}
export function ManagerDashboard({
  activeNav,
  products,
  complaints,
  setComplaints,
  promotions,
  setPromotions,
  stockTransferRequests,
  orders,
  customers,
  pendingRegistrations,
  monthlySalesData,
  categoryDistribution,
  rdcPerformance,
  topProducts,
  demandForecast,
  displayName = 'Manager',
  onApproveUser,
  onRejectUser,
  onCreatePromotion,
  onUpdatePromotion,
  onRemovePromotion,
  onUpdateProfile,
}: ManagerDashboardProps) {
  const totalSales = monthlySalesData.reduce((sum, m) => sum + m.sales, 0);
  const totalOrders = monthlySalesData.reduce((sum, m) => sum + m.orders, 0);
  const avgOrderValue = totalSales / totalOrders;

  // ─── Page-level state (must live at top level — React rules of hooks) ───
  // Profile
  const [profileName, setProfileName] = useState(displayName);
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirm, setProfileConfirm] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ text: string; ok: boolean } | null>(null);
  // Customer Mgmt
  const [regActionMsg, setRegActionMsg] = useState<Record<string, { text: string; ok: boolean }>>({});
  const [regActing, setRegActing] = useState<Record<string, boolean>>({});
  // Promotions
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [promoForm, setPromoForm] = useState({ id: '', name: '', type: 'percentage', value: '', startDate: '', endDate: '', minOrder: '', description: '' });
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoMsg, setPromoMsg] = useState<{ text: string; ok: boolean } | null>(null);
  // Inventory / Performance
  const [inventoryRdcFilter, setInventoryRdcFilter] = useState('all');
  const [selectedRdc, setSelectedRdc] = useState<string | null>(null);

  // ─── PROFILE ───
  if (activeNav === 'Profile') {
    const handleSaveProfile = async () => {
      if (profilePassword && profilePassword !== profileConfirm) {
        setProfileMsg({ text: 'Passwords do not match.', ok: false });
        return;
      }
      setProfileSaving(true);
      setProfileMsg(null);
      const payload: Record<string, string> = {};
      if (profileName.trim() && profileName.trim() !== displayName) payload.displayName = profileName.trim();
      if (profileEmail.trim()) payload.email = profileEmail.trim();
      if (profilePhone.trim()) payload.phone = profilePhone.trim();
      if (profilePassword) payload.password = profilePassword;
      const r = await onUpdateProfile?.(payload);
      setProfileSaving(false);
      if (r?.ok) {
        setProfileMsg({ text: r.message ?? 'Profile updated successfully.', ok: true });
        setProfilePassword('');
        setProfileConfirm('');
      } else {
        setProfileMsg({ text: r?.error ?? 'Failed to update profile.', ok: false });
      }
    };

    return (
      <div className="max-w-xl">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
          <p className="text-sm text-slate-500 mt-0.5">Update your account information</p>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="h-14 w-14 rounded-full bg-teal-100 flex items-center justify-center">
              <UserIcon className="h-7 w-7 text-teal-600" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">{displayName}</p>
              <p className="text-sm text-slate-500">Manager</p>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Display Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Email Address</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              placeholder="Enter new email"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Phone Number</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
            />
          </div>
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700 mb-3">Change Password</p>
            <div className="space-y-3">
              <input
                type="password"
                value={profilePassword}
                onChange={(e) => setProfilePassword(e.target.value)}
                placeholder="New password"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
              />
              <input
                type="password"
                value={profileConfirm}
                onChange={(e) => setProfileConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
              />
            </div>
          </div>
          {profileMsg && (
            <p className={`text-sm font-medium ${profileMsg.ok ? 'text-emerald-600' : 'text-red-600'}`}>
              {profileMsg.text}
            </p>
          )}
          <button
            onClick={handleSaveProfile}
            disabled={profileSaving}
            className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-60"
          >
            {profileSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </motion.div>
      </div>
    );
  }

  // ─── CUSTOMER MGMT ───
  if (activeNav === 'Customer Mgmt') {
    const handleApprove = async (id: string) => {
      setRegActing((prev) => ({ ...prev, [id]: true }));
      const r = await onApproveUser?.(id);
      setRegActing((prev) => ({ ...prev, [id]: false }));
      setRegActionMsg((prev) => ({ ...prev, [id]: { text: r?.message ?? r?.error ?? (r?.ok ? 'Approved' : 'Failed'), ok: !!r?.ok } }));
    };

    const handleReject = async (id: string) => {
      setRegActing((prev) => ({ ...prev, [id]: true }));
      const r = await onRejectUser?.(id);
      setRegActing((prev) => ({ ...prev, [id]: false }));
      setRegActionMsg((prev) => ({ ...prev, [id]: { text: r?.message ?? r?.error ?? (r?.ok ? 'Rejected' : 'Failed'), ok: !!r?.ok } }));
    };
    const customerColumns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (c) =>
      <div>
            <p className="text-sm font-medium text-slate-900">{c.name}</p>
            <p className="text-xs text-slate-500">{c.email}</p>
          </div>

    },
    {
      key: 'storeName',
      header: 'Store',
      sortable: true
    },
    {
      key: 'location',
      header: 'Location'
    },
    {
      key: 'totalOrders',
      header: 'Orders',
      sortable: true,
      render: (c) => <span className="font-semibold">{c.totalOrders}</span>
    },
    {
      key: 'totalSpent',
      header: 'Total Spent',
      sortable: true,
      render: (c) =>
      <span className="font-semibold">
            ₱{c.totalSpent.toLocaleString()}
          </span>

    }];

    const complaintColumns: Column<Complaint>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (c) =>
      <span className="font-mono text-xs font-semibold text-teal-700">
            {c.id}
          </span>

    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: true
    },
    {
      key: 'subject',
      header: 'Subject',
      sortable: true
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (c) => <StatusBadge status={c.priority} />
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />
    },
    {
      key: 'createdDate',
      header: 'Date',
      sortable: true
    },
    {
      key: 'assignedTo',
      header: 'Assigned To',
      render: (c) =>
      <span className="text-xs text-slate-500">
            {c.assignedTo || 'Unassigned'}
          </span>

    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Customer Management
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage retailers, registrations, and complaints
          </p>
        </div>
        {pendingRegistrations.length > 0 &&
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
          className="bg-amber-50 rounded-xl border border-amber-200 p-5 mb-6">
          
            <h3 className="text-sm font-semibold text-amber-800 mb-3">
              Pending Registrations ({pendingRegistrations.length})
            </h3>
            <div className="space-y-2">
              {pendingRegistrations.map((reg) =>
            <div
              key={reg.id}
              className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-100">
              
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {reg.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {reg.email} • {reg.role} • Submitted:{' '}
                      {reg.submittedDate}
                    </p>
                    {regActionMsg[reg.id] && (
                      <p className={`text-xs mt-0.5 font-medium ${regActionMsg[reg.id].ok ? 'text-emerald-600' : 'text-red-600'}`}>
                        {regActionMsg[reg.id].text}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={!!regActing[reg.id]}
                      onClick={() => handleApprove(reg.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50">
                      <CheckIcon className="h-3 w-3" /> Approve
                    </button>
                    <button
                      disabled={!!regActing[reg.id]}
                      onClick={() => handleReject(reg.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50">
                      <XIcon className="h-3 w-3" /> Reject
                    </button>
                  </div>
                </div>
            )}
            </div>
          </motion.div>
        }
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            All Customers
          </h3>
          <DataTable
            columns={customerColumns}
            data={customers}
            searchPlaceholder="Search customers..." />
          
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <MessageSquareIcon className="h-4 w-4 text-slate-500" /> Customer
            Complaints
          </h3>
          <DataTable
            columns={complaintColumns}
            data={complaints}
            searchPlaceholder="Search complaints..." />
          
        </div>
      </div>);

  }
  // ─── PROMOTIONS ───
  if (activeNav === 'Promotions') {
    const openCreate = () => {
      setPromoForm({ id: '', name: '', type: 'percentage', value: '', startDate: '', endDate: '', minOrder: '', description: '' });
      setPromoMsg(null);
      setShowCreateForm(true);
    };

    const openEdit = (promo: (typeof promotions)[number]) => {
      setPromoForm({ id: promo.id, name: promo.name, type: promo.type, value: String(promo.value), startDate: promo.startDate, endDate: promo.endDate, minOrder: '', description: promo.description ?? '' });
      setPromoMsg(null);
      setShowCreateForm(true);
    };

    const handleSavePromo = async () => {
      setPromoSaving(true);
      setPromoMsg(null);
      const payload = { name: promoForm.name, description: promoForm.description, type: promoForm.type as 'percentage' | 'fixed' | 'bundle', value: Number(promoForm.value), startDate: promoForm.startDate, endDate: promoForm.endDate, minOrder: promoForm.minOrder ? Number(promoForm.minOrder) : undefined };
      const r = promoForm.id ? await onUpdatePromotion?.(promoForm.id, payload) : await onCreatePromotion?.(payload);
      setPromoSaving(false);
      if (r?.ok) {
        setPromoMsg({ text: r.message ?? (promoForm.id ? 'Promotion updated.' : 'Promotion created.'), ok: true });
        setPromoForm({ id: '', name: '', type: 'percentage', value: '', startDate: '', endDate: '', minOrder: '', description: '' });
        setShowCreateForm(false);
      } else {
        setPromoMsg({ text: r?.error ?? 'Failed to save promotion.', ok: false });
      }
    };

    const handleDeletePromo = async (id: string) => {
      if (!confirm('Remove this promotion?')) return;
      const r = await onRemovePromotion?.(id);
      if (!r?.ok) alert(r?.error ?? 'Failed to remove promotion.');
    };

    const activePromos = promotions.filter((p) => p.status === 'active');
    const scheduledPromos = promotions.filter((p) => p.status === 'scheduled');
    const expiredPromos = promotions.filter((p) => p.status === 'expired');
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Promotions & Discounts
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Create and manage promotional campaigns
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
            
            <PlusIcon className="h-4 w-4" /> Create Promotion
          </button>
        </div>
        {showCreateForm &&
        <motion.div
          initial={{
            opacity: 0,
            y: -8
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-6">
          
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              {promoForm.id ? 'Edit Promotion' : 'New Promotion'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Promotion Name
                </label>
                <input
                type="text"
                value={promoForm.name}
                onChange={(e) => setPromoForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Summer Sale"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Type
                </label>
                <select
                value={promoForm.type}
                onChange={(e) => setPromoForm((f) => ({ ...f, type: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                  <option value="percentage">Percentage Discount</option>
                  <option value="fixed">Fixed Amount Off</option>
                  <option value="bundle">Bundle Deal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Value
                </label>
                <input
                type="number"
                value={promoForm.value}
                onChange={(e) => setPromoForm((f) => ({ ...f, value: e.target.value }))}
                placeholder="e.g. 10"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Min. Order Quantity
                </label>
                <input
                type="number"
                value={promoForm.minOrder}
                onChange={(e) => setPromoForm((f) => ({ ...f, minOrder: e.target.value }))}
                placeholder="e.g. 12"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Start Date
                </label>
                <input
                type="date"
                value={promoForm.startDate}
                onChange={(e) => setPromoForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  End Date
                </label>
                <input
                type="date"
                value={promoForm.endDate}
                onChange={(e) => setPromoForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Description
                </label>
                <textarea
                rows={2}
                value={promoForm.description}
                onChange={(e) => setPromoForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Describe the promotion..."
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 resize-none" />
              
              </div>
            </div>
            {promoMsg && (
              <p className={`text-sm font-medium mt-2 ${promoMsg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{promoMsg.text}</p>
            )}
            <div className="flex gap-2 mt-4">
              <button
              disabled={promoSaving}
              onClick={handleSavePromo}
              className="px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-60">
                {promoSaving ? 'Saving…' : promoForm.id ? 'Update Promotion' : 'Create Promotion'}
              </button>
              <button
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
              
                Cancel
              </button>
            </div>
          </motion.div>
        }
        <div className="space-y-6">
          {activePromos.length > 0 &&
          <div>
              <h3 className="text-sm font-semibold text-emerald-700 mb-3">
                Active ({activePromos.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activePromos.map((promo, i) =>
              <motion.div
                key={promo.id}
                initial={{
                  opacity: 0,
                  y: 12
                }}
                animate={{
                  opacity: 1,
                  y: 0
                }}
                transition={{
                  duration: 0.3,
                  delay: i * 0.06
                }}
                className="bg-white rounded-xl border border-emerald-200 shadow-sm p-5">
                
                    <div className="flex items-center justify-between mb-2">
                      <StatusBadge status={promo.status} />
                      <StatusBadge status={promo.type} />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 mt-2">
                      {promo.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      {promo.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-teal-700">
                        {promo.type === 'percentage' ?
                    `${promo.value}%` :
                    `₱${promo.value}`}
                      </span>
                      <span className="text-xs text-slate-500">
                        {promo.startDate} — {promo.endDate}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => openEdit(promo)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePromo(promo.id)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                        Deactivate
                      </button>
                    </div>
                  </motion.div>
              )}
              </div>
            </div>
          }
          {scheduledPromos.length > 0 &&
          <div>
              <h3 className="text-sm font-semibold text-blue-700 mb-3">
                Scheduled ({scheduledPromos.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scheduledPromos.map((promo, i) =>
              <motion.div
                key={promo.id}
                initial={{
                  opacity: 0,
                  y: 12
                }}
                animate={{
                  opacity: 1,
                  y: 0
                }}
                transition={{
                  duration: 0.3,
                  delay: i * 0.06
                }}
                className="bg-white rounded-xl border border-blue-200 shadow-sm p-5">
                
                    <div className="flex items-center justify-between mb-2">
                      <StatusBadge status={promo.status} />
                      <StatusBadge status={promo.type} />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 mt-2">
                      {promo.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      {promo.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-blue-700">
                        {promo.type === 'percentage' ?
                    `${promo.value}%` :
                    `₱${promo.value}`}
                      </span>
                      <span className="text-xs text-slate-500">
                        Starts: {promo.startDate}
                      </span>
                    </div>
                  </motion.div>
              )}
              </div>
            </div>
          }
          {expiredPromos.length > 0 &&
          <div>
              <h3 className="text-sm font-semibold text-slate-500 mb-3">
                Expired ({expiredPromos.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {expiredPromos.map((promo) =>
              <div
                key={promo.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 opacity-60">
                
                    <StatusBadge status={promo.status} />
                    <h4 className="text-sm font-semibold text-slate-900 mt-2">
                      {promo.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Ended: {promo.endDate}
                    </p>
                  </div>
              )}
              </div>
            </div>
          }
        </div>
      </div>);

  }
  // ─── SUPPLY CHAIN ───
  if (activeNav === 'Supply Chain') {
    const transferColumns: Column<StockTransferRequest>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (t) =>
      <span className="font-mono text-xs font-semibold text-teal-700">
            {t.id}
          </span>

    },
    {
      key: 'fromRdc',
      header: 'From',
      sortable: true
    },
    {
      key: 'toRdc',
      header: 'To',
      sortable: true
    },
    {
      key: 'productName',
      header: 'Product',
      sortable: true
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (t) => <span className="font-semibold">{t.quantity}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />
    },
    {
      key: 'requestedDate',
      header: 'Requested',
      sortable: true
    },
    {
      key: 'requestedBy',
      header: 'By',
      render: (t) =>
      <span className="text-xs text-slate-500">{t.requestedBy}</span>

    }];

    const lowStockAcrossRdcs = products.filter(
      (p) => p.stock - p.reservedStock < 700
    );
    const rdcStockData = rdcPerformance.map((rdc) => ({
      name: rdc.name,
      stock: Math.round(rdc.sales / 10)
    }));
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Supply Chain Monitoring
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Island-wide stock overview and transfer tracking
          </p>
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
              duration: 0.4
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Stock Levels by RDC
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={rdcStockData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }} />
                
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{
                    fontSize: 11,
                    fill: '#64748b'
                  }}
                  width={90} />
                
                <Tooltip />
                <Bar
                  dataKey="stock"
                  fill="#0d9488"
                  radius={[0, 4, 4, 0]}
                  name="Stock Units" />
                
              </BarChart>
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
              delay: 0.1
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Demand Forecast
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={demandForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }} />
                
                <YAxis
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  tickFormatter={(v) => `₱${(v / 1000000).toFixed(1)}M`} />
                
                <Tooltip
                  formatter={(value: number) => [
                  `₱${value.toLocaleString()}`,
                  '']
                  } />
                
                <Line
                  type="monotone"
                  dataKey="projected"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                  dot={{
                    fill: '#0d9488',
                    r: 4
                  }}
                  name="Projected" />
                
                <Line
                  type="monotone"
                  dataKey="current"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{
                    fill: '#0ea5e9',
                    r: 4
                  }}
                  name="Current" />
                
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
        {lowStockAcrossRdcs.length > 0 &&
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
          className="bg-amber-50 rounded-xl border border-amber-200 p-5 mb-6">
          
            <h3 className="text-sm font-semibold text-amber-800 mb-3 flex items-center gap-2">
              <AlertTriangleIcon className="h-4 w-4" /> Low Stock Alerts Across
              RDCs
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {lowStockAcrossRdcs.map((p) =>
            <div
              key={p.id}
              className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-100">
              
                  <div>
                    <p className="text-xs font-medium text-slate-900">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {p.rdcLocation}
                    </p>
                  </div>
                  <span
                className={`text-xs font-bold ${p.stock - p.reservedStock < 100 ? 'text-red-600' : 'text-amber-600'}`}>
                
                    {(p.stock - p.reservedStock).toLocaleString()}
                  </span>
                </div>
            )}
            </div>
          </motion.div>
        }
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Stock Transfer Requests
          </h3>
          <DataTable
            columns={transferColumns}
            data={stockTransferRequests}
            searchPlaceholder="Search transfers..." />
          
        </div>
      </div>);

  }
  // ─── ANALYTICS ───
  if (activeNav === 'Analytics') {
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Analytics</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Detailed business analytics and insights
          </p>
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
              duration: 0.4
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Sales vs Target (6 Months)
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlySalesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }} />
                
                <YAxis
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  tickFormatter={(v) => `₱${(v / 1000000).toFixed(1)}M`} />
                
                <Tooltip
                  formatter={(value: number) => [
                  `₱${value.toLocaleString()}`,
                  '']
                  } />
                
                <Bar
                  dataKey="sales"
                  fill="#0d9488"
                  radius={[4, 4, 0, 0]}
                  name="Sales" />
                
                <Bar
                  dataKey="target"
                  fill="#e2e8f0"
                  radius={[4, 4, 0, 0]}
                  name="Target" />
                
              </BarChart>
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
              delay: 0.1
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Sales by Category
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value">
                  
                  {categoryDistribution.map((entry, index) =>
                  <Cell key={`cell-${index}`} fill={entry.color} />
                  )}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value}%`, '']} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) =>
                  <span className="text-xs text-slate-600">{value}</span>
                  } />
                
              </PieChart>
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
              Order Volume & Delivery Efficiency
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlySalesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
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
                <Line
                  type="monotone"
                  dataKey="orders"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{
                    fill: '#0d9488',
                    r: 4
                  }}
                  name="Orders" />
                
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
              delay: 0.3
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              RDC Performance
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={rdcPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  tickFormatter={(v) => `₱${(v / 1000000).toFixed(1)}M`} />
                
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{
                    fontSize: 11,
                    fill: '#64748b'
                  }}
                  width={90} />
                
                <Tooltip
                  formatter={(value: number) => [
                  `₱${value.toLocaleString()}`,
                  'Sales']
                  } />
                
                <Bar dataKey="sales" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </div>);

  }
  // ─── SALES REPORTS ───
  if (activeNav === 'Sales Reports') {
    const orderColumns: Column<(typeof orders)[0]>[] = [
    {
      key: 'id',
      header: 'Order ID',
      sortable: true,
      render: (o) =>
      <span className="font-mono text-xs font-semibold text-teal-700">
            {o.id}
          </span>

    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: true
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true
    },
    {
      key: 'total',
      header: 'Total',
      sortable: true,
      render: (o) =>
      <span className="font-semibold">₱{o.total.toLocaleString()}</span>

    },
    {
      key: 'rdcSource',
      header: 'RDC Source'
    },
    {
      key: 'status',
      header: 'Status',
      render: (o) => <StatusBadge status={o.status} />
    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Sales Reports</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Comprehensive sales data and order reports
          </p>
        </div>
        <DataTable
          columns={orderColumns}
          data={orders}
          searchPlaceholder="Search orders..." />
        
      </div>);

  }
  // ─── INVENTORY REPORTS ───
  if (activeNav === 'Inventory Reports' || activeNav === 'Inventory Management') {
    const invColumns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (p) =>
      <div>
            <p className="text-sm font-medium text-slate-900">{p.name}</p>
            <p className="text-xs text-slate-500">{p.category}</p>
          </div>

    },
    {
      key: 'stock',
      header: 'Stock',
      sortable: true,
      render: (p) =>
      <span className="font-semibold">{p.stock.toLocaleString()}</span>

    },
    {
      key: 'price',
      header: 'Unit Price',
      render: (p) => <span>₱{p.price.toFixed(2)}</span>
    },
    {
      key: 'value',
      header: 'Total Value',
      sortable: true,
      render: (p) =>
      <span className="font-medium">
            ₱{(p.stock * p.price).toLocaleString()}
          </span>

    },
    {
      key: 'rdcLocation',
      header: 'RDC'
    }];

    const rdcOptions = [
    {
      id: 'all',
      label: 'All RDCs'
    },
    {
      id: 'Metro Manila RDC',
      label: 'Metro Manila'
    },
    {
      id: 'Cebu RDC',
      label: 'Cebu'
    },
    {
      id: 'Davao RDC',
      label: 'Davao'
    },
    {
      id: 'Iloilo RDC',
      label: 'Iloilo'
    },
    {
      id: 'Cagayan de Oro RDC',
      label: 'Cagayan de Oro'
    }];

    const filteredProducts =
    inventoryRdcFilter === 'all' ?
    products :
    products.filter((p) => p.rdcLocation === inventoryRdcFilter);
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Inventory Reports
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Stock levels and inventory valuation
            </p>
          </div>
          <div className="text-sm text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-2">
            Total:{' '}
            <span className="font-bold text-slate-900">
              {filteredProducts.length}
            </span>{' '}
            products
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {rdcOptions.map((opt) =>
          <button
            key={opt.id}
            onClick={() => setInventoryRdcFilter(opt.id)}
            className={`px-4 py-2 text-xs font-medium rounded-full transition-colors ${inventoryRdcFilter === opt.id ? 'bg-teal-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            
              {opt.label}
            </button>
          )}
        </div>

        <DataTable
          columns={invColumns}
          data={filteredProducts}
          searchPlaceholder="Search products..." />
        
      </div>);

  }
  // ─── PERFORMANCE ───
  if (activeNav === 'Performance') {
    const getDeliverySpeedData = (rdcName: string) => {
      const base = rdcName.length;
      return [
      {
        name: 'Same Day',
        orders: 40 + base * 2
      },
      {
        name: 'Next Day',
        orders: 85 + base * 3
      },
      {
        name: '2-3 Days',
        orders: 45 - base
      },
      {
        name: '4-5 Days',
        orders: 15 + base
      },
      {
        name: '5+ Days',
        orders: 5
      }];

    };
    const getRdcMetrics = (rdcName: string) => {
      const base = rdcName.length;
      return {
        onTimeRate: 88 + base % 8,
        satisfaction: (4.2 + base % 6 * 0.1).toFixed(1),
        returnRate: (1.2 + base % 4 * 0.5).toFixed(1)
      };
    };
    const selectedRdcOrders = selectedRdc ?
    orders.filter(
      (o) =>
      o.rdcSource === `${selectedRdc} RDC` ||
      o.rdcSource === selectedRdc ||
      selectedRdc === 'CDO' && o.rdcSource === 'Cagayan de Oro RDC'
    ) :
    [];
    const selectedRdcAvgOrderValue =
    selectedRdcOrders.length > 0 ?
    selectedRdcOrders.reduce((sum, o) => sum + o.total, 0) /
    selectedRdcOrders.length :
    0;
    const orderColumns: Column<(typeof orders)[0]>[] = [
    {
      key: 'id',
      header: 'Order ID',
      sortable: true,
      render: (o) =>
      <span className="font-mono text-xs font-semibold text-teal-700">
            {o.id}
          </span>

    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: true
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true
    },
    {
      key: 'total',
      header: 'Total',
      sortable: true,
      render: (o) =>
      <span className="font-semibold">₱{o.total.toLocaleString()}</span>

    },
    {
      key: 'status',
      header: 'Status',
      render: (o) => <StatusBadge status={o.status} />
    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Performance Metrics
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Regional distribution center performance
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {rdcPerformance.map((rdc, i) =>
          <motion.div
            key={rdc.name}
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.3,
              delay: i * 0.08
            }}
            onClick={() =>
            setSelectedRdc(selectedRdc === rdc.name ? null : rdc.name)
            }
            className={`bg-white rounded-xl border shadow-sm p-5 cursor-pointer transition-all ${selectedRdc === rdc.name ? 'border-teal-500 ring-1 ring-teal-500' : 'border-slate-200 hover:border-teal-300'}`}>
            
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  {rdc.name} RDC
                </h4>
                {selectedRdc === rdc.name &&
              <span className="h-2 w-2 rounded-full bg-teal-500"></span>
              }
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Sales</span>
                  <span className="text-sm font-semibold text-slate-900">
                    ₱{(rdc.sales / 1000000).toFixed(1)}M
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Orders</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {rdc.orders}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500">Efficiency</span>
                    <span className="text-xs font-semibold text-teal-700">
                      {rdc.efficiency}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                    className="h-full bg-teal-500 rounded-full transition-all duration-700"
                    style={{
                      width: `${rdc.efficiency}%`
                    }} />
                  
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {selectedRdc &&
        <motion.div
          initial={{
            opacity: 0,
            height: 0
          }}
          animate={{
            opacity: 1,
            height: 'auto'
          }}
          className="mb-6 space-y-6 overflow-hidden">
          
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {selectedRdc} RDC Details
              </h3>
              <button
              onClick={() => setSelectedRdc(null)}
              className="text-sm text-slate-500 hover:text-slate-700">
              
                Close Details
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 mb-1">Avg Order Value</p>
                <p className="text-xl font-bold text-slate-900">
                  ₱{Math.round(selectedRdcAvgOrderValue).toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 mb-1">On-Time Delivery</p>
                <p className="text-xl font-bold text-emerald-600">
                  {getRdcMetrics(selectedRdc).onTimeRate}%
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 mb-1">
                  Customer Satisfaction
                </p>
                <p className="text-xl font-bold text-blue-600">
                  {getRdcMetrics(selectedRdc).satisfaction} / 5.0
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 mb-1">Return Rate</p>
                <p className="text-xl font-bold text-amber-600">
                  {getRdcMetrics(selectedRdc).returnRate}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h4 className="text-sm font-semibold text-slate-900 mb-4">
                  Order Confirmed Details
                </h4>
                <DataTable
                columns={orderColumns}
                data={selectedRdcOrders}
                searchPlaceholder="Search orders..." />
              
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h4 className="text-sm font-semibold text-slate-900 mb-4">
                  Delivery Speed Distribution
                </h4>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                  data={getDeliverySpeedData(selectedRdc)}
                  layout="vertical"
                  margin={{
                    left: 10,
                    right: 10,
                    top: 0,
                    bottom: 0
                  }}>
                  
                    <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    horizontal={true}
                    vertical={false} />
                  
                    <XAxis
                    type="number"
                    tick={{
                      fontSize: 12,
                      fill: '#64748b'
                    }} />
                  
                    <YAxis
                    type="category"
                    dataKey="name"
                    tick={{
                      fontSize: 11,
                      fill: '#64748b'
                    }}
                    width={70} />
                  
                    <Tooltip
                    cursor={{
                      fill: '#f8fafc'
                    }} />
                  
                    <Bar
                    dataKey="orders"
                    fill="#0ea5e9"
                    radius={[0, 4, 4, 0]}
                    name="Orders" />
                  
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        }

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
          
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Top Selling Products
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {topProducts.map((product, i) =>
            <div
              key={product.name}
              className="px-5 py-3.5 flex items-center justify-between">
              
                <div className="flex items-center gap-3">
                  <span className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(product.units ?? 0).toLocaleString()} units sold
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  ₱{product.revenue.toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </div>);

  }
  // ─── DASHBOARD ───
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Executive Dashboard
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Organization-wide performance overview
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard
          title="Total Revenue"
          value={`₱${(totalSales / 1000000).toFixed(1)}M`}
          change="+18.2%"
          trend="up"
          icon={DollarSignIcon}
          color="teal"
          index={0} />
        
        <KPICard
          title="Total Orders"
          value={totalOrders.toLocaleString()}
          change="+12.5%"
          trend="up"
          icon={ShoppingCartIcon}
          color="blue"
          index={1} />
        
        <KPICard
          title="Avg Order Value"
          value={`₱${Math.round(avgOrderValue).toLocaleString()}`}
          change="+5.1%"
          trend="up"
          icon={TrendingUpIcon}
          color="violet"
          index={2} />
        
        <KPICard
          title="Active Products"
          value={`${products.length}`}
          icon={PackageIcon}
          color="emerald"
          index={3} />
        
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
          className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Revenue Trend
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthlySalesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="month"
                tick={{
                  fontSize: 12,
                  fill: '#64748b'
                }} />
              
              <YAxis
                tick={{
                  fontSize: 12,
                  fill: '#64748b'
                }}
                tickFormatter={(v) => `₱${(v / 1000000).toFixed(1)}M`} />
              
              <Tooltip
                formatter={(value: number) => [
                `₱${value.toLocaleString()}`,
                'Revenue']
                } />
              
              <Line
                type="monotone"
                dataKey="sales"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={{
                  fill: '#0d9488',
                  r: 4
                }} />
              
              <Line
                type="monotone"
                dataKey="target"
                stroke="#cbd5e1"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false} />
              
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
            delay: 0.4
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm">
          
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Top Products
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {topProducts.slice(0, 5).map((product, i) =>
            <div
              key={product.name}
              className="px-5 py-3 flex items-center justify-between">
              
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold text-slate-400 w-4">
                    {i + 1}
                  </span>
                  <p className="text-xs font-medium text-slate-900">
                    {product.name}
                  </p>
                </div>
                <span className="text-xs font-semibold text-teal-700">
                  ₱{(product.revenue / 1000).toFixed(0)}K
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>);

}