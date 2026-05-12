import React from 'react';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { type UserRole, type Notification } from '../../types/domain';
interface DashboardLayoutProps {
  children: React.ReactNode;
  currentRole: UserRole;
  activeNav: string;
  onNavChange: (nav: string) => void;
  onRoleChange: (role: UserRole) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onCloseSidebar: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  cartCount?: number;
  onCartClick?: () => void;
  onNotificationClick?: () => void;
  onLogout?: () => void;
  displayName?: string;
}
export function DashboardLayout({
  children,
  currentRole,
  activeNav,
  onNavChange,
  onRoleChange,
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  cartCount,
  onCartClick,
  onNotificationClick,
  onLogout,
  displayName
}: DashboardLayoutProps) {
  const fallbackNames: Record<UserRole, string> = {
    customer: 'Customer',
    sales: 'Sales Rep',
    warehouse: 'Warehouse Staff',
    logistics: 'Logistics Staff',
    manager: 'Manager',
    admin: 'Admin'
  };
  const profileNavMap: Record<UserRole, string> = {
    customer: 'Account',
    warehouse: 'RDC Profile',
    logistics: 'Profile',
    manager: 'Profile',
    admin: 'Profile',
    sales: 'Profile'
  };

  const searchableNavItems: Record<UserRole, string[]> = {
    customer: ['Dashboard', 'Products', 'My Orders', 'Track Delivery', 'Billing', 'Account', 'Notifications'],
    warehouse: ['Dashboard', 'Order Processing', 'Driver Assignment', 'Inventory', 'Low Stock Alerts', 'Transfers', 'Order History', 'Delivery Scheduling', 'Returns', 'Audit Reports', 'RDC Profile'],
    logistics: ['Dashboard', 'Deliveries', 'Schedule', 'Drivers', 'Routes', 'Tracking', 'Delay Management', 'Proof of Delivery', 'Profile'],
    manager: ['Dashboard', 'Analytics', 'Sales Reports', 'Inventory Reports', 'Performance', 'Supply Chain', 'Customer Mgmt', 'Promotions', 'Profile'],
    admin: ['Dashboard', 'Notifications', 'Users', 'Products', 'Promotions', 'System Config', 'Security', 'Data Management', 'Profile'],
    sales: ['Dashboard', 'Analytics', 'Sales Reports', 'Inventory Reports', 'Performance', 'Supply Chain']
  };

  const handleSearchNavigate = (targetNav: string) => {
    onNavChange(targetNav);
  };

  const handleProfileClick = () => {
    onNavChange(profileNavMap[currentRole]);
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        currentRole={currentRole}
        activeNav={activeNav}
        onNavChange={onNavChange}
        onRoleChange={onRoleChange}
        isOpen={sidebarOpen}
        onClose={onCloseSidebar}
        onLogout={onLogout} />
      
      <div className="lg:ml-64">
        <TopHeader
          currentRole={currentRole}
          onToggleSidebar={onToggleSidebar}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkAsRead={onMarkAsRead}
          onMarkAllAsRead={onMarkAllAsRead}
          cartCount={cartCount}
          onCartClick={onCartClick}
          onNotificationClick={onNotificationClick}
          userName={displayName || fallbackNames[currentRole]}
          onRoleChange={onRoleChange}
          searchOptions={searchableNavItems[currentRole]}
          onSearchNavigate={handleSearchNavigate}
          onProfileClick={handleProfileClick} />
        
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>);

}
