import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KPICard } from '../components/shared/KPICard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable, type Column } from '../components/shared/DataTable';
import { MapView } from '../components/warehouse/MapView';
import { TrackingPanel } from '../components/warehouse/TrackingPanel';
import { RouteOptimizationModal } from '../components/logistics/RouteOptimizationModal';
import { type RouteOptimizationResult } from '../hooks/useAppState';
import { type Order, type OrderStatus, type Driver, type DeliverySchedule, type DeliveryProof, type Vehicle, type Notification } from '../types/domain';
import { TruckIcon, ClockIcon, CheckCircleIcon, AlertTriangleIcon, MapPinIcon, CalendarIcon, UsersIcon, NavigationIcon, BellIcon, PenToolIcon, CameraIcon, UploadIcon, CheckIcon, XIcon, PackageIcon, ActivityIcon, RouteIcon, SearchIcon, FilterIcon, ArrowRightIcon, PhoneIcon, MailIcon, RefreshCwIcon, ChevronRightIcon, ZapIcon, ShieldCheckIcon, FileTextIcon, UserIcon, EyeIcon, BarChart3Icon, GaugeIcon } from 'lucide-react';
interface LogisticsDashboardProps {
  activeNav: string;
  orders: Order[];
  liveDrivers: Driver[];
  vehicles: Vehicle[];
  updateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  assignDriverToOrder: (orderId: string, driverId: string) => boolean;
  updateDriverStatus: (driverId: string, status: Driver['status']) => void;
  liveDeliverySchedules: DeliverySchedule[];
  updateDeliveryStatus: (deliveryId: string, status: DeliverySchedule['status']) => void;
  reportDelay: (deliveryId: string, reason: string, newEta: string) => void;
  reassignDeliveryDriver: (deliveryId: string, newDriverId: string) => void;
  liveDeliveryProofs: DeliveryProof[];
  collectPodSignature: (podId: string) => void;
  uploadPodPhoto: (podId: string) => void;
  completePod: (podId: string) => void;
  optimizedRouteIds: string[];
  markRouteOptimized: (routeId: string) => void;
  markAllRoutesOptimized: (routeIds: string[]) => void;
  optimizeRoutes: (routeIds?: string[]) => Promise<RouteOptimizationResult[]>;
  applyRouteOptimization: (routeIds: string[]) => Promise<boolean>;
  notifications?: Notification[];
  unreadCount?: number;
  markAsRead?: (id: string) => void;
  markAllAsRead?: () => void;
  updateProfile?: (payload: { displayName?: string; email?: string; phone?: string; password?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  displayName?: string;
}

function minutesUntilEta(etaValue: string): number {
  const parsed = Date.parse(etaValue.replace(' ', 'T'));
  if (Number.isNaN(parsed)) {
    return 45;
  }
  const mins = Math.round((parsed - Date.now()) / 60000);
  return Math.max(0, mins);
}

function routeDistance(delivery: DeliverySchedule): number {
  const etaMins = minutesUntilEta(delivery.estimatedArrival);
  return Number(Math.max(3, etaMins / 3.5).toFixed(1));
}

function routeDuration(delivery: DeliverySchedule): number {
  return Math.max(15, minutesUntilEta(delivery.estimatedArrival));
}

function routeEfficiency(delivery: DeliverySchedule): number {
  const etaMins = minutesUntilEta(delivery.estimatedArrival);
  const delayedPenalty = delivery.status === 'delayed' ? 18 : 0;
  const progressPenalty = delivery.status === 'in-progress' ? 0 : 6;
  const etaPenalty = Math.min(20, Math.floor(etaMins / 12));
  return Math.max(62, 100 - delayedPenalty - progressPenalty - etaPenalty);
}

function trackingSnapshot(delivery: DeliverySchedule) {
  const delivered = delivery.status === 'completed';
  if (delivered) {
    return { driverIndex: 10, distance: 0, etaMins: 0, delivered: true };
  }

  const etaMins = routeDuration(delivery);
  const distance = routeDistance(delivery);
  const remainingSteps = Math.max(0, Math.min(10, Math.round(distance / 1.2)));
  return {
    driverIndex: 10 - remainingSteps,
    distance,
    etaMins,
    delivered: false
  };
}
export function LogisticsDashboard({
  activeNav,
  orders,
  liveDrivers,
  vehicles,
  updateOrderStatus,
  assignDriverToOrder,
  updateDriverStatus,
  liveDeliverySchedules,
  updateDeliveryStatus,
  reportDelay,
  reassignDeliveryDriver,
  liveDeliveryProofs,
  collectPodSignature,
  uploadPodPhoto,
  completePod,
  optimizedRouteIds,
  markRouteOptimized,
  markAllRoutesOptimized,
  optimizeRoutes,
  applyRouteOptimization,
  notifications = [],
  unreadCount = 0,
  markAsRead,
  markAllAsRead,
  updateProfile,
  displayName = 'Logistics Staff'
}: LogisticsDashboardProps) {
  // Shared state
  const [delayReason, setDelayReason] = useState('');
  const [selectedDeliveryForDelay, setSelectedDeliveryForDelay] = useState('');
  const [newEta, setNewEta] = useState('');
  const [reassignDriverId, setReassignDriverId] = useState('');
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [signaturePodId, setSignaturePodId] = useState<string | null>(null);
  const [trackingDeliveryId, setTrackingDeliveryId] = useState<string | null>(null);
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('all');
  const [scheduleZoneFilter, setScheduleZoneFilter] = useState('all');
  const [delayReportSuccess, setDelayReportSuccess] = useState(false);
  const [podSuccessId, setPodSuccessId] = useState<string | null>(null);
  // Route optimization state
  const [optimizationModalOpen, setOptimizationModalOpen] = useState(false);
  const [optimizationMode, setOptimizationMode] = useState<'single' | 'all'>('all');
  const [selectedRouteForOptimization, setSelectedRouteForOptimization] = useState<string | undefined>(undefined);
  // Profile state
  const [profileName, setProfileName] = useState(displayName);
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirm, setProfileConfirm] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ text: string; ok: boolean } | null>(null);
  // Derived metrics
  const activeDeliveries = liveDeliverySchedules.filter((d) => d.status === 'in-progress').length;
  const scheduledDeliveries = liveDeliverySchedules.filter((d) => d.status === 'scheduled').length;
  const completedDeliveries = liveDeliverySchedules.filter((d) => d.status === 'completed').length;
  const delayedDeliveries = liveDeliverySchedules.filter((d) => d.status === 'delayed').length;
  const availableDrivers = liveDrivers.filter((d) => d.status === 'available');
  const busyDrivers = liveDrivers.filter((d) => d.status === 'on-delivery');
  // Zone extraction helper
  const getZone = (route: string) => {
    const parts = route.split('â†’');
    return parts[0]?.trim().replace(' RDC', '') || 'Unknown';
  };
  const allZones = [...new Set(liveDeliverySchedules.map((d) => getZone(d.route)))];
  // Clear success messages after timeout
  useEffect(() => {
    if (delayReportSuccess) {
      const t = setTimeout(() => setDelayReportSuccess(false), 3000);
      return () => clearTimeout(t);
    }
  }, [delayReportSuccess]);
  useEffect(() => {
    if (podSuccessId) {
      const t = setTimeout(() => setPodSuccessId(null), 2500);
      return () => clearTimeout(t);
    }
  }, [podSuccessId]);
  const handleReportDelay = () => {
    if (!selectedDeliveryForDelay || !delayReason) return;
    reportDelay(selectedDeliveryForDelay, delayReason, newEta || '');
    if (reassignDriverId) {
      reassignDeliveryDriver(selectedDeliveryForDelay, reassignDriverId);
    }
    setDelayReportSuccess(true);
    setSelectedDeliveryForDelay('');
    setDelayReason('');
    setNewEta('');
    setReassignDriverId('');
  };
  // â”€â”€â”€ DELAY MANAGEMENT â”€â”€â”€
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
      const r = await updateProfile?.(payload);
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
            <div className="h-14 w-14 rounded-full bg-cyan-100 flex items-center justify-center">
              <UserIcon className="h-7 w-7 text-cyan-600" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">{displayName}</p>
              <p className="text-sm text-slate-500">Logistics Officer</p>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Display Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              placeholder="Enter new email"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Phone</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400"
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
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400"
              />
              <input
                type="password"
                value={profileConfirm}
                onChange={(e) => setProfileConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400"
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
            className="w-full py-2.5 bg-cyan-600 text-white text-sm font-medium rounded-lg hover:bg-cyan-700 transition-colors disabled:opacity-60"
          >
            {profileSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </motion.div>
      </div>
    );
  }

