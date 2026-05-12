import { useState } from 'react';
import { useAppState } from './hooks/useAppState';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { WarehouseDashboard } from './pages/WarehouseDashboard';
import { LogisticsDashboard } from './pages/LogisticsDashboard';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { AppErrorBoundary } from './components/shared/AppErrorBoundary';
type AuthView = 'login' | 'register' | 'forgot-password';
export function App() {
  const state = useAppState();
  const [authView, setAuthView] = useState<AuthView>('login');
  const [openCartOnNav, setOpenCartOnNav] = useState(false);
  if (!state.isAuthenticated) {
    if (authView === 'register') {
      return <RegisterPage onRegister={state.register} onBackToLogin={() => setAuthView('login')} />;
    }
    if (authView === 'forgot-password') {
      return <ForgotPasswordPage onBackToLogin={() => setAuthView('login')} />;
    }
    return <LoginPage onLogin={state.login} onNavigateRegister={() => setAuthView('register')} onNavigateForgotPassword={() => setAuthView('forgot-password')} />;
  }
  const handleCartClick = () => {
    state.setActiveNav('Products');
    setOpenCartOnNav(true);
  };
  const handleNotificationClick = () => {
    state.setActiveNav('Notifications');
  };
  const renderDashboard = () => {
    switch (state.currentRole) {
      case 'customer':
        return <CustomerDashboard activeNav={state.activeNav} products={state.liveProducts} cart={state.cart} addToCart={state.addToCart} removeFromCart={state.removeFromCart} updateCartQuantity={state.updateCartQuantity} clearCart={state.clearCart} cartTotal={state.cartTotal} cartCount={state.cartCount} confirmOrder={state.confirmOrder} orders={state.orders} cancelOrder={state.cancelOrder} invoices={state.invoices} payments={state.payments} payInvoice={state.payInvoice} promotions={state.promotions} notifications={state.notifications} markAsRead={state.markAsRead} markAllAsRead={state.markAllAsRead} customers={state.customers} updateProfile={state.updateProfile} createCustomerComplaint={state.createCustomerComplaint} liveDrivers={state.liveDrivers} liveDeliverySchedules={state.liveDeliverySchedules} displayName={state.displayName} onNavChange={state.setActiveNav} openCartOnNav={openCartOnNav} onCartOpened={() => setOpenCartOnNav(false)} />;
      case 'warehouse':
        return <WarehouseDashboard activeNav={state.activeNav} products={state.liveProducts} orders={state.orders} updateOrderStatus={state.updateOrderStatus} liveDrivers={state.liveDrivers} assignDriverToOrder={state.assignDriverToOrder} liveDeliverySchedules={state.liveDeliverySchedules} scheduleDelivery={state.scheduleDelivery} inventoryTransactions={state.inventoryTransactions} lowStockRequests={state.lowStockRequests} warehouseActivityLogs={state.warehouseActivityLogs} stockTransferRequests={state.stockTransferRequests} rdcLocations={state.rdcLocations} updateDeliveryStatus={state.updateDeliveryStatus} reportDelay={state.reportDelay} reassignDeliveryDriver={state.reassignDeliveryDriver} liveDeliveryProofs={state.liveDeliveryProofs} collectPodSignature={state.collectPodSignature} uploadPodPhoto={state.uploadPodPhoto} completePod={state.completePod} optimizeRoutes={state.optimizeRoutes} applyRouteOptimization={state.applyRouteOptimization} updateProfile={state.updateProfile} displayName={state.displayName} notifications={state.notifications} unreadCount={state.unreadCount} markAsRead={state.markAsRead} markAllAsRead={state.markAllAsRead} createStockTransfer={state.createStockTransfer} updateStockTransferStatus={state.updateStockTransferStatus} createLowStockRequest={state.createLowStockRequest} adjustInventory={state.adjustInventory} updateRdcLocation={state.updateRdcLocation} />;
      case 'logistics':
        return <LogisticsDashboard activeNav={state.activeNav} orders={state.orders} liveDrivers={state.liveDrivers} vehicles={state.vehicles} updateOrderStatus={state.updateOrderStatus} assignDriverToOrder={state.assignDriverToOrder} updateDriverStatus={state.updateDriverStatus} liveDeliverySchedules={state.liveDeliverySchedules} liveDeliveryProofs={state.liveDeliveryProofs} updateDeliveryStatus={state.updateDeliveryStatus} reportDelay={state.reportDelay} reassignDeliveryDriver={state.reassignDeliveryDriver} collectPodSignature={state.collectPodSignature} uploadPodPhoto={state.uploadPodPhoto} completePod={state.completePod} optimizedRouteIds={state.optimizedRouteIds} markRouteOptimized={state.markRouteOptimized} markAllRoutesOptimized={state.markAllRoutesOptimized} optimizeRoutes={state.optimizeRoutes} applyRouteOptimization={state.applyRouteOptimization} notifications={state.notifications} unreadCount={state.unreadCount} markAsRead={state.markAsRead} markAllAsRead={state.markAllAsRead} updateProfile={state.updateProfile} displayName={state.displayName} />;
      case 'manager':
        return <ManagerDashboard activeNav={state.activeNav} products={state.liveProducts} complaints={state.complaints} setComplaints={state.setComplaints} promotions={state.promotions} setPromotions={state.setPromotions} stockTransferRequests={state.stockTransferRequests} orders={state.orders} customers={state.customers} pendingRegistrations={state.pendingRegistrations} monthlySalesData={state.monthlySalesData} categoryDistribution={state.categoryDistribution} rdcPerformance={state.rdcPerformance} topProducts={state.topProducts} demandForecast={state.demandForecast} onApproveUser={state.approveUser} onRejectUser={state.rejectUser} onCreatePromotion={state.createPromotion} onUpdatePromotion={state.updatePromotion} onRemovePromotion={state.removePromotion} onUpdateProfile={state.updateProfile} displayName={state.displayName} />;
      case 'admin':
        return <AdminDashboard activeNav={state.activeNav} userAccounts={state.userAccounts} products={state.liveProducts} productCategories={state.productCategories} rdcLocations={state.rdcLocations.map((r) => r.name)} auditLogEntries={state.auditLogEntries} systemBackups={state.systemBackups} adminSystemSettings={state.adminSystemSettings} adminSecuritySettings={state.adminSecuritySettings} adminRoles={state.adminRoles} notificationRules={state.notificationRules} pendingRegistrations={state.pendingRegistrations} promotions={state.promotions} onCreateUser={state.registerStaff} onUpdateProfile={state.updateProfile} notifications={state.notifications} onMarkAsRead={state.markAsRead} onMarkAllAsRead={state.markAllAsRead} onApproveUser={state.approveUser} onRejectUser={state.rejectUser} onResetUserPassword={state.resetUserPassword} onSetUserStatus={state.setUserStatus} onCreateProduct={state.createProduct} onUpdateProduct={state.updateProduct} onRemoveProduct={state.removeProduct} onUploadProductImage={state.uploadProductImage} onCreatePromotion={state.createPromotion} onUpdatePromotion={state.updatePromotion} onRemovePromotion={state.removePromotion} onUpdateAdminSystemSettings={state.updateAdminSystemSettings} onUpdateAdminSecuritySettings={state.updateAdminSecuritySettings} onCreateAdminRole={state.createAdminRole} onUpdateAdminRole={state.updateAdminRole} onDeleteAdminRole={state.deleteAdminRole} onCreateNotificationRule={state.createNotificationRule} onUpdateNotificationRule={state.updateNotificationRule} onDeleteNotificationRule={state.deleteNotificationRule} onCreateSystemBackup={state.createSystemBackup} onRestoreSystemBackup={state.restoreSystemBackup} onDeleteSystemBackup={state.deleteSystemBackup} onDeleteAuditLogEntry={state.deleteAuditLogEntry} />;
      default:
        return null;
    }
  };
  return <AppErrorBoundary>
      <DashboardLayout currentRole={state.currentRole} activeNav={state.activeNav} onNavChange={state.setActiveNav} onRoleChange={state.switchRole} sidebarOpen={state.sidebarOpen} onToggleSidebar={state.toggleSidebar} onCloseSidebar={() => state.setSidebarOpen(false)} notifications={state.notifications} unreadCount={state.unreadCount} onMarkAsRead={state.markAsRead} onMarkAllAsRead={state.markAllAsRead} cartCount={state.currentRole === 'customer' ? state.cartCount : undefined} onCartClick={state.currentRole === 'customer' ? handleCartClick : undefined} onNotificationClick={(state.currentRole === 'admin' || state.currentRole === 'manager' || state.currentRole === 'warehouse' || state.currentRole === 'logistics') ? undefined : handleNotificationClick} onLogout={state.logout} displayName={state.displayName}>
        {renderDashboard()}
      </DashboardLayout>
    </AppErrorBoundary>;
}