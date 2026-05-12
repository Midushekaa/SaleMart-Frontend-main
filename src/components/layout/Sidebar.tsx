import React from 'react';
import { type UserRole } from '../../types/domain';
import {
  LayoutDashboardIcon,
  PackageIcon,
  ShoppingCartIcon,
  TruckIcon,
  HistoryIcon,
  BarChart3Icon,
  UsersIcon,
  SettingsIcon,
  WarehouseIcon,
  ArrowLeftRightIcon,
  RotateCcwIcon,
  MapPinIcon,
  CalendarIcon,
  BellIcon,
  FileTextIcon,
  PieChartIcon,
  GaugeIcon,
  BoxIcon,
  XIcon,
  UserIcon,
  ReceiptIcon,
  ClipboardCheckIcon,
  PackageCheckIcon,
  ScanLineIcon,
  AlertTriangleIcon,
  CameraIcon,
  UserCheckIcon,
  TagIcon,
  LinkIcon,
  ShieldAlertIcon,
  DatabaseIcon,
  NavigationIcon,
  MessageSquareIcon,
  LogOutIcon } from
'lucide-react';
interface NavItem {
  label: string;
  icon: typeof BoxIcon;
}
const navConfig: Record<UserRole, NavItem[]> = {
  customer: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Products',
    icon: PackageIcon
  },
  {
    label: 'My Orders',
    icon: ShoppingCartIcon
  },
  {
    label: 'Track Delivery',
    icon: TruckIcon
  },
  {
    label: 'Billing',
    icon: ReceiptIcon
  },
  {
    label: 'Account',
    icon: UserIcon
  },
  {
    label: 'Notifications',
    icon: BellIcon
  }],

  warehouse: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Order Processing',
    icon: ClipboardCheckIcon
  },
  {
    label: 'Driver Assignment',
    icon: UserCheckIcon
  },
  {
    label: 'Inventory',
    icon: WarehouseIcon
  },
  {
    label: 'Low Stock Alerts',
    icon: AlertTriangleIcon
  },
  {
    label: 'Transfers',
    icon: ArrowLeftRightIcon
  },
  {
    label: 'Order History',
    icon: HistoryIcon
  },
  {
    label: 'Delivery Scheduling',
    icon: PackageCheckIcon
  },
  {
    label: 'Returns',
    icon: RotateCcwIcon
  },
  {
    label: 'Audit Reports',
    icon: FileTextIcon
  },
  {
    label: 'RDC Profile',
    icon: MapPinIcon
  }],

  logistics: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Deliveries',
    icon: TruckIcon
  },
  {
    label: 'Schedule',
    icon: CalendarIcon
  },
  {
    label: 'Drivers',
    icon: UsersIcon
  },
  {
    label: 'Routes',
    icon: NavigationIcon
  },
  {
    label: 'Tracking',
    icon: MapPinIcon
  },
  {
    label: 'Delay Management',
    icon: AlertTriangleIcon
  },
  {
    label: 'Proof of Delivery',
    icon: ClipboardCheckIcon
  },
  {
    label: 'Profile',
    icon: UserIcon
  }],

  manager: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Analytics',
    icon: BarChart3Icon
  },
  {
    label: 'Sales Reports',
    icon: FileTextIcon
  },
  {
    label: 'Inventory Reports',
    icon: PieChartIcon
  },
  {
    label: 'Performance',
    icon: GaugeIcon
  },
  {
    label: 'Supply Chain',
    icon: LinkIcon
  },
  {
    label: 'Customer Mgmt',
    icon: UsersIcon
  },
  {
    label: 'Promotions',
    icon: TagIcon
  },
  {
    label: 'Profile',
    icon: UserIcon
  }],

  admin: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Notifications',
    icon: BellIcon
  },
  {
    label: 'Users',
    icon: UsersIcon
  },
  {
    label: 'Products',
    icon: PackageIcon
  },
  {
    label: 'Promotions',
    icon: TagIcon
  },
  {
    label: 'System Config',
    icon: SettingsIcon
  },
  {
    label: 'Security',
    icon: ShieldAlertIcon
  },
  {
    label: 'Data Management',
    icon: DatabaseIcon
  },
  {
    label: 'Profile',
    icon: UserIcon
  }],

  sales: [
  {
    label: 'Dashboard',
    icon: LayoutDashboardIcon
  },
  {
    label: 'Analytics',
    icon: BarChart3Icon
  },
  {
    label: 'Sales Reports',
    icon: FileTextIcon
  },
  {
    label: 'Inventory Reports',
    icon: PieChartIcon
  },
  {
    label: 'Performance',
    icon: GaugeIcon
  },
  {
    label: 'Supply Chain',
    icon: LinkIcon
  }]

};
const roleLabels: Record<UserRole, string> = {
  customer: 'Retail Customer',
  warehouse: 'Regional Distribution Centers (RDC)',
  logistics: 'Logistics / Driver',
  manager: 'Store Manager',
  admin: 'System Administrator',
  sales: 'Sales Representative'
};
const roleColors: Record<UserRole, string> = {
  customer: 'bg-emerald-500',
  warehouse: 'bg-purple-500',
  logistics: 'bg-cyan-500',
  manager: 'bg-violet-500',
  admin: 'bg-red-500',
  sales: 'bg-orange-500'
};
interface SidebarProps {
  currentRole: UserRole;
  activeNav: string;
  onNavChange: (nav: string) => void;
  onRoleChange: (role: UserRole) => void;
  isOpen: boolean;
  onClose: () => void;
  onLogout?: () => void;
}
export function Sidebar({
  currentRole,
  activeNav,
  onNavChange,
  onRoleChange,
  isOpen,
  onClose,
  onLogout
}: SidebarProps) {
  const items = navConfig[currentRole] || navConfig.customer;
  const roleLabel = roleLabels[currentRole] || roleLabels.customer;
  const roleDotColor = roleColors[currentRole] || roleColors.customer;
  return (
    <>
      {isOpen &&
      <div
        className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        onClick={onClose} />

      }

      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-slate-900 z-50 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <img
              src="/pasted-image.png"
              alt="SaleMart Logo"
              className="h-10 w-auto object-contain" />
            
            <div>
              <h1 className="text-sm font-bold text-white tracking-wide">
                SaleMart
              </h1>
              <p className="text-[9px] text-slate-400 font-medium tracking-wider uppercase">
                A Fresh Approach
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close sidebar">
            
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/60">
            <span
              className={`h-2 w-2 rounded-full ${roleDotColor}`} />
            
            <span className="text-xs font-medium text-slate-300">
              {roleLabel}
            </span>
          </div>
        </div>

        <nav
          className="flex-1 px-3 py-2 overflow-y-auto"
          role="navigation"
          aria-label="Main navigation">
          
          <ul className="space-y-0.5">
            {items.map((item) => {
              const isActive = activeNav === item.label;
              return (
                <li key={item.label}>
                  <button
                    onClick={() => {
                      onNavChange(item.label);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${isActive ? 'bg-teal-500/10 text-teal-400 border-l-2 border-teal-400 ml-0' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
                    aria-current={isActive ? 'page' : undefined}>
                    
                    <item.icon
                      className={`h-[18px] w-[18px] flex-shrink-0 ${isActive ? 'text-teal-400' : ''}`} />
                    
                    {item.label}
                  </button>
                </li>);

            })}
          </ul>
        </nav>

        <div className="px-3 py-4 border-t border-slate-700/50">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            
            <LogOutIcon className="h-[18px] w-[18px] flex-shrink-0" />
            Logout
          </button>
        </div>
      </aside>
    </>);

}