  if (activeNav === 'Delay Management') {
    const delayed = liveDeliverySchedules.filter((d) => d.status === 'delayed');
    const atRisk = liveDeliverySchedules.filter((d) => d.status === 'in-progress');
    const delayReasons = ['Heavy traffic', 'Vehicle breakdown', 'Bad weather', 'Road closure', 'Driver unavailable', 'Customer not available', 'Other'];
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Delay Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Report, manage, and resolve delivery delays in real time
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard title="Currently Delayed" value={`${delayed.length}`} icon={AlertTriangleIcon} color="red" index={0} />
          <KPICard title="In Progress (At Risk)" value={`${atRisk.length}`} icon={ClockIcon} color="amber" index={1} />
          <KPICard title="Available for Reassign" value={`${availableDrivers.length}`} icon={UsersIcon} color="emerald" index={2} />
          <KPICard title="Resolved Today" value="3" change="+2" trend="up" icon={CheckCircleIcon} color="teal" index={3} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Report Delay Form */}
          <motion.div initial={{
          opacity: 0,
          y: 16
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.4
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <AlertTriangleIcon className="h-4 w-4 text-amber-500" />
              Report a Delay
            </h3>

            <AnimatePresence>
              {delayReportSuccess && <motion.div initial={{
              opacity: 0,
              y: -8
            }} animate={{
              opacity: 1,
              y: 0
            }} exit={{
              opacity: 0,
              y: -8
            }} className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-medium text-emerald-700">
                    Delay reported and customer notified successfully
                  </span>
                </motion.div>}
            </AnimatePresence>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Select Delivery
                </label>
                <select value={selectedDeliveryForDelay} onChange={(e) => setSelectedDeliveryForDelay(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                  <option value="">Choose delivery...</option>
                  {liveDeliverySchedules.filter((d) => d.status === 'in-progress' || d.status === 'scheduled').map((d) => <option key={d.id} value={d.id}>
                        {d.id} â€” {d.customerName}
                      </option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Delay Reason
                </label>
                <select value={delayReason} onChange={(e) => setDelayReason(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                  <option value="">Select reason...</option>
                  {delayReasons.map((r) => <option key={r} value={r}>
                      {r}
                    </option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Updated ETA
                </label>
                <input type="datetime-local" value={newEta} onChange={(e) => setNewEta(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Reassign Driver (Optional)
                </label>
                <select value={reassignDriverId} onChange={(e) => setReassignDriverId(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                  <option value="">Keep current driver</option>
                  {availableDrivers.map((d) => <option key={d.id} value={d.id}>
                      {d.name} â€” {d.currentLocation}
                    </option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={handleReportDelay} disabled={!selectedDeliveryForDelay || !delayReason} className="flex-1 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  Report Delay
                </button>
                <button onClick={() => {
                if (selectedDeliveryForDelay) {
                  handleReportDelay();
                }
              }} disabled={!selectedDeliveryForDelay || !delayReason} className="flex-1 py-2.5 bg-amber-50 text-amber-700 text-sm font-medium rounded-lg hover:bg-amber-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5">
                  <BellIcon className="h-3.5 w-3.5" />
                  Notify & Report
                </button>
              </div>
            </div>
          </motion.div>

          {/* Delayed Deliveries */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              Currently Delayed
              <span className="px-2 py-0.5 text-xs font-bold bg-red-100 text-red-700 rounded-full">
                {delayed.length}
              </span>
            </h3>
            {delayed.length === 0 ? <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} className="bg-white rounded-xl border border-emerald-200 shadow-sm p-12 text-center">
                <CheckCircleIcon className="h-12 w-12 text-emerald-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-emerald-700">
                  All deliveries on schedule!
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  No delays to report
                </p>
              </motion.div> : delayed.map((delivery, i) => <motion.div key={delivery.id} initial={{
            opacity: 0,
            x: 16
          }} animate={{
            opacity: 1,
            x: 0
          }} transition={{
            duration: 0.3,
            delay: i * 0.06
          }} className="bg-white rounded-xl border border-red-200 shadow-sm p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
                        <AlertTriangleIcon className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-semibold text-teal-700">
                            {delivery.id}
                          </span>
                          <StatusBadge status="delayed" />
                        </div>
                        <p className="text-xs text-slate-500">
                          {delivery.customerName} â€¢ {delivery.destination}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => {
                  setSelectedDeliveryForDelay(delivery.id);
                  window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                  });
                }} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        Update
                      </button>
                      <button onClick={() => updateDeliveryStatus(delivery.id, 'in-progress')} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors">
                        Resolve
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-2.5 rounded-lg bg-slate-50">
                      <p className="text-[10px] text-slate-500 uppercase font-medium">
                        Driver
                      </p>
                      <p className="text-xs font-medium text-slate-900">
                        {delivery.driverName}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50">
                      <p className="text-[10px] text-slate-500 uppercase font-medium">
                        ETA
                      </p>
                      <p className="text-xs font-medium text-slate-900">
                        {delivery.estimatedArrival}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-red-50">
                      <p className="text-[10px] text-red-500 uppercase font-medium">
                        Status
                      </p>
                      <p className="text-xs font-medium text-red-700">
                        Requires attention
                      </p>
                    </div>
                  </div>
                </motion.div>)}
          </div>
        </div>
      </div>;
  }
  // â”€â”€â”€ PROOF OF DELIVERY â”€â”€â”€
  if (activeNav === 'Proof of Delivery') {
    const pendingPods = liveDeliveryProofs.filter((p) => !p.signatureCollected || !p.photoUploaded);
    const completedPods = liveDeliveryProofs.filter((p) => p.signatureCollected && p.photoUploaded);
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Proof of Delivery
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Collect signatures, photos, and confirm delivery completion
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard title="Pending Collection" value={`${pendingPods.length}`} icon={CameraIcon} color="amber" index={0} />
          <KPICard title="Signatures Collected" value={`${liveDeliveryProofs.filter((p) => p.signatureCollected).length}`} icon={PenToolIcon} color="blue" index={1} />
          <KPICard title="Photos Uploaded" value={`${liveDeliveryProofs.filter((p) => p.photoUploaded).length}`} icon={UploadIcon} color="violet" index={2} />
          <KPICard title="Fully Completed" value={`${completedPods.length}`} change="+1" trend="up" icon={ShieldCheckIcon} color="emerald" index={3} />
        </div>

        {/* Pending PODs */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            Pending Collection
            <span className="px-2 py-0.5 text-xs font-bold bg-amber-100 text-amber-700 rounded-full">
              {pendingPods.length}
            </span>
          </h3>
          {pendingPods.length === 0 ? <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-12 text-center">
              <ShieldCheckIcon className="h-12 w-12 text-emerald-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-emerald-700">
                All proofs collected!
              </p>
            </div> : <div className="space-y-3">
              {pendingPods.map((pod, i) => <motion.div key={pod.id} initial={{
            opacity: 0,
            y: 12
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            duration: 0.3,
            delay: i * 0.06
          }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <AnimatePresence>
                    {podSuccessId === pod.id && <motion.div initial={{
                opacity: 0,
                height: 0
              }} animate={{
                opacity: 1,
                height: 'auto'
              }} exit={{
                opacity: 0,
                height: 0
              }} className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                        <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                        <span className="text-xs font-medium text-emerald-700">
                          Updated successfully
                        </span>
                      </motion.div>}
                  </AnimatePresence>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                        <CameraIcon className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-semibold text-teal-700">
                            {pod.deliveryId}
                          </span>
                          <span className="font-mono text-xs text-slate-500">
                            ({pod.orderId})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Driver: {pod.driverName} â€¢ Recipient:{' '}
                          {pod.recipientName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 rounded-full ${pod.signatureCollected ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        <span className="text-xs text-slate-500">
                          Signature
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 rounded-full ${pod.photoUploaded ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        <span className="text-xs text-slate-500">Photo</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4 flex-wrap">
                    {!pod.signatureCollected && <button onClick={() => {
                setSignaturePodId(pod.id);
                setSignatureModalOpen(true);
              }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                        <PenToolIcon className="h-3.5 w-3.5" />
                        Collect Signature
                      </button>}
                    {!pod.photoUploaded && <button onClick={() => {
                uploadPodPhoto(pod.id);
                setPodSuccessId(pod.id);
              }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors">
                        <UploadIcon className="h-3.5 w-3.5" />
                        Upload Photo
                      </button>}
                    {pod.signatureCollected && pod.photoUploaded && <button onClick={() => {
                completePod(pod.id);
                setPodSuccessId(pod.id);
              }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                        <CheckIcon className="h-3.5 w-3.5" />
                        Mark Complete
                      </button>}
                  </div>
                </motion.div>)}
            </div>}
        </div>

        {/* Completed PODs */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            Completed
            <span className="px-2 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-700 rounded-full">
              {completedPods.length}
            </span>
          </h3>
          {completedPods.length === 0 ? <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
              <p className="text-sm text-slate-500">No completed PODs yet</p>
            </div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {completedPods.map((pod) => <div key={pod.id} className="bg-white rounded-xl border border-emerald-200 shadow-sm p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                      <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-semibold text-teal-700">
                        {pod.deliveryId}
                      </span>
                      <p className="text-xs text-slate-500">
                        {pod.recipientName} â€¢ {pod.completedAt}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status="completed" />
                </div>)}
            </div>}
        </div>

        {/* Signature Modal */}
        <AnimatePresence>
          {signatureModalOpen && <>
              <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} exit={{
            opacity: 0
          }} className="fixed inset-0 bg-black/40 z-50" onClick={() => setSignatureModalOpen(false)} />
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div initial={{
              opacity: 0,
              scale: 0.95
            }} animate={{
              opacity: 1,
              scale: 1
            }} exit={{
              opacity: 0,
              scale: 0.95
            }} className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900">
                      Collect Signature
                    </h3>
                    <button onClick={() => setSignatureModalOpen(false)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                      <XIcon className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="h-48 rounded-lg bg-slate-50 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center mb-4 cursor-crosshair">
                    <PenToolIcon className="h-10 w-10 text-slate-400 mb-2" />
                    <p className="text-xs text-slate-500">
                      Signature pad â€” draw signature here
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Tap or click to simulate signature
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setSignatureModalOpen(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                      Cancel
                    </button>
                    <button onClick={() => {
                  if (signaturePodId) {
                    collectPodSignature(signaturePodId);
                    setPodSuccessId(signaturePodId);
                  }
                  setSignatureModalOpen(false);
                  setSignaturePodId(null);
                }} className="flex-1 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
                      Save Signature
                    </button>
                  </div>
                </motion.div>
              </div>
            </>}
        </AnimatePresence>
      </div>;
  }
  // â”€â”€â”€ DELIVERIES â”€â”€â”€
  if (activeNav === 'Deliveries') {
    const statuses = ['all', 'scheduled', 'in-progress', 'completed', 'delayed'];
    const filtered = deliveryStatusFilter === 'all' ? liveDeliverySchedules : liveDeliverySchedules.filter((d) => d.status === deliveryStatusFilter);
    return <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">All Deliveries</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage and monitor all delivery operations
            </p>
          </div>
          <div className="text-sm text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-2">
            Total:{' '}
            <span className="font-bold text-slate-900">
              {liveDeliverySchedules.length}
            </span>{' '}
            deliveries
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {statuses.map((s) => <button key={s} onClick={() => setDeliveryStatusFilter(s)} className={`px-4 py-2 text-xs font-medium rounded-full transition-colors capitalize ${deliveryStatusFilter === s ? 'bg-teal-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {s === 'all' ? 'All' : s.replace('-', ' ')}
            </button>)}
        </div>

        <div className="space-y-3">
          {filtered.map((delivery, i) => <motion.div key={delivery.id} initial={{
          opacity: 0,
          y: 8
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.25,
          delay: i * 0.04
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${delivery.status === 'in-progress' ? 'bg-teal-50' : delivery.status === 'delayed' ? 'bg-red-50' : delivery.status === 'completed' ? 'bg-emerald-50' : 'bg-blue-50'}`}>
                    <TruckIcon className={`h-5 w-5 ${delivery.status === 'in-progress' ? 'text-teal-600' : delivery.status === 'delayed' ? 'text-red-600' : delivery.status === 'completed' ? 'text-emerald-600' : 'text-blue-600'}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-semibold text-teal-700">
                        {delivery.id}
                      </span>
                      <StatusBadge status={delivery.status} />
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {delivery.customerName} â€¢ {delivery.destination}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs font-medium text-slate-700">
                      {delivery.driverName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {delivery.route}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {delivery.status === 'scheduled' && <button onClick={() => updateDeliveryStatus(delivery.id, 'in-progress')} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors">
                        Dispatch
                      </button>}
                    {delivery.status === 'in-progress' && <>
                        <button onClick={() => setTrackingDeliveryId(delivery.id)} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 transition-colors flex items-center gap-1">
                          <NavigationIcon className="h-3 w-3" /> Track
                        </button>
                        <button onClick={() => updateDeliveryStatus(delivery.id, 'completed')} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                          Complete
                        </button>
                      </>}
                    {delivery.status === 'delayed' && <button onClick={() => updateDeliveryStatus(delivery.id, 'in-progress')} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        Resume
                      </button>}
                  </div>
                </div>
              </div>
            </motion.div>)}
          {filtered.length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
              <TruckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">
                No deliveries matching this filter
              </p>
            </div>}
        </div>
      </div>;
  }
  // â”€â”€â”€ SCHEDULE â”€â”€â”€
  if (activeNav === 'Schedule') {
    const scheduled = liveDeliverySchedules.filter((d) => d.status === 'scheduled' || d.status === 'in-progress');
    const filteredByZone = scheduleZoneFilter === 'all' ? scheduled : scheduled.filter((d) => getZone(d.route) === scheduleZoneFilter);
    const groupedByZone: Record<string, DeliverySchedule[]> = {};
    filteredByZone.forEach((d) => {
      const zone = getZone(d.route);
      if (!groupedByZone[zone]) groupedByZone[zone] = [];
      groupedByZone[zone].push(d);
    });
    const handleScheduleOptimize = () => {
      setOptimizationMode('all');
      setSelectedRouteForOptimization(undefined);
      setOptimizationModalOpen(true);
    };
    const handleScheduleOptimizationAccept = async (routeIds: string[]) => {
      await applyRouteOptimization(routeIds);
      routeIds.forEach((id) => markRouteOptimized(id));
      markAllRoutesOptimized(routeIds);
    };
    return <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Delivery Schedule
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Plan and optimize delivery routes by region
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleScheduleOptimize} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-lg shadow-teal-600/20">
              <ZapIcon className="h-3.5 w-3.5" />
              Auto-Optimize Routes
            </button>
          </div>
        </div>

        {/* Optimization Summary Banner */}
        {optimizedRouteIds.length > 0 && <motion.div initial={{
        opacity: 0,
        y: -8
      }} animate={{
        opacity: 1,
        y: 0
      }} className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-3 mb-4 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center flex-shrink-0">
              <CheckCircleIcon className="h-4 w-4 text-white" />
            </div>
            <p className="text-xs font-medium text-emerald-700">
              {optimizedRouteIds.length} route
              {optimizedRouteIds.length !== 1 ? 's' : ''} have been optimized
              for efficiency
            </p>
          </motion.div>}

        <div className="flex gap-2 mb-5 flex-wrap">
          <button onClick={() => setScheduleZoneFilter('all')} className={`px-4 py-2 text-xs font-medium rounded-full transition-colors ${scheduleZoneFilter === 'all' ? 'bg-teal-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            All Zones
          </button>
          {allZones.map((zone) => <button key={zone} onClick={() => setScheduleZoneFilter(zone)} className={`px-4 py-2 text-xs font-medium rounded-full transition-colors ${scheduleZoneFilter === zone ? 'bg-teal-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {zone}
            </button>)}
        </div>

        {Object.entries(groupedByZone).map(([zone, deliveries]) => <div key={zone} className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <MapPinIcon className="h-4 w-4 text-teal-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                {zone} Region
              </h3>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 rounded-full">
                {deliveries.length} deliveries
              </span>
            </div>
            <div className="space-y-3">
              {deliveries.map((delivery, i) => {
            const isOptimized = optimizedRouteIds.includes(delivery.id);
            return <motion.div key={delivery.id} initial={{
              opacity: 0,
              x: -16
            }} animate={{
              opacity: 1,
              x: 0
            }} transition={{
              duration: 0.3,
              delay: i * 0.06
            }} className={`bg-white rounded-xl border shadow-sm p-5 ${isOptimized ? 'border-emerald-200' : 'border-slate-200'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-4">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${delivery.status === 'in-progress' ? 'bg-teal-50' : 'bg-blue-50'}`}>
                          <CalendarIcon className={`h-5 w-5 ${delivery.status === 'in-progress' ? 'text-teal-600' : 'text-blue-600'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-slate-900">
                              {delivery.customerName}
                            </p>
                            <StatusBadge status={delivery.status} />
                            {isOptimized && <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">
                                <CheckCircleIcon className="h-2.5 w-2.5" />
                                Optimized
                              </span>}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {delivery.route}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium text-slate-900">
                            {delivery.scheduledDate}
                          </p>
                          <p className="text-xs text-slate-500">
                            ETA: {delivery.estimatedArrival}
                          </p>
                          <p className="text-xs text-slate-500">
                            Driver: {delivery.driverName}
                          </p>
                        </div>
                        {delivery.status === 'scheduled' && <button onClick={() => updateDeliveryStatus(delivery.id, 'in-progress')} className="px-3 py-2 text-xs font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors flex-shrink-0">
                            Dispatch
                          </button>}
                      </div>
                    </div>
                  </motion.div>;
          })}
            </div>
          </div>)}
        {Object.keys(groupedByZone).length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <CalendarIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">
              No scheduled deliveries in this zone
            </p>
          </div>}

        <RouteOptimizationModal isOpen={optimizationModalOpen} onClose={() => setOptimizationModalOpen(false)} mode={optimizationMode} selectedRouteId={selectedRouteForOptimization} onOptimize={optimizeRoutes} onAccept={handleScheduleOptimizationAccept} />
      </div>;
  }
  // â”€â”€â”€ DRIVERS â”€â”€â”€
  if (activeNav === 'Drivers') {
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Driver Management
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor driver status and assignments
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <KPICard title="Total Drivers" value={`${liveDrivers.length}`} icon={UsersIcon} color="teal" index={0} />
          <KPICard title="Available" value={`${availableDrivers.length}`} icon={CheckCircleIcon} color="emerald" index={1} />
          <KPICard title="On Delivery" value={`${busyDrivers.length}`} icon={TruckIcon} color="blue" index={2} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {liveDrivers.map((driver, i) => {
          const vehicle = vehicles.find((v) => v.id === driver.vehicleId);
          const activeDelivery = liveDeliverySchedules.find((d) => d.driverId === driver.id && (d.status === 'in-progress' || d.status === 'scheduled'));
          return <motion.div key={driver.id} initial={{
            opacity: 0,
            scale: 0.95
          }} animate={{
            opacity: 1,
            scale: 1
          }} transition={{
            duration: 0.3,
            delay: i * 0.05
          }} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold ${driver.status === 'available' ? 'bg-emerald-100 text-emerald-700' : driver.status === 'on-delivery' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                        {driver.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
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
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <div className="p-2 rounded-lg bg-slate-50">
                      <p className="text-[10px] text-slate-500 uppercase font-medium">
                        Phone
                      </p>
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {driver.phone}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50">
                      <p className="text-[10px] text-slate-500 uppercase font-medium">
                        License
                      </p>
                      <p className="text-xs font-mono font-medium text-slate-900 truncate">
                        {driver.licenseNo}
                      </p>
                    </div>
                  </div>
                  {vehicle && <div className="p-2 rounded-lg bg-slate-50 mb-3">
                      <p className="text-[10px] text-slate-500 uppercase font-medium">
                        Vehicle
                      </p>
                      <p className="text-xs font-medium text-slate-900">
                        {vehicle.plateNo} â€” {vehicle.type} ({vehicle.capacity})
                      </p>
                    </div>}
                </div>
                {activeDelivery && <div className="bg-teal-50 px-5 py-3 border-t border-teal-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-teal-600 uppercase font-medium">
                        Active Delivery
                      </p>
                      <p className="text-xs font-semibold text-teal-800">
                        {activeDelivery.id} â†’ {activeDelivery.customerName}
                      </p>
                    </div>
                    {activeDelivery.status === 'in-progress' && <button onClick={() => setTrackingDeliveryId(activeDelivery.id)} className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1">
                        <NavigationIcon className="h-3 w-3" /> Track
                      </button>}
                  </div>}
              </motion.div>;
        })}
        </div>
      </div>;
  }
  // â”€â”€â”€ ROUTES â”€â”€â”€
  if (activeNav === 'Routes') {
    const activeRoutes = liveDeliverySchedules.filter((d) => d.status !== 'completed');
    const handleOptimizeSingle = (deliveryId: string) => {
      setOptimizationMode('single');
      setSelectedRouteForOptimization(deliveryId);
      setOptimizationModalOpen(true);
    };
    const handleOptimizeAll = () => {
      setOptimizationMode('all');
      setSelectedRouteForOptimization(undefined);
      setOptimizationModalOpen(true);
    };
    const handleOptimizationAccept = async (routeIds: string[]) => {
      await applyRouteOptimization(routeIds);
      routeIds.forEach((id) => markRouteOptimized(id));
      markAllRoutesOptimized(routeIds);
    };
    return <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Delivery Routes
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Active and planned delivery routes
            </p>
          </div>
          
        </div>

        {/* Optimization Summary Banner */}
        {optimizedRouteIds.length > 0 && <motion.div initial={{
        opacity: 0,
        y: -8
      }} animate={{
        opacity: 1,
        y: 0
      }} className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-4 mb-5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-500 flex items-center justify-center flex-shrink-0">
              <CheckCircleIcon className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                {optimizedRouteIds.length} route
                {optimizedRouteIds.length !== 1 ? 's' : ''} optimized
              </p>
              <p className="text-xs text-emerald-600">
                Routes have been reordered for maximum efficiency
              </p>
            </div>
          </motion.div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeRoutes.map((delivery, i) => {
          const isOptimized = optimizedRouteIds.includes(delivery.id);
          const efficiency = routeEfficiency(delivery);
          const distance = routeDistance(delivery);
          const time = routeDuration(delivery);
          return <motion.div key={delivery.id} initial={{
            opacity: 0,
            y: 12
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            duration: 0.3,
            delay: i * 0.06
          }} className={`bg-white rounded-xl border shadow-sm p-5 ${isOptimized ? 'border-emerald-200 ring-1 ring-emerald-100' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-700">
                      {delivery.id}
                    </span>
                    <StatusBadge status={delivery.status} />
                    {isOptimized && <motion.span initial={{
                  opacity: 0,
                  scale: 0.8
                }} animate={{
                  opacity: 1,
                  scale: 1
                }} className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">
                        <CheckCircleIcon className="h-2.5 w-2.5" />
                        Optimized
                      </motion.span>}
                  </div>
                  {/* Efficiency Score */}
                  <div className="flex items-center gap-1.5">
                    <GaugeIcon className="h-3.5 w-3.5 text-slate-400" />
                    <span className={`text-xs font-bold ${efficiency >= 90 ? 'text-emerald-600' : efficiency >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
                      {efficiency}%
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 mb-4">
                  <div className="flex flex-col items-center gap-1 pt-0.5">
                    <div className={`h-3 w-3 rounded-full border-2 ${isOptimized ? 'bg-teal-500 border-teal-200' : 'bg-teal-500 border-teal-200'}`} />
                    <div className="w-0.5 h-8 bg-slate-200" />
                    <div className={`h-3 w-3 rounded-full border-2 ${isOptimized ? 'bg-emerald-500 border-emerald-200' : 'bg-red-500 border-red-200'}`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">Origin</p>
                    <p className="text-sm font-medium text-slate-900 mb-3">
                      {delivery.route.split('â†’')[0]?.trim()}
                    </p>
                    <p className="text-xs text-slate-500 mb-1">Destination</p>
                    <p className="text-sm font-medium text-slate-900">
                      {delivery.destination}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 mb-3">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">
                      Driver
                    </p>
                    <p className="text-xs font-medium text-slate-900">
                      {delivery.driverName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">
                      Distance
                    </p>
                    <p className="text-xs font-medium text-slate-900">
                      {distance} km
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">
                      Est. Time
                    </p>
                    <p className="text-xs font-medium text-slate-900">
                      {time} min
                    </p>
                  </div>
                </div>
                {!isOptimized && <button onClick={() => handleOptimizeSingle(delivery.id)} className="w-full py-2 text-xs font-medium rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors flex items-center justify-center gap-1.5">
                    <ZapIcon className="h-3 w-3" />
                    Optimize Route
                  </button>}
              </motion.div>;
        })}
        </div>
        {activeRoutes.length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <NavigationIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No active routes</p>
          </div>}

        <RouteOptimizationModal isOpen={optimizationModalOpen} onClose={() => setOptimizationModalOpen(false)} mode={optimizationMode} selectedRouteId={selectedRouteForOptimization} onOptimize={optimizeRoutes} onAccept={handleOptimizationAccept} />
      </div>;
  }
  // â”€â”€â”€ TRACKING â”€â”€â”€
  if (activeNav === 'Tracking') {
    const inProgress = liveDeliverySchedules.filter((d) => d.status === 'in-progress');
    const trackedDelivery = trackingDeliveryId ? liveDeliverySchedules.find((d) => d.id === trackingDeliveryId) : null;
    const trackedDriver = trackedDelivery ? liveDrivers.find((d) => d.id === trackedDelivery.driverId) : null;
    const trackedSnapshot = trackedDelivery ? trackingSnapshot(trackedDelivery) : null;
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Live Tracking</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time GPS tracking of active deliveries
          </p>
        </div>

        {/* Live Map Banner */}
        <motion.div initial={{
        opacity: 0,
        y: 16
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4
      }} className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl border border-teal-200 p-6 mb-6 relative overflow-hidden" style={{
        minHeight: 200
      }}>
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-8 left-12 h-3 w-3 rounded-full bg-teal-600 animate-pulse" />
            <div className="absolute top-20 right-24 h-3 w-3 rounded-full bg-blue-600 animate-pulse" />
            <div className="absolute bottom-12 left-1/3 h-3 w-3 rounded-full bg-amber-600 animate-pulse" />
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center h-full py-8">
            <MapPinIcon className="h-10 w-10 text-teal-600 mb-2" />
            <p className="text-sm font-medium text-teal-800">Live Map View</p>
            <p className="text-xs text-teal-600">
              {inProgress.length} active deliveries being tracked
            </p>
            <div className="flex gap-3 mt-4 flex-wrap justify-center">
              {inProgress.map((d) => <button key={d.id} onClick={() => setTrackingDeliveryId(d.id)} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                  <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
                  <span className="text-xs font-medium text-slate-700">
                    {d.driverName}
                  </span>
                </button>)}
            </div>
          </div>
        </motion.div>

        {/* Active Delivery Cards */}
        <div className="space-y-4">
          {inProgress.map((delivery, i) => <motion.div key={delivery.id} initial={{
          opacity: 0,
          y: 12
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.3,
          delay: i * 0.08
        }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-teal-50 flex items-center justify-center flex-shrink-0">
                    <TruckIcon className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {delivery.driverName}
                    </p>
                    <p className="text-xs text-slate-500">{delivery.route}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={delivery.status} />
                  <button onClick={() => setTrackingDeliveryId(delivery.id)} className="px-4 py-2 text-xs font-bold rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors flex items-center gap-1.5">
                    <NavigationIcon className="h-3.5 w-3.5" /> Track Order
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">
                    Customer
                  </p>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">
                    {delivery.customerName}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">
                    Destination
                  </p>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">
                    {delivery.destination}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">
                    ETA
                  </p>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">
                    {delivery.estimatedArrival}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
                <button onClick={() => updateDeliveryStatus(delivery.id, 'completed')} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                  Mark Delivered
                </button>
                <button onClick={() => {
              setSelectedDeliveryForDelay(delivery.id);
            }} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                  Report Delay
                </button>
              </div>
            </motion.div>)}
          {inProgress.length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
              <TruckIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">
                No active deliveries to track
              </p>
            </div>}
        </div>

        {/* Tracking Modal */}
        <AnimatePresence>
          {trackingDeliveryId && trackedDelivery && trackedDriver && trackedSnapshot && <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
              <motion.div initial={{
            opacity: 0,
            y: 20,
            scale: 0.95
          }} animate={{
            opacity: 1,
            y: 0,
            scale: 1
          }} exit={{
            opacity: 0,
            y: 20,
            scale: 0.95
          }} transition={{
            duration: 0.4,
            ease: [0.23, 1, 0.32, 1]
          }} className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col lg:flex-row max-h-[90vh]">
                <TrackingPanel order={{
              id: trackedDelivery.orderId,
              customerId: '',
              customerName: trackedDelivery.customerName,
              items: [],
              status: 'shipped' as OrderStatus,
              date: trackedDelivery.scheduledDate,
              total: 0,
              deliveryDate: trackedDelivery.estimatedArrival,
              rdcSource: trackedDelivery.route.split('â†’')[0]?.trim() || '',
              paymentStatus: 'paid'
            }} driver={trackedDriver} etaMins={trackedSnapshot.etaMins} distanceRemaining={trackedSnapshot.distance} isDelivered={trackedSnapshot.delivered} onClose={() => setTrackingDeliveryId(null)} />
                <div className="flex-1 relative bg-slate-100 min-h-[300px] lg:min-h-full">
                  <MapView driverIndex={trackedSnapshot.driverIndex} isDelivered={trackedSnapshot.delivered} warehouseLabel={trackedDelivery.route.split('â†’')[0]?.trim() || 'Warehouse'} destinationLabel={trackedDelivery.customerName} />
                </div>
              </motion.div>
            </div>}
        </AnimatePresence>
      </div>;
  }
  // â”€â”€â”€ DASHBOARD (default) â”€â”€â”€
  return <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Logistics Dashboard
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Real-time delivery operations overview
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Active Deliveries" value={`${activeDeliveries}`} icon={TruckIcon} color="teal" index={0} />
        <KPICard title="Scheduled" value={`${scheduledDeliveries}`} icon={ClockIcon} color="blue" index={1} />
        <KPICard title="Completed" value={`${completedDeliveries}`} change="+12" trend="up" icon={CheckCircleIcon} color="emerald" index={2} />
        <KPICard title="Delayed" value={`${delayedDeliveries}`} icon={AlertTriangleIcon} color="red" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Active Deliveries */}
        <motion.div initial={{
        opacity: 0,
        y: 16
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4,
        delay: 0.2
      }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Active Deliveries
            </h3>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-teal-100 text-teal-700 rounded-full">
              {activeDeliveries + scheduledDeliveries} total
            </span>
          </div>
          <div className="divide-y divide-slate-50">
            {liveDeliverySchedules.filter((d) => d.status !== 'completed').slice(0, 5).map((delivery) => <div key={delivery.id} className="px-5 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${delivery.status === 'in-progress' ? 'bg-teal-50' : delivery.status === 'delayed' ? 'bg-red-50' : 'bg-blue-50'}`}>
                      <TruckIcon className={`h-4 w-4 ${delivery.status === 'in-progress' ? 'text-teal-600' : delivery.status === 'delayed' ? 'text-red-600' : 'text-blue-600'}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {delivery.customerName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {delivery.driverName} â€¢ {delivery.route}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={delivery.status} />
                </div>)}
          </div>
        </motion.div>

        {/* Driver Status */}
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
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Driver Status
            </h3>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">
              {availableDrivers.length} available
            </span>
          </div>
          <div className="divide-y divide-slate-50">
            {liveDrivers.map((driver) => <div key={driver.id} className="px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${driver.status === 'available' ? 'bg-emerald-100 text-emerald-700' : driver.status === 'on-delivery' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                    {driver.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {driver.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {driver.currentLocation}
                    </p>
                  </div>
                </div>
                <StatusBadge status={driver.status} />
              </div>)}
          </div>
        </motion.div>
      </div>

      {/* Quick Actions */}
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
          Delivery Performance
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-100 text-center">
            <p className="text-2xl font-bold text-teal-700">
              {Math.round(completedDeliveries / Math.max(liveDeliverySchedules.length, 1) * 100)}
              %
            </p>
            <p className="text-xs text-teal-600 mt-1">Completion Rate</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
            <p className="text-2xl font-bold text-blue-700">94%</p>
            <p className="text-xs text-blue-600 mt-1">On-Time Rate</p>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
            <p className="text-2xl font-bold text-amber-700">
              {delayedDeliveries}
            </p>
            <p className="text-xs text-amber-600 mt-1">Active Delays</p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
            <p className="text-2xl font-bold text-emerald-700">4.8</p>
            <p className="text-xs text-emerald-600 mt-1">Avg Rating</p>
          </div>
        </div>
      </motion.div>
    </div>;
}
