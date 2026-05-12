import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { KPICard } from '../components/shared/KPICard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable, type Column } from '../components/shared/DataTable';
import {
  type AdminRoleConfig,
  type AdminSecuritySettings,
  type AdminSystemSettings,
  type NotificationRule,
  type Product,
  type UserAccount,
  type AuditLogEntry,
  type SystemBackup,
  type Promotion,
  type Notification } from
'../types/domain';
import {
  UsersIcon,
  ShieldIcon,
  PackageIcon,
  ActivityIcon,
  UserPlusIcon,
  ShieldAlertIcon,
  DatabaseIcon,
  BellRingIcon,
  AlertTriangleIcon,
  EyeIcon,
  KeyIcon,
  DownloadIcon,
  UploadIcon,
  HardDriveIcon,
  CheckCircleIcon,
  XCircleIcon,
  MailIcon,
  SmartphoneIcon,
  BellIcon,
  PlusIcon,
  TrashIcon,
  LockIcon,
  RotateCcwIcon,
  XIcon,
  TagIcon,
  ImageIcon } from
'lucide-react';
interface AdminDashboardProps {
  activeNav: string;
  userAccounts: UserAccount[];
  products: Product[];
  productCategories: string[];
  rdcLocations: string[];
  auditLogEntries: AuditLogEntry[];
  systemBackups: SystemBackup[];
  adminSystemSettings: AdminSystemSettings;
  adminSecuritySettings: AdminSecuritySettings;
  adminRoles: AdminRoleConfig[];
  notificationRules: NotificationRule[];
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
  promotions: Promotion[];
  onCreateUser: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    userName: string;
    password: string;
    role: 'sales' | 'warehouse' | 'logistics' | 'manager';
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateProfile: (payload: {
    displayName?: string;
    email?: string;
    phone?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onApproveUser: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onRejectUser: (userId: string, reason?: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onResetUserPassword: (userId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onSetUserStatus: (userId: string, status: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onCreateProduct: (payload: {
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
  onUpdateProduct: (productId: string, payload: {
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
  onRemoveProduct: (productId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUploadProductImage: (file: File) => Promise<{ ok: boolean; error?: string; imageUrl?: string }>;
  onCreatePromotion: (payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdatePromotion: (promotionId: string, payload: {
    name: string;
    description: string;
    type: 'percentage' | 'fixed' | 'bundle';
    value: number;
    startDate: string;
    endDate: string;
    minOrder?: number;
    applicableProducts?: string[];
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onRemovePromotion: (promotionId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateAdminSystemSettings: (payload: AdminSystemSettings) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateAdminSecuritySettings: (payload: AdminSecuritySettings) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onCreateAdminRole: (payload: { code?: string; name: string; description?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateAdminRole: (roleId: string, payload: { name: string; description?: string }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteAdminRole: (roleId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onCreateNotificationRule: (payload: { event: string; recipients: string; channel: string; enabled: boolean }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateNotificationRule: (ruleId: string, payload: { event: string; recipients: string; channel: string; enabled: boolean }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteNotificationRule: (ruleId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onCreateSystemBackup: (backupType?: 'full' | 'incremental') => Promise<{ ok: boolean; error?: string; message?: string }>;
  onRestoreSystemBackup: (backupId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteSystemBackup: (backupId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteAuditLogEntry: (auditLogId: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
}

export function AdminDashboard({
  activeNav,
  userAccounts,
  products,
  productCategories,
  rdcLocations,
  auditLogEntries,
  systemBackups,
  adminSystemSettings,
  adminSecuritySettings,
  adminRoles,
  notificationRules,
  pendingRegistrations,
  promotions: initialPromotions,
  onCreateUser,
  onUpdateProfile,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onApproveUser,
  onRejectUser,
  onResetUserPassword,
  onSetUserStatus,
  onCreateProduct,
  onUpdateProduct,
  onRemoveProduct,
  onUploadProductImage,
  onCreatePromotion,
  onUpdatePromotion,
  onRemovePromotion,
  onUpdateAdminSystemSettings,
  onUpdateAdminSecuritySettings,
  onCreateAdminRole,
  onUpdateAdminRole,
  onDeleteAdminRole,
  onCreateNotificationRule,
  onUpdateNotificationRule,
  onDeleteNotificationRule,
  onCreateSystemBackup,
  onRestoreSystemBackup,
  onDeleteSystemBackup,
  onDeleteAuditLogEntry
}: AdminDashboardProps) {
  const [showUserModal, setShowUserModal] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [restoreBackupId, setRestoreBackupId] = useState<string | null>(null);
  const [configTab, setConfigTab] = useState<
    'settings' | 'roles' | 'notifications'>(
    'settings');
  // Users page state
  const [staffRegs, setStaffRegs] = useState(
    pendingRegistrations.filter((reg) => reg.role !== 'customer')
  );
  const [customerRegs, setCustomerRegs] = useState(
    pendingRegistrations.filter((reg) => reg.role === 'customer')
  );
  const [createUserForm, setCreateUserForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: '' as '' | 'sales' | 'warehouse' | 'logistics' | 'manager',
    password: ''
  });
  const [createUserError, setCreateUserError] = useState('');
  const [createUserSuccess, setCreateUserSuccess] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [systemSettingsForm, setSystemSettingsForm] = useState<AdminSystemSettings>(adminSystemSettings);
  const [securitySettingsForm, setSecuritySettingsForm] = useState<AdminSecuritySettings>(adminSecuritySettings);
  const [configMessage, setConfigMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [securityMessage, setSecurityMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dataMessage, setDataMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [roleForm, setRoleForm] = useState({ id: '', code: '', name: '', description: '' });
  const [notificationRuleForm, setNotificationRuleForm] = useState({ id: '', event: '', recipients: '', channel: '', enabled: true });
  // Products page state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productSaving, setProductSaving] = useState(false);
  const [productError, setProductError] = useState('');
  const [productSuccess, setProductSuccess] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: '',
    price: '',
    stock: '',
    sku: '',
    rdcLocation: '',
    imageUrl: ''
  });
  // Promotions page state
  const promotions = initialPromotions || [];
  const [showCreatePromo, setShowCreatePromo] = useState(false);
  const [editingPromotionId, setEditingPromotionId] = useState<string | null>(null);
  const [promotionSaving, setPromotionSaving] = useState(false);
  const [promotionError, setPromotionError] = useState('');
  const [promotionSuccess, setPromotionSuccess] = useState('');
  const [promotionForm, setPromotionForm] = useState({
    name: '',
    type: 'percentage' as 'percentage' | 'fixed' | 'bundle',
    value: '',
    minOrder: '',
    startDate: '',
    endDate: '',
    description: '',
    applyTo: 'all' as 'all' | 'specific',
    applicableProducts: [] as string[]
  });
  // Security page state (additional)
  const [severityFilter, setSeverityFilter] = useState('all');

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const resetPromotionForm = () => {
    setEditingPromotionId(null);
    setPromotionError('');
    setPromotionSuccess('');
    const start = todayIso();
    setPromotionForm({
      name: '',
      type: 'percentage',
      value: '',
      minOrder: '',
      startDate: start,
      endDate: start,
      description: '',
      applyTo: 'all',
      applicableProducts: []
    });
  };

  const openCreatePromotion = () => {
    resetPromotionForm();
    setShowCreatePromo(true);
  };

  const openEditPromotion = (promo: Promotion) => {
    setEditingPromotionId(promo.id);
    setPromotionError('');
    setPromotionSuccess('');
    setPromotionForm({
      name: promo.name,
      type: promo.type,
      value: String(promo.value ?? ''),
      minOrder: String(promo.minOrder ?? ''),
      startDate: promo.startDate,
      endDate: promo.endDate,
      description: promo.description || '',
      applyTo: promo.applicableProducts && promo.applicableProducts.length > 0 ? 'specific' : 'all',
      applicableProducts: promo.applicableProducts || []
    });
    setShowCreatePromo(true);
  };

  const togglePromotionProduct = (productId: string) => {
    setPromotionForm((prev) => ({
      ...prev,
      applicableProducts: prev.applicableProducts.includes(productId)
        ? prev.applicableProducts.filter((id) => id !== productId)
        : [...prev.applicableProducts, productId]
    }));
  };

  const handleSavePromotion = async () => {
    const payload = {
      name: promotionForm.name.trim(),
      description: promotionForm.description.trim(),
      type: promotionForm.type,
      value: Number(promotionForm.value),
      minOrder: Number(promotionForm.minOrder || 0),
      startDate: promotionForm.startDate,
      endDate: promotionForm.endDate,
      applicableProducts: promotionForm.applyTo === 'specific' ? promotionForm.applicableProducts : []
    };

    if (!payload.name || Number.isNaN(payload.value) || !payload.startDate || !payload.endDate) {
      setPromotionError('Please fill all required promotion fields');
      setPromotionSuccess('');
      return;
    }
    if (promotionForm.applyTo === 'specific' && payload.applicableProducts.length === 0) {
      setPromotionError('Select at least one product for a product-specific promotion');
      setPromotionSuccess('');
      return;
    }

    setPromotionSaving(true);
    setPromotionError('');
    setPromotionSuccess('');

    const result = editingPromotionId
      ? await onUpdatePromotion(editingPromotionId, payload)
      : await onCreatePromotion(payload);

    setPromotionSaving(false);
    if (!result.ok) {
      setPromotionError(result.error || 'Unable to save promotion');
      return;
    }
    setPromotionSuccess(result.message || 'Promotion saved');
    setShowCreatePromo(false);
    resetPromotionForm();
  };

  const handleDeletePromotion = async (promotionId: string, name: string) => {
    if (!window.confirm(`Delete promotion ${name}?`)) {
      return;
    }
    const result = await onRemovePromotion(promotionId);
    if (!result.ok) {
      setPromotionError(result.error || 'Unable to delete promotion');
      return;
    }
    setPromotionSuccess(result.message || 'Promotion deleted');
  };

  const handleSaveSystemSettings = async () => {
    const result = await onUpdateAdminSystemSettings(systemSettingsForm);
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleSaveSecuritySettings = async () => {
    const result = await onUpdateAdminSecuritySettings(securitySettingsForm);
    setSecurityMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleSaveRole = async () => {
    if (!roleForm.name.trim()) {
      setConfigMessage({ ok: false, text: 'Role name is required' });
      return;
    }
    const result = roleForm.id
      ? await onUpdateAdminRole(roleForm.id, { name: roleForm.name.trim(), description: roleForm.description.trim() })
      : await onCreateAdminRole({ code: roleForm.code.trim(), name: roleForm.name.trim(), description: roleForm.description.trim() });
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
    if (result.ok) {
      setRoleForm({ id: '', code: '', name: '', description: '' });
    }
  };

  const handleEditRole = (role: AdminRoleConfig) => {
    setRoleForm({ id: role.id, code: role.code, name: role.name, description: role.description || '' });
  };

  const handleDeleteRole = async (roleId: string, roleName: string) => {
    if (!window.confirm(`Delete role ${roleName}?`)) {
      return;
    }
    const result = await onDeleteAdminRole(roleId);
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleSaveNotificationRule = async () => {
    if (!notificationRuleForm.event.trim() || !notificationRuleForm.recipients.trim() || !notificationRuleForm.channel.trim()) {
      setConfigMessage({ ok: false, text: 'Notification rule fields are required' });
      return;
    }
    const payload = {
      event: notificationRuleForm.event.trim(),
      recipients: notificationRuleForm.recipients.trim(),
      channel: notificationRuleForm.channel.trim(),
      enabled: notificationRuleForm.enabled,
    };
    const result = notificationRuleForm.id
      ? await onUpdateNotificationRule(notificationRuleForm.id, payload)
      : await onCreateNotificationRule(payload);
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
    if (result.ok) {
      setNotificationRuleForm({ id: '', event: '', recipients: '', channel: '', enabled: true });
    }
  };

  const handleEditNotificationRule = (rule: NotificationRule) => {
    setNotificationRuleForm({ id: rule.id, event: rule.event, recipients: rule.recipients, channel: rule.channel, enabled: rule.enabled });
  };

  const handleDeleteNotificationRule = async (ruleId: string, eventName: string) => {
    if (!window.confirm(`Delete notification rule ${eventName}?`)) {
      return;
    }
    const result = await onDeleteNotificationRule(ruleId);
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleToggleNotificationRule = async (rule: NotificationRule) => {
    const result = await onUpdateNotificationRule(rule.id, {
      event: rule.event,
      recipients: rule.recipients,
      channel: rule.channel,
      enabled: !rule.enabled,
    });
    setConfigMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleCreateBackup = async () => {
    const result = await onCreateSystemBackup('full');
    setDataMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleConfirmRestore = async () => {
    if (!restoreBackupId) {
      return;
    }
    const result = await onRestoreSystemBackup(restoreBackupId);
    setShowRestoreConfirm(false);
    setRestoreBackupId(null);
    setDataMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleDeleteBackup = async (backupId: string) => {
    if (!window.confirm(`Delete backup ${backupId}?`)) {
      return;
    }
    const result = await onDeleteSystemBackup(backupId);
    setDataMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const handleDeleteAuditLog = async (auditLogId: string) => {
    const result = await onDeleteAuditLogEntry(auditLogId);
    setSecurityMessage({ ok: result.ok, text: result.message || result.error || 'Done' });
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductError('');
    setProductSuccess('');
    setNewProduct({
      name: '',
      category: productCategories[0] || '',
      price: '',
      stock: '',
      sku: '',
      rdcLocation: rdcLocations[0] || '',
      imageUrl: ''
    });
  };

  const openAddProductModal = () => {
    resetProductForm();
    setShowAddProduct(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProductId(p.id);
    setProductError('');
    setProductSuccess('');
    setNewProduct({
      name: p.name,
      category: p.category,
      price: String(p.price ?? ''),
      stock: String(p.stock ?? ''),
      sku: p.sku,
      rdcLocation: p.rdcLocation,
      imageUrl: p.image || ''
    });
    setShowAddProduct(true);
  };

  const handleProductImageUpload = async (file: File | null) => {
    if (!file) {
      return;
    }
    setImageUploading(true);
    setProductError('');
    const res = await onUploadProductImage(file);
    setImageUploading(false);
    if (!res.ok) {
      setProductError(res.error || 'Unable to upload image');
      return;
    }
    setNewProduct((prev) => ({ ...prev, imageUrl: res.imageUrl || '' }));
  };

  const handleSaveProduct = async () => {
    const payload = {
      name: newProduct.name.trim(),
      category: newProduct.category.trim(),
      price: Number(newProduct.price),
      stock: Number(newProduct.stock),
      sku: newProduct.sku.trim(),
      rdcLocation: newProduct.rdcLocation.trim(),
      image: newProduct.imageUrl.trim(),
      unit: 'pc',
      minOrder: 1,
    };

    if (!payload.name || !payload.category || !payload.sku || !payload.rdcLocation || Number.isNaN(payload.price) || Number.isNaN(payload.stock)) {
      setProductError('Please fill all required fields with valid values');
      setProductSuccess('');
      return;
    }

    setProductSaving(true);
    setProductError('');
    setProductSuccess('');

    const result = editingProductId
      ? await onUpdateProduct(editingProductId, payload)
      : await onCreateProduct(payload);

    setProductSaving(false);
    if (!result.ok) {
      setProductError(result.error || 'Unable to save product');
      return;
    }

    setProductSuccess(result.message || 'Product saved');
    setShowAddProduct(false);
    resetProductForm();
  };

  const handleRemoveProduct = async (productId: string, name: string) => {
    if (!window.confirm(`Remove ${name} from catalogue?`)) {
      return;
    }
    const result = await onRemoveProduct(productId);
    if (!result.ok) {
      setProductError(result.error || 'Unable to remove product');
      return;
    }
    setProductSuccess(result.message || 'Product removed');
  };

  useEffect(() => {
    setStaffRegs(pendingRegistrations.filter((reg) => reg.role !== 'customer'));
    setCustomerRegs(pendingRegistrations.filter((reg) => reg.role === 'customer'));
  }, [pendingRegistrations]);

  useEffect(() => {
    setSystemSettingsForm(adminSystemSettings);
  }, [adminSystemSettings]);

  useEffect(() => {
    setSecuritySettingsForm(adminSecuritySettings);
  }, [adminSecuritySettings]);

  const handleCreateUser = async () => {
    const fullName = createUserForm.fullName.trim();
    const email = createUserForm.email.trim();
    const phone = createUserForm.phone.trim();
    const password = createUserForm.password;
    const role = createUserForm.role;

    if (!fullName || !email || !phone || !password || !role) {
      setCreateUserError('Please fill all required fields');
      setCreateUserSuccess('');
      return;
    }

    const parts = fullName.split(/\s+/).filter(Boolean);
    const firstName = parts[0] || '';
    const lastName = parts.slice(1).join(' ') || parts[0] || '';
    const userName = email.split('@')[0] || `${firstName}.${lastName}`.toLowerCase().replace(/\s+/g, '.');

    setIsCreatingUser(true);
    setCreateUserError('');
    setCreateUserSuccess('');
    const result = await onCreateUser({
      firstName,
      lastName,
      email,
      phone,
      userName,
      password,
      role
    });
    setIsCreatingUser(false);

    if (!result.ok) {
      setCreateUserError(result.error || 'Unable to create user');
      return;
    }

    setCreateUserSuccess(result.message || 'User created');
    setCreateUserForm({
      fullName: '',
      email: '',
      phone: '',
      role: '',
      password: ''
    });
    setShowUserModal(false);
  };

  const activeUsers = userAccounts.filter((u) => u.status === 'active').length;
  const inactiveUsers = userAccounts.filter(
    (u) => u.status === 'inactive'
  ).length;
  const suspendedUsers = userAccounts.filter(
    (u) => u.status === 'suspended'
  ).length;
  const allProducts = products || [];
  const productNameByCode = allProducts.reduce<Record<string, string>>((acc, product) => {
    acc[product.id] = product.name;
    return acc;
  }, {});
  const formatPromotionProducts = (productCodes: string[]) => {
    if (!productCodes || productCodes.length === 0) {
      return 'All products';
    }
    return productCodes
      .map((code) => productNameByCode[code] || code)
      .join(', ');
  };
  const activityLog = auditLogEntries || [];
  const adminAccount = userAccounts.find((u) => u.role === 'admin') || userAccounts[0];
  const [profileForm, setProfileForm] = useState({
    name: adminAccount?.name || 'System Administrator',
    email: adminAccount?.email || 'admin@company.com',
    phone: '+63 912 345 6789',
    title: 'System Administrator',
    password: ''
  });
  const [profileEditMode, setProfileEditMode] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  // User-management action feedback
  const [userActionMsg, setUserActionMsg] = useState<{ id: string; msg: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!profileEditMode && adminAccount) {
      setProfileForm((prev) => ({
        ...prev,
        name: adminAccount.name,
        email: adminAccount.email
      }));
    }
  }, [adminAccount, profileEditMode]);

  if (activeNav === 'Notifications') {
    const unread = notifications.filter((n) => !n.read);
    const typeIcon: Record<string, string> = {
      'stock-alert': '📦',
      'order-update': '🛒',
      'delivery-status': '🚚',
      system: '⚙️',
      warning: '⚠️'
    };
    const typeColor: Record<string, string> = {
      'stock-alert': 'bg-amber-100 text-amber-700',
      'order-update': 'bg-blue-100 text-blue-700',
      'delivery-status': 'bg-cyan-100 text-cyan-700',
      system: 'bg-slate-100 text-slate-700',
      warning: 'bg-red-100 text-red-700'
    };

    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            System-wide alerts and operational updates
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <KPICard title="Unread" value={`${unread.length}`} icon={BellIcon} color="red" index={0} />
          <KPICard title="Read" value={`${notifications.length - unread.length}`} icon={CheckCircleIcon} color="blue" index={1} />
          <KPICard title="Total" value={`${notifications.length}`} icon={BellRingIcon} color="amber" index={2} />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">All Notifications</h3>
            {unread.length > 0 && <button
              onClick={onMarkAllAsRead}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors">
              <CheckCircleIcon className="h-3.5 w-3.5" />
              Mark all reviewed
            </button>}
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.slice(0, 30).map((notif) => <button
                key={notif.id}
                onClick={() => !notif.read && onMarkAsRead(notif.id)}
                className={`w-full text-left px-5 py-3.5 flex items-start gap-3 transition-colors hover:bg-slate-50 ${!notif.read ? 'bg-teal-50/30' : ''}`}>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm ${typeColor[notif.type] || 'bg-slate-100 text-slate-600'}`}>
                  {typeIcon[notif.type] || '📌'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-sm font-medium truncate ${!notif.read ? 'text-slate-900' : 'text-slate-500'}`}>{notif.title}</p>
                    {!notif.read && <span className="h-1.5 w-1.5 rounded-full bg-teal-500 flex-shrink-0" />}
                    <StatusBadge status={notif.type} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{notif.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{notif.timestamp}</p>
                </div>
              </button>)}
            {notifications.length === 0 && <div className="px-5 py-10 text-center text-sm text-slate-500">
                No notifications available.
              </div>}
          </div>
        </div>
      </div>;
  }

  if (activeNav === 'Profile') {
    return <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Admin Profile</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            View and update administrator account details
          </p>
        </div>

        <div className="max-w-3xl bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          {profileSaved && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
              Profile updated successfully
            </div>}
          {profileError && <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {profileError}
            </div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Full Name</label>
              <input type="text" value={profileForm.name} onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))} disabled={!profileEditMode} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
              <input type="email" value={profileForm.email} onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))} disabled={!profileEditMode} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Phone</label>
              <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))} disabled={!profileEditMode} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Job Title</label>
              <input type="text" value={profileForm.title} onChange={(e) => setProfileForm((prev) => ({ ...prev, title: e.target.value }))} disabled={!profileEditMode} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Change Password (optional)</label>
              <input type="password" value={profileForm.password} onChange={(e) => setProfileForm((prev) => ({ ...prev, password: e.target.value }))} disabled={!profileEditMode} placeholder="Enter new password" className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
            </div>
          </div>

          <div className="flex items-center gap-2 mt-6">
            {!profileEditMode ? <button onClick={() => {
          setProfileSaved(false);
          setProfileEditMode(true);
        }} className="px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors">
                Edit Profile
              </button> : <>
                <button onClick={async () => {
            setProfileSaved(false);
            setProfileError('');
            setProfileSaving(true);
            const result = await onUpdateProfile({
              displayName: profileForm.name,
              email: profileForm.email,
              phone: profileForm.phone,
              password: profileForm.password
            });
            setProfileSaving(false);
            if (!result.ok) {
              setProfileError(result.error || 'Unable to update profile');
              return;
            }
            setProfileSaved(true);
            setProfileEditMode(false);
            setProfileForm((prev) => ({ ...prev, password: '' }));
          }} disabled={profileSaving} className="px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-70 disabled:cursor-not-allowed transition-colors">
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <button onClick={() => {
            setProfileError('');
            setProfileEditMode(false);
            setProfileForm((prev) => ({
              ...prev,
              name: adminAccount?.name || prev.name,
              email: adminAccount?.email || prev.email,
              password: ''
            }));
          }} className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </>}
          </div>
        </div>
      </div>;
  }

  // â”€â”€â”€ SYSTEM CONFIG (combines Settings, Roles, Notifications Config) â”€â”€â”€
  if (activeNav === 'System Config') {
    return (
      <div className="space-y-4">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            System Configuration
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Settings, roles & permissions, and notification configuration
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-1 mb-4 bg-slate-100 rounded-lg p-1 w-full sm:w-fit overflow-x-auto">
          {[
          {
            key: 'settings' as const,
            label: 'General Settings'
          },
          {
            key: 'roles' as const,
            label: 'Roles & Permissions'
          },
          {
            key: 'notifications' as const,
            label: 'Notifications'
          }].
          map((tab) =>
          <button
            key={tab.key}
            onClick={() => setConfigTab(tab.key)}
            className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${configTab === tab.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            
              {tab.label}
            </button>
          )}
        </div>

        {/* Render the appropriate sub-section based on configTab */}
        {configTab === 'settings' &&
        <div className="space-y-4">
            {configMessage && (
              <div className={`rounded-lg border px-3 py-2 text-sm ${configMessage.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                {configMessage.text}
              </div>
            )}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                General Settings
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Platform Name
                  </label>
                  <input
                  type="text"
                  value={systemSettingsForm.platformName}
                  onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, platformName: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Default Currency
                  </label>
                  <select value={systemSettingsForm.defaultCurrency} onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, defaultCurrency: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                    <option>PHP - Philippine Peso (PHP)</option>
                    <option>USD - US Dollar (USD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Low Stock Threshold
                  </label>
                  <input
                  type="number"
                  value={systemSettingsForm.lowStockThreshold}
                  onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, lowStockThreshold: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                Payment Gateway
              </h3>
              <div className="space-y-3">
                {[
                  { key: 'paymentGCash', label: 'GCash' },
                  { key: 'paymentMaya', label: 'Maya' },
                  { key: 'paymentBankTransfer', label: 'Bank Transfer' },
                  { key: 'paymentCreditCard', label: 'Credit Card' }
                ].map((gw) =>
              <div
                key={gw.key}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                
                    <span className="text-sm font-medium text-slate-900">
                      {gw.label}
                    </span>
                    <div
                  onClick={() => setSystemSettingsForm((prev) => ({ ...prev, [gw.key]: !prev[gw.key as keyof AdminSystemSettings] }))}
                  className={`h-6 w-11 rounded-full relative cursor-pointer ${(systemSettingsForm[gw.key as keyof AdminSystemSettings] as boolean) ? 'bg-teal-500' : 'bg-slate-300'}`}>
                  
                      <div
                    className={`absolute top-0.5 h-5 w-5 bg-white rounded-full shadow-sm ${(systemSettingsForm[gw.key as keyof AdminSystemSettings] as boolean) ? 'right-0.5' : 'left-0.5'}`} />
                  
                    </div>
                  </div>
              )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Delivery Parameters
                </h3>
                <button onClick={handleSaveSystemSettings} className="w-full sm:w-auto px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
                  Save Settings
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Max Delivery Distance (km)
                  </label>
                  <input
                  type="number"
                  value={systemSettingsForm.maxDeliveryDistanceKm}
                  onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, maxDeliveryDistanceKm: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Delivery Window (hours)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                    type="time"
                    value={systemSettingsForm.deliveryWindowStart}
                    onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, deliveryWindowStart: e.target.value }))}
                    className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                    <input
                    type="time"
                    value={systemSettingsForm.deliveryWindowEnd}
                    onChange={(e) => setSystemSettingsForm((prev) => ({ ...prev, deliveryWindowEnd: e.target.value }))}
                    className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                  </div>
                </div>
              </div>
            </div>
          </div>
        }

        {configTab === 'roles' &&
        <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Role Management</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                <input value={roleForm.code} onChange={(e) => setRoleForm((prev) => ({ ...prev, code: e.target.value }))} placeholder="Role code (for new roles)" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" disabled={Boolean(roleForm.id)} />
                <input value={roleForm.name} onChange={(e) => setRoleForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Role name" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" />
                <input value={roleForm.description} onChange={(e) => setRoleForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Description" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button onClick={handleSaveRole} className="w-full sm:w-auto px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">{roleForm.id ? 'Update Role' : 'Create Role'}</button>
                <button onClick={() => setRoleForm({ id: '', code: '', name: '', description: '' })} className="w-full sm:w-auto px-4 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">Clear</button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {adminRoles.map((role, i) =>
          <motion.div
            key={role.id}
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
              delay: i * 0.06
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            
                <div className="flex items-center justify-between mb-3">
                  <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                
                    {role.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {role.userCount} users
                  </span>
                </div>
                <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">{role.code}</p>
                <p className="text-xs text-slate-600">{role.description || 'No description'}</p>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => handleEditRole(role)} className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">Edit</button>
                  <button onClick={() => handleDeleteRole(role.id, role.name)} className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">Delete</button>
                </div>
              </motion.div>
          )}
          </div>
          </div>
        }

        {configTab === 'notifications' &&
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Notification Rules</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input value={notificationRuleForm.event} onChange={(e) => setNotificationRuleForm((prev) => ({ ...prev, event: e.target.value }))} placeholder="Event" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" />
                <input value={notificationRuleForm.recipients} onChange={(e) => setNotificationRuleForm((prev) => ({ ...prev, recipients: e.target.value }))} placeholder="Recipients" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" />
                <input value={notificationRuleForm.channel} onChange={(e) => setNotificationRuleForm((prev) => ({ ...prev, channel: e.target.value }))} placeholder="Channel" className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg" />
                <button onClick={() => setNotificationRuleForm((prev) => ({ ...prev, enabled: !prev.enabled }))} className={`w-full md:w-auto px-3 py-2.5 text-xs font-medium rounded-lg border ${notificationRuleForm.enabled ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-600'}`}>
                  {notificationRuleForm.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button onClick={handleSaveNotificationRule} className="w-full sm:w-auto px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">{notificationRuleForm.id ? 'Update Rule' : 'Create Rule'}</button>
                <button onClick={() => setNotificationRuleForm({ id: '', event: '', recipients: '', channel: '', enabled: true })} className="w-full sm:w-auto px-4 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">Clear</button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Existing Rules
                </h3>
              </div>
              <div className="-mx-4 sm:mx-0 overflow-x-auto px-4 sm:px-0">
                <table className="w-full min-w-[680px] text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="px-3 sm:px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                        Event
                      </th>
                      <th className="px-3 sm:px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                        Recipients
                      </th>
                      <th className="px-3 sm:px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                        Channel
                      </th>
                      <th className="px-3 sm:px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                        Enabled
                      </th>
                      <th className="px-3 sm:px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {notificationRules.map((rule) =>
                  <tr key={rule.id}>
                        <td className="px-3 sm:px-5 py-3 font-medium text-slate-900">
                          {rule.event}
                        </td>
                        <td className="px-3 sm:px-5 py-3 text-xs text-slate-500">
                          {rule.recipients}
                        </td>
                        <td className="px-3 sm:px-5 py-3 text-xs text-slate-500">
                          {rule.channel}
                        </td>
                        <td className="px-3 sm:px-5 py-3">
                          <div
                        onClick={() => handleToggleNotificationRule(rule)}
                        className={`h-5 w-9 rounded-full relative cursor-pointer ${rule.enabled ? 'bg-teal-500' : 'bg-slate-300'}`}>
                        
                            <div
                          className={`absolute top-0.5 h-4 w-4 bg-white rounded-full shadow-sm transition-all ${rule.enabled ? 'right-0.5' : 'left-0.5'}`} />
                        
                          </div>
                        </td>
                        <td className="px-3 sm:px-5 py-3">
                          <div className="flex gap-2">
                            <button onClick={() => handleEditNotificationRule(rule)} className="px-2 py-1 text-xs rounded bg-slate-100 text-slate-600 hover:bg-slate-200">Edit</button>
                            <button onClick={() => handleDeleteNotificationRule(rule.id, rule.event)} className="px-2 py-1 text-xs rounded bg-red-50 text-red-600 hover:bg-red-100">Delete</button>
                          </div>
                        </td>
                      </tr>
                  )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        }
      </div>);

  }
  // â”€â”€â”€ SECURITY â”€â”€â”€
  if (activeNav === 'Security') {
    const criticalCount = auditLogEntries.filter(
      (a) => a.severity === 'critical'
    ).length;
    const warningCount = auditLogEntries.filter(
      (a) => a.severity === 'warning'
    ).length;
    const filteredLogs =
    severityFilter === 'all' ?
    auditLogEntries :
    auditLogEntries.filter((a) => a.severity === severityFilter);
    const auditColumns: Column<AuditLogEntry>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      render: (a) =>
      <span className="text-xs font-mono text-slate-500">
            {a.timestamp}
          </span>

    },
    {
      key: 'severity',
      header: 'Severity',
      render: (a) => <StatusBadge status={a.severity} />
    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      render: (a) =>
      <span className="text-sm font-medium text-slate-900">{a.action}</span>

    },
    {
      key: 'user',
      header: 'User',
      sortable: true
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      render: (a) =>
      <span className="font-mono text-xs text-slate-500">
            {a.ipAddress}
          </span>

    },
    {
      key: 'details',
      header: 'Details',
      render: (a) =>
      <span className="text-xs text-slate-500 line-clamp-1">
            {a.details}
          </span>

    },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) =>
      <button onClick={() => handleDeleteAuditLog(a.id)} className="px-2 py-1 text-xs rounded bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
            Delete
          </button>

    }];

    return (
      <div className="space-y-4">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900">Security & Audit</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor system security and audit trails
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <KPICard
            title="Critical Alerts"
            value={`${criticalCount}`}
            icon={ShieldAlertIcon}
            color="red"
            index={0} />
          
          <KPICard
            title="Warnings"
            value={`${warningCount}`}
            icon={AlertTriangleIcon}
            color="amber"
            index={1} />
          
          <KPICard
            title="Active Sessions"
            value={`${activeUsers}`}
            icon={EyeIcon}
            color="teal"
            index={2} />
          
        </div>

        {securityMessage && (
          <div className={`rounded-lg border px-3 py-2 text-sm ${securityMessage.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
            {securityMessage.text}
          </div>
        )}

        {/* Security Settings */}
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
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
          
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Security Settings
            </h3>
            <button onClick={handleSaveSecuritySettings} className="w-full sm:w-auto px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
              Save Settings
            </button>
          </div>
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-start gap-3 min-w-0">
                <KeyIcon className="h-4 w-4 text-slate-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">
                    Password Policy
                  </p>
                  <input
                    type="text"
                    value={securitySettingsForm.passwordPolicy}
                    onChange={(e) => setSecuritySettingsForm((prev) => ({ ...prev, passwordPolicy: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
                  />
                </div>
              </div>
              <span className="text-xs font-medium text-emerald-600 self-start sm:self-auto">
                Enforced
              </span>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-start gap-3">
                <LockIcon className="h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Session Timeout
                  </p>
                  <p className="text-xs text-slate-500">
                    Auto-logout after inactivity
                  </p>
                </div>
              </div>
              <select
                value={securitySettingsForm.sessionTimeout}
                onChange={(e) => setSecuritySettingsForm((prev) => ({ ...prev, sessionTimeout: e.target.value }))}
                className="w-full sm:w-auto px-2 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                
                <option value="15 min">15 min</option>
                <option value="30 min">30 min</option>
                <option value="60 min">60 min</option>
              </select>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-start gap-3">
                <ShieldIcon className="h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Two-Factor Authentication
                  </p>
                  <p className="text-xs text-slate-500">
                    Require 2FA for admin and manager roles
                  </p>
                </div>
              </div>
              <div
                onClick={() => setSecuritySettingsForm((prev) => ({ ...prev, twoFactorEnabled: !prev.twoFactorEnabled }))}
                className={`h-6 w-11 rounded-full relative cursor-pointer transition-colors self-start sm:self-auto ${securitySettingsForm.twoFactorEnabled ? 'bg-teal-500' : 'bg-slate-300'}`}>
                
                <div
                  className={`absolute top-0.5 h-5 w-5 bg-white rounded-full shadow-sm transition-all ${securitySettingsForm.twoFactorEnabled ? 'right-0.5' : 'left-0.5'}`} />
                
              </div>
            </div>
          </div>
        </motion.div>

        {/* Audit Log */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Audit Log</h3>
            <div className="flex gap-1.5 sm:ml-auto overflow-x-auto pb-1">
              {['all', 'info', 'warning', 'critical'].map((s) =>
              <button
                key={s}
                onClick={() => setSeverityFilter(s)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize whitespace-nowrap ${severityFilter === s ? 'bg-teal-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                
                  {s}
                </button>
              )}
            </div>
          </div>
          <DataTable
            columns={auditColumns}
            data={filteredLogs}
            searchPlaceholder="Search audit logs..." />
          
        </div>
      </div>);

  }
  // â”€â”€â”€ DATA MANAGEMENT â”€â”€â”€
  if (activeNav === 'Data Management') {
    const backupColumns: Column<SystemBackup>[] = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (b) =>
      <span className="text-xs font-mono text-slate-600">{b.date}</span>

    },
    {
      key: 'type',
      header: 'Type',
      render: (b) => <StatusBadge status={b.type} />
    },
    {
      key: 'size',
      header: 'Size'
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <StatusBadge status={b.status} />
    },
    {
      key: 'performedBy',
      header: 'Performed By'
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) =>
      <div className="flex flex-col sm:flex-row gap-2">
            {b.status === 'completed' ?
        <button
          onClick={() => {
            setRestoreBackupId(b.id);
            setShowRestoreConfirm(true);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
        
                <RotateCcwIcon className="h-3 w-3" />
                Restore
              </button> :
        null}
            <button onClick={() => handleDeleteBackup(b.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
              Delete
            </button>
          </div>
    }];

    const totalBackupMb = systemBackups.reduce((sum, backup) => sum + Number.parseFloat(String(backup.size).replace(/[^0-9.]/g, '') || '0'), 0);
    const totalBackupSize = `${(totalBackupMb / 1024).toFixed(1)} GB`;
    const storageUsed = Math.min(100, Math.round(totalBackupMb / 512));
    const latestBackup = systemBackups[0]?.date || 'N/A';
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Data Management
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Backups, restoration, and data integrity
            </p>
          </div>
          <button onClick={handleCreateBackup} className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
            <DatabaseIcon className="h-4 w-4" />
            Create Backup
          </button>
        </div>

        {dataMessage && (
          <div className={`rounded-lg border px-3 py-2 text-sm ${dataMessage.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
            {dataMessage.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <KPICard
            title="Total Backups"
            value={`${systemBackups.length}`}
            icon={HardDriveIcon}
            color="blue"
            index={0} />
          
          <KPICard
            title="Total Size"
            value={totalBackupSize}
            icon={DatabaseIcon}
            color="teal"
            index={1} />
          
          <KPICard
            title="Last Backup"
            value={latestBackup}
            icon={CheckCircleIcon}
            color="emerald"
            index={2} />
          
        </div>

        {/* Storage Usage */}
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
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 sm:p-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Storage Usage
            </h3>
            <span className="text-xs font-medium text-slate-500">
              {storageUsed}% of 50 GB used
            </span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-500 rounded-full transition-all duration-700"
              style={{
                width: `${storageUsed}%`
              }} />
            
          </div>
          <div className="flex items-center justify-between mt-2 gap-3">
            <span className="text-xs text-slate-500">{(totalBackupMb / 1024).toFixed(1)} GB used</span>
            <span className="text-xs text-slate-500">{(50 - totalBackupMb / 1024).toFixed(1)} GB free</span>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-medium text-emerald-700">
                Data Integrity Check: All tables consistent
              </span>
            </div>
            <span className="text-[10px] text-emerald-600">
              Last checked: Dec 14, 2024
            </span>
          </div>
        </motion.div>

        {/* Backup History */}
        <DataTable
          columns={backupColumns}
          data={systemBackups}
          searchPlaceholder="Search backups..." />
        

        {/* Restore Confirmation Modal */}
        {showRestoreConfirm &&
        <>
            <div
            className="fixed inset-0 bg-black/40 z-50"
            onClick={() => setShowRestoreConfirm(false)} />
          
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
              className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
              
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center">
                    <AlertTriangleIcon className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Confirm Restore
                    </h3>
                    <p className="text-xs text-slate-500">
                      This will overwrite current data
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 mb-4">
                  Are you sure you want to restore from this backup? All current
                  data will be replaced with the backup data. This action cannot
                  be undone.
                </p>
                <div className="flex gap-2">
                  <button
                  onClick={() => {
                    setShowRestoreConfirm(false);
                    setRestoreBackupId(null);
                  }}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                  
                    Cancel
                  </button>
                  <button
                  onClick={handleConfirmRestore}
                  className="flex-1 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors">
                  
                    Restore
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        }
      </div>);

  }
  // â”€â”€â”€ NOTIFICATIONS CONFIG â”€â”€â”€
  if (activeNav === 'Notifications Config') {
    const notifRules = [
    {
      event: 'Low Stock Alert',
      recipients: 'Warehouse, Manager',
      channel: 'Email, Push',
      enabled: true
    },
    {
      event: 'New Order Placed',
      recipients: 'Sales, Warehouse',
      channel: 'Push',
      enabled: true
    },
    {
      event: 'Delivery Delayed',
      recipients: 'Customer, Logistics, Manager',
      channel: 'Email, SMS, Push',
      enabled: true
    },
    {
      event: 'Order Delivered',
      recipients: 'Customer, Sales',
      channel: 'Push',
      enabled: true
    },
    {
      event: 'Payment Received',
      recipients: 'Customer, Manager',
      channel: 'Email',
      enabled: false
    },
    {
      event: 'User Registration',
      recipients: 'Admin',
      channel: 'Email',
      enabled: true
    },
    {
      event: 'System Backup Complete',
      recipients: 'Admin',
      channel: 'Email',
      enabled: false
    },
    {
      event: 'Security Alert',
      recipients: 'Admin',
      channel: 'Email, SMS, Push',
      enabled: true
    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Notification Configuration
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure notification channels and rules
          </p>
        </div>

        {/* Channels */}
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
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-6">
          
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Notification Channels
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-center gap-3">
                <MailIcon className="h-4 w-4 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Email</p>
                  <p className="text-xs text-slate-500">
                    Send notifications via email
                  </p>
                </div>
              </div>
              <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-center gap-3">
                <SmartphoneIcon className="h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-sm font-medium text-slate-900">SMS</p>
                  <p className="text-xs text-slate-500">
                    Send SMS for critical alerts
                  </p>
                </div>
              </div>
              <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
              <div className="flex items-center gap-3">
                <BellIcon className="h-4 w-4 text-violet-600" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Push Notifications
                  </p>
                  <p className="text-xs text-slate-500">
                    In-app push notifications
                  </p>
                </div>
              </div>
              <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Notification Rules */}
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
          className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Notification Rules
            </h3>
            <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors">
              <PlusIcon className="h-3 w-3" />
              Add Rule
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                    Event
                  </th>
                  <th className="px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                    Recipients
                  </th>
                  <th className="px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                    Channel
                  </th>
                  <th className="px-5 py-3 text-left font-semibold text-slate-600 bg-slate-50/50">
                    Enabled
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {notifRules.map((rule, i) =>
                <tr key={i}>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {rule.event}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {rule.recipients}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {rule.channel}
                    </td>
                    <td className="px-5 py-3">
                      <div
                      className={`h-5 w-9 rounded-full relative cursor-pointer ${rule.enabled ? 'bg-teal-500' : 'bg-slate-300'}`}>
                      
                        <div
                        className={`absolute top-0.5 h-4 w-4 bg-white rounded-full shadow-sm transition-all ${rule.enabled ? 'right-0.5' : 'left-0.5'}`} />
                      
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>);

  }
  // â”€â”€â”€ USERS â”€â”€â”€
  if (activeNav === 'Users') {
    const showMsg = (id: string, msg: string, ok: boolean) => {
      setUserActionMsg({ id, msg, ok });
      setTimeout(() => setUserActionMsg(null), 4000);
    };

    const userColumns: Column<UserAccount>[] = [
    {
      key: 'avatar',
      header: '',
      className: 'w-10',
      render: (u) =>
      <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
            {u.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>

    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (u) =>
      <div>
            <p className="text-sm font-medium text-slate-900">{u.name}</p>
            <p className="text-xs text-slate-500">{u.email}</p>
          </div>

    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (u) =>
      <span className="text-xs font-medium capitalize px-2 py-1 rounded-md bg-slate-100 text-slate-700">
            {u.role}
          </span>

    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <StatusBadge status={u.status} />
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      sortable: true,
      render: (u) =>
      <span className="text-xs text-slate-500">{u.lastLogin || '—'}</span>

    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) =>
      <div className="flex items-center gap-1.5 flex-wrap">
            {userActionMsg?.id === u.id && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${userActionMsg.ok ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'}`}>
                {userActionMsg.msg}
              </span>
            )}
            <button
              onClick={async () => {
                const r = await onResetUserPassword(u.id);
                showMsg(u.id, r.message || r.error || 'Done', r.ok);
              }}
              className="px-2 py-1 text-xs font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
              Reset PW
            </button>
            {u.status === 'active' ? (
              <button
                onClick={async () => {
                  const r = await onSetUserStatus(u.id, 'inactive');
                  showMsg(u.id, r.message || r.error || 'Done', r.ok);
                }}
                className="px-2 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                Disable
              </button>
            ) : u.status !== 'rejected' ? (
              <button
                onClick={async () => {
                  const r = await onSetUserStatus(u.id, 'active');
                  showMsg(u.id, r.message || r.error || 'Done', r.ok);
                }}
                className="px-2 py-1 text-xs font-medium rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                Enable
              </button>
            ) : null}
          </div>

    }];

    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              User Management
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage all system users and their access
            </p>
          </div>
          <button
            onClick={() => setShowUserModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
            
            <UserPlusIcon className="h-4 w-4" />
            Add User
          </button>
        </div>

        {/* Registration Requests */}
        {(staffRegs.length > 0 || customerRegs.length > 0) &&
        <div className="mb-8 space-y-6">
            {staffRegs.length > 0 &&
          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            className="bg-amber-50 rounded-xl border border-amber-200 p-5">
            
                <h3 className="text-sm font-semibold text-amber-800 mb-3">
                  Staff Registration Requests ({staffRegs.length})
                </h3>
                <div className="space-y-2">
                  {staffRegs.map((reg) =>
              <div
                key={reg.id}
                className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-100">
                
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium text-slate-900">
                            {reg.name}
                          </p>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 capitalize">
                            {reg.role === 'warehouse' ?
                      'RDC Staff' :
                      'Logistics Staff'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {reg.email} â€¢ {reg.phone} â€¢ {reg.rdcLocation} â€¢
                          Submitted: {reg.submittedDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                    onClick={async () => {
                      const r = await onApproveUser(reg.id);
                      if (r.ok) setStaffRegs((prev) => prev.filter((x) => x.id !== reg.id));
                      else alert(r.error || 'Failed');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                    
                          <CheckCircleIcon className="h-3 w-3" /> Approve
                        </button>
                        <button
                    onClick={async () => {
                      const r = await onRejectUser(reg.id);
                      if (r.ok) setStaffRegs((prev) => prev.filter((x) => x.id !== reg.id));
                      else alert(r.error || 'Failed');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                    
                          <XCircleIcon className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </div>
              )}
                </div>
              </motion.div>
          }

            {customerRegs.length > 0 &&
          <motion.div
            initial={{
              opacity: 0,
              y: 16
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            className="bg-amber-50 rounded-xl border border-amber-200 p-5">
            
                <h3 className="text-sm font-semibold text-amber-800 mb-3">
                  Customer Store Registrations ({customerRegs.length})
                </h3>
                <div className="space-y-2">
                  {customerRegs.map((reg) =>
              <div
                key={reg.id}
                className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-100">
                
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {reg.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {reg.rdcLocation || 'Pending location'} â€¢ {reg.email} â€¢
                          Submitted: {reg.submittedDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                    onClick={async () => {
                      const r = await onApproveUser(reg.id);
                      if (r.ok) setCustomerRegs((prev) => prev.filter((x) => x.id !== reg.id));
                      else alert(r.error || 'Failed');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                    
                          <CheckCircleIcon className="h-3 w-3" /> Approve
                        </button>
                        <button
                    onClick={async () => {
                      const r = await onRejectUser(reg.id);
                      if (r.ok) setCustomerRegs((prev) => prev.filter((x) => x.id !== reg.id));
                      else alert(r.error || 'Failed');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                    
                          <XCircleIcon className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </div>
              )}
                </div>
              </motion.div>
          }
          </div>
        }

        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            All Users
          </h3>
        </div>
        <DataTable
          columns={userColumns}
          data={userAccounts}
          searchPlaceholder="Search users..." />
        

        {/* Create User Modal */}
        {showUserModal &&
        <>
            <div
            className="fixed inset-0 bg-black/40 z-50"
            onClick={() => setShowUserModal(false)} />
          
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
              
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-900">
                    Create New User
                  </h3>
                  <button
                  onClick={() => setShowUserModal(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  
                    <XIcon className="h-5 w-5" />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Full Name
                    </label>
                    <input
                    type="text"
                    placeholder="Enter full name"
                    value={createUserForm.fullName}
                    onChange={(e) => setCreateUserForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Email
                    </label>
                    <input
                    type="email"
                    placeholder="Enter email address"
                    value={createUserForm.email}
                    onChange={(e) => setCreateUserForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Phone
                    </label>
                    <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={createUserForm.phone}
                    onChange={(e) => setCreateUserForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />

                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Role
                    </label>
                    <select value={createUserForm.role} onChange={(e) => setCreateUserForm((prev) => ({ ...prev, role: e.target.value as '' | 'sales' | 'warehouse' | 'logistics' | 'manager' }))} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                      <option value="">Select role...</option>
                      <option value="sales">Sales Representative</option>
                      <option value="warehouse">RDC Warehouse</option>
                      <option value="logistics">Logistics & Delivery</option>
                      <option value="manager">Head Office Manager</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Temporary Password
                    </label>
                    <input
                    type="password"
                    placeholder="Set temporary password"
                    value={createUserForm.password}
                    onChange={(e) => setCreateUserForm((prev) => ({ ...prev, password: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                  </div>
                </div>
                {createUserError ? <p className="text-xs text-red-600 mt-2">{createUserError}</p> : null}
                {createUserSuccess ? <p className="text-xs text-emerald-600 mt-2">{createUserSuccess}</p> : null}
                <div className="flex gap-2 mt-5">
                  <button
                  onClick={() => setShowUserModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                  
                    Cancel
                  </button>
                  <button
                  onClick={handleCreateUser}
                  disabled={isCreatingUser}
                  className="flex-1 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
                  
                    {isCreatingUser ? 'Creating...' : 'Create User'}
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        }
      </div>);

  }
  // â”€â”€â”€ ROLES â”€â”€â”€
  if (activeNav === 'Roles') {
    const roles = [
    {
      name: 'Retail Customer',
      key: 'customer',
      count: userAccounts.filter((u) => u.role === 'customer').length,
      permissions: [
      'Browse products',
      'Place orders',
      'Track deliveries',
      'View order history',
      'Manage billing'],

      color: 'bg-emerald-50 text-emerald-700'
    },
    {
      name: 'Sales Representative',
      key: 'sales',
      count: userAccounts.filter((u) => u.role === 'sales').length,
      permissions: [
      'View live inventory',
      'Create orders',
      'Reserve stock',
      'Manage customer orders'],

      color: 'bg-blue-50 text-blue-700'
    },
    {
      name: 'RDC Warehouse',
      key: 'warehouse',
      count: userAccounts.filter((u) => u.role === 'warehouse').length,
      permissions: [
      'Manage inventory',
      'Stock in/out',
      'Process transfers',
      'Handle returns',
      'Order processing',
      'Delivery prep'],

      color: 'bg-amber-50 text-amber-700'
    },
    {
      name: 'Logistics & Delivery',
      key: 'logistics',
      count: userAccounts.filter((u) => u.role === 'logistics').length,
      permissions: [
      'Schedule deliveries',
      'Assign drivers',
      'Monitor routes',
      'Update delivery status',
      'Manage delays',
      'Proof of delivery'],

      color: 'bg-cyan-50 text-cyan-700'
    },
    {
      name: 'Head Office Manager',
      key: 'manager',
      count: userAccounts.filter((u) => u.role === 'manager').length,
      permissions: [
      'View analytics',
      'Generate reports',
      'Monitor performance',
      'Manage customers',
      'Manage promotions',
      'Supply chain monitoring'],

      color: 'bg-violet-50 text-violet-700'
    },
    {
      name: 'System Admin',
      key: 'admin',
      count: userAccounts.filter((u) => u.role === 'admin').length,
      permissions: [
      'Full system access',
      'Manage users & roles',
      'System configuration',
      'Security & audit',
      'Data management',
      'Notification config'],

      color: 'bg-red-50 text-red-700'
    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Roles & Permissions
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Define and manage user roles and their access levels
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role, i) =>
          <motion.div
            key={role.key}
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
              delay: i * 0.06
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            
              <div className="flex items-center justify-between mb-3">
                <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${role.color}`}>
                
                  {role.name}
                </span>
                <span className="text-xs text-slate-500">
                  {role.count} users
                </span>
              </div>
              <ul className="space-y-1.5">
                {role.permissions.map((perm) =>
              <li
                key={perm}
                className="flex items-center gap-2 text-xs text-slate-600">
                
                    <span className="h-1 w-1 rounded-full bg-slate-400" />
                    {perm}
                  </li>
              )}
              </ul>
            </motion.div>
          )}
        </div>
      </div>);

  }
  // â”€â”€â”€ PRODUCTS â”€â”€â”€
  if (activeNav === 'Products') {
    const productColumns: Column<(typeof allProducts)[0]>[] = [
    {
      key: 'sku',
      header: 'SKU',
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
            <p className="text-xs text-slate-500">{p.category}</p>
          </div>

    },
    {
      key: 'price',
      header: 'Price',
      sortable: true,
      render: (p) => <span>â‚±{p.price.toFixed(2)}</span>
    },
    {
      key: 'stock',
      header: 'Stock',
      sortable: true,
      render: (p) =>
      <span className="font-medium">{p.stock.toLocaleString()}</span>

    },
    {
      key: 'rdcLocation',
      header: 'RDC'
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) =>
      <div className="flex items-center gap-1.5">
            <button
              onClick={() => openEditProductModal(p)}
              className="px-2 py-1 text-xs font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
              Edit
            </button>
            <button
              onClick={() => handleRemoveProduct(p.id, p.name)}
              className="px-2 py-1 text-xs font-medium rounded-md bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
              Remove
            </button>
          </div>

    }];

    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Product Catalogue
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage the product catalogue
            </p>
          </div>
          <button
            onClick={openAddProductModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
            
            <PackageIcon className="h-4 w-4" />
            Add Product
          </button>
        </div>
        <DataTable
          columns={productColumns}
          data={allProducts}
          searchPlaceholder="Search products..." />
        

        {/* Add Product Modal */}
        {showAddProduct &&
        <>
            <div
            className="fixed inset-0 bg-black/40 z-50"
            onClick={() => setShowAddProduct(false)} />
          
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
              className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
              
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingProductId ? 'Edit Product' : 'Add New Product'}
                  </h3>
                  <button
                  onClick={() => setShowAddProduct(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  
                    <XIcon className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Product Name
                      </label>
                      <input
                      type="text"
                      value={newProduct.name}
                      onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        name: e.target.value
                      })
                      }
                      placeholder="e.g. NescafÃ© Classic 200g"
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                    
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Category
                      </label>
                      <select
                      value={newProduct.category}
                      onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        category: e.target.value
                      })
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                      
                        <option value="">Select category...</option>
                        {productCategories.map((category) => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">
                          Price (â‚±)
                        </label>
                        <input
                        type="number"
                        value={newProduct.price}
                        onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          price: e.target.value
                        })
                        }
                        placeholder="0.00"
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                      
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">
                          Initial Stock
                        </label>
                        <input
                        type="number"
                        value={newProduct.stock}
                        onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          stock: e.target.value
                        })
                        }
                        placeholder="0"
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                      
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        SKU
                      </label>
                      <div className="flex gap-2">
                        <input
                        type="text"
                        value={newProduct.sku}
                        onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          sku: e.target.value
                        })
                        }
                        placeholder="e.g. NES-CLA-200"
                        className="flex-1 px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                      
                        <button
                        onClick={() =>
                        setNewProduct({
                          ...newProduct,
                          sku: `PRD-${Math.floor(Math.random() * 10000).
                          toString().
                          padStart(4, '0')}`
                        })
                        }
                        className="px-3 py-2.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors">
                        
                          Generate
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        RDC Location
                      </label>
                      <select
                      value={newProduct.rdcLocation}
                      onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        rdcLocation: e.target.value
                      })
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                      
                        <option value="">Select RDC...</option>
                        {rdcLocations.map((rdc) => (
                          <option key={rdc} value={rdc}>{rdc}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Product Image
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newProduct.imageUrl}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              imageUrl: e.target.value
                            })
                          }
                          placeholder="Image URL"
                          className="flex-1 px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                        <label className="px-3 py-2.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer">
                          {imageUploading ? 'Uploading...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => handleProductImageUpload(e.target.files?.[0] || null)}
                            disabled={imageUploading}
                          />
                        </label>
                      </div>
                    
                    </div>
                    <div className="h-48 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center overflow-hidden relative">
                      {newProduct.imageUrl ?
                    <img
                      src={newProduct.imageUrl}
                      alt="Product preview"
                      className="h-full w-full object-contain p-2"
                      onError={(e) => {
                        ;(e.target as HTMLImageElement).src =
                        'https://via.placeholder.com/150?text=Invalid+Image';
                      }} /> :


                    <>
                          <ImageIcon className="h-8 w-8 text-slate-400 mb-2" />
                          <p className="text-xs text-slate-500 font-medium">
                            Image Preview
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Enter a valid URL above
                          </p>
                        </>
                    }
                    </div>
                  </div>
                </div>

                {productError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {productError}
                  </div>
                )}
                {productSuccess && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    {productSuccess}
                  </div>
                )}

                <div className="flex gap-2 mt-8 pt-4 border-t border-slate-100">
                  <button
                  onClick={() => {
                    setShowAddProduct(false);
                    resetProductForm();
                  }}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                  
                    Cancel
                  </button>
                  <button
                  onClick={handleSaveProduct}
                  disabled={productSaving || imageUploading}
                  className="flex-1 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
                  
                    {productSaving ? 'Saving...' : editingProductId ? 'Save Changes' : 'Add Product'}
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        }
      </div>);

  }
  // â”€â”€â”€ PROMOTIONS â”€â”€â”€
  if (activeNav === 'Promotions') {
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
            onClick={openCreatePromotion}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
            
            <PlusIcon className="h-4 w-4" /> Create Promotion
          </button>
        </div>

        {showCreatePromo &&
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
              {editingPromotionId ? 'Edit Promotion' : 'New Promotion'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Promotion Name
                </label>
                <input
                type="text"
                value={promotionForm.name}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Summer Sale"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Type
                </label>
                <select
                  value={promotionForm.type}
                  onChange={(e) => setPromotionForm((prev) => ({ ...prev, type: e.target.value as 'percentage' | 'fixed' | 'bundle' }))}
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
                value={promotionForm.value}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, value: e.target.value }))}
                placeholder="e.g. 10"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Min. Order Quantity
                </label>
                <input
                type="number"
                value={promotionForm.minOrder}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, minOrder: e.target.value }))}
                placeholder="e.g. 12"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Start Date
                </label>
                <input
                type="date"
                value={promotionForm.startDate}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  End Date
                </label>
                <input
                type="date"
                value={promotionForm.endDate}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
              
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Description
                </label>
                <textarea
                rows={2}
                value={promotionForm.description}
                onChange={(e) => setPromotionForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the promotion..."
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 resize-none" />
              
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  Apply Promotion To
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPromotionForm((prev) => ({ ...prev, applyTo: 'all', applicableProducts: [] }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${promotionForm.applyTo === 'all' ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    All Products
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromotionForm((prev) => ({ ...prev, applyTo: 'specific' }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${promotionForm.applyTo === 'specific' ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    Specific Products
                  </button>
                </div>
              </div>
              {promotionForm.applyTo === 'specific' && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-2">
                    Select Products
                  </label>
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    {allProducts.length === 0 ? (
                      <p className="text-xs text-slate-500">No products available.</p>
                    ) : (
                      allProducts.map((product) => (
                        <label key={product.id} className="flex items-start gap-3 rounded-lg bg-white px-3 py-2 border border-slate-100 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={promotionForm.applicableProducts.includes(product.id)}
                            onChange={() => togglePromotionProduct(product.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900">{product.name}</p>
                            <p className="text-xs text-slate-500">{product.sku} • {product.category}</p>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            {promotionError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {promotionError}
              </div>
            )}
            {promotionSuccess && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {promotionSuccess}
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <button
              onClick={handleSavePromotion}
              disabled={promotionSaving}
              className="px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors">
              
                {promotionSaving ? 'Saving...' : editingPromotionId ? 'Save Promotion' : 'Create Promotion'}
              </button>
              <button
              onClick={() => {
                setShowCreatePromo(false);
                resetPromotionForm();
              }}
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
                    <p className="text-[11px] text-slate-500 mt-2">
                      Applies to: {formatPromotionProducts(promo.applicableProducts)}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-teal-700">
                        {promo.type === 'percentage' ?
                    `${promo.value}%` :
                    `â‚±${promo.value}`}
                      </span>
                      <span className="text-xs text-slate-500">
                        {promo.startDate} â€” {promo.endDate}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => openEditPromotion(promo)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePromotion(promo.id, promo.name)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                        Delete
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
                    <p className="text-[11px] text-slate-500 mt-2">
                      Applies to: {formatPromotionProducts(promo.applicableProducts)}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-blue-700">
                        {promo.type === 'percentage' ?
                    `${promo.value}%` :
                    `â‚±${promo.value}`}
                      </span>
                      <span className="text-xs text-slate-500">
                        Starts: {promo.startDate}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => openEditPromotion(promo)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePromotion(promo.id, promo.name)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                        Delete
                      </button>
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
                    <p className="text-[11px] text-slate-500 mt-2">
                      Applies to: {formatPromotionProducts(promo.applicableProducts)}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => openEditPromotion(promo)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePromotion(promo.id, promo.name)}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                        Delete
                      </button>
                    </div>
                  </div>
              )}
              </div>
            </div>
          }
        </div>
      </div>);

  }
  // â”€â”€â”€ SETTINGS â”€â”€â”€
  if (activeNav === 'Settings') {
    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">System Settings</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure platform settings and preferences
          </p>
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              General Settings
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Platform Name
                </label>
                <input
                  type="text"
                  defaultValue="IslandLink Sales Distribution Network"
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Default Currency
                </label>
                <select className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400">
                  <option>PHP - Philippine Peso (â‚±)</option>
                  <option>USD - US Dollar ($)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Low Stock Threshold
                </label>
                <input
                  type="number"
                  defaultValue={100}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Auto Stock Reservation
                  </p>
                  <p className="text-xs text-slate-500">
                    Automatically reserve stock when orders are created
                  </p>
                </div>
                <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Real-time Notifications
                  </p>
                  <p className="text-xs text-slate-500">
                    Send push notifications for stock and order updates
                  </p>
                </div>
                <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Gateway */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Payment Gateway
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    GCash
                  </span>
                </div>
                <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    Maya
                  </span>
                </div>
                <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    Bank Transfer
                  </span>
                </div>
                <div className="h-6 w-11 bg-teal-500 rounded-full relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    Credit Card
                  </span>
                </div>
                <div className="h-6 w-11 bg-slate-300 rounded-full relative cursor-pointer">
                  <div className="absolute left-0.5 top-0.5 h-5 w-5 bg-white rounded-full shadow-sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Parameters */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Delivery Parameters
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Max Delivery Distance (km)
                </label>
                <input
                  type="number"
                  defaultValue={150}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Delivery Window (hours)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="time"
                    defaultValue="06:00"
                    className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                  <input
                    type="time"
                    defaultValue="18:00"
                    className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                  
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Default Vehicle Capacity (tons)
                </label>
                <input
                  type="number"
                  defaultValue={4}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400" />
                
              </div>
            </div>
          </div>
        </div>
      </div>);

  }
  // â”€â”€â”€ ACTIVITY LOG â”€â”€â”€
  if (activeNav === 'Activity Log') {
    const logColumns: Column<(typeof activityLog)[0]>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      render: (l) =>
      <span className="text-xs font-mono text-slate-500">
            {l.timestamp}
          </span>

    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      render: (l) =>
      <span className="text-sm font-medium text-slate-900">{l.action}</span>

    },
    {
      key: 'user',
      header: 'User',
      sortable: true
    },
    {
      key: 'role',
      header: 'Role',
      render: (l) =>
      <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
            {l.role}
          </span>

    },
    {
      key: 'details',
      header: 'Details',
      render: (l) =>
      <span className="text-xs text-slate-500">{l.details}</span>

    }];

    return (
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Activity Log</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor all platform activity and user actions
          </p>
        </div>
        <DataTable
          columns={logColumns}
          data={activityLog}
          searchPlaceholder="Search activity..." />
        
      </div>);

  }
  // â”€â”€â”€ DASHBOARD â”€â”€â”€
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Admin Dashboard</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          System administration overview
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard
          title="Total Users"
          value={`${userAccounts.length}`}
          change="+2"
          trend="up"
          icon={UsersIcon}
          color="teal"
          index={0} />
        
        <KPICard
          title="Active Users"
          value={`${activeUsers}`}
          icon={ActivityIcon}
          color="emerald"
          index={1} />
        
        <KPICard
          title="System Roles"
          value="6"
          icon={ShieldIcon}
          color="blue"
          index={2} />
        
        <KPICard
          title="Products"
          value={`${allProducts.length}`}
          icon={PackageIcon}
          color="violet"
          index={3} />
        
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
          
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Recent Activity
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {activityLog.slice(0, 6).map((log) =>
            <div key={log.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {log.action}
                    </p>
                    <p className="text-xs text-slate-500">
                      {log.user} ({log.role})
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {log.timestamp}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{log.details}</p>
              </div>
            )}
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
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            User Status Overview
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-sm text-slate-700">Active Users</span>
              </div>
              <span className="text-sm font-bold text-slate-900">
                {activeUsers}
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{
                  width: `${activeUsers / userAccounts.length * 100}%`
                }} />
              
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-slate-400" />
                <span className="text-sm text-slate-700">Inactive Users</span>
              </div>
              <span className="text-sm font-bold text-slate-900">
                {inactiveUsers}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-red-500" />
                <span className="text-sm text-slate-700">Suspended Users</span>
              </div>
              <span className="text-sm font-bold text-slate-900">
                {suspendedUsers}
              </span>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wider">
              Users by Role
            </h4>
            <div className="space-y-2">
              {(
              [
              'customer',
              'sales',
              'warehouse',
              'logistics',
              'manager',
              'admin'] as
              const).
              map((role) => {
                const count = userAccounts.filter((u) => u.role === role).length;
                return (
                  <div key={role} className="flex items-center justify-between">
                    <span className="text-xs text-slate-600 capitalize">
                      {role}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      {count}
                    </span>
                  </div>);

              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>);

}
