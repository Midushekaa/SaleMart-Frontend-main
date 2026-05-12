import React, { useEffect, useState, useRef } from 'react';
import {
  SearchIcon,
  BellIcon,
  MenuIcon,
  ShoppingCartIcon,
  XIcon,
  CheckCheckIcon } from
'lucide-react';
import { type UserRole, type Notification } from '../../types/domain';
const roleLabels: Record<UserRole, string> = {
  customer: 'Retail Customer',
  sales: 'Sales Representative',
  warehouse: 'Regional Distribution Centers (RDC)',
  logistics: 'Logistics & Delivery',
  manager: 'Head Office Manager',
  admin: 'System Admin'
};
const roleColors: Record<UserRole, string> = {
  customer: 'bg-emerald-100 text-emerald-700',
  sales: 'bg-blue-100 text-blue-700',
  warehouse: 'bg-purple-100 text-purple-700',
  logistics: 'bg-cyan-100 text-cyan-700',
  manager: 'bg-violet-100 text-violet-700',
  admin: 'bg-red-100 text-red-700'
};
const roleDotColors: Record<UserRole, string> = {
  customer: 'bg-emerald-500',
  sales: 'bg-blue-500',
  warehouse: 'bg-purple-500',
  logistics: 'bg-cyan-500',
  manager: 'bg-violet-500',
  admin: 'bg-red-500'
};
interface TopHeaderProps {
  currentRole: UserRole;
  onToggleSidebar: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  cartCount?: number;
  onCartClick?: () => void;
  onNotificationClick?: () => void;
  userName?: string;
  onRoleChange?: (role: UserRole) => void;
  onProfileClick?: () => void;
  searchOptions?: string[];
  onSearchNavigate?: (targetNav: string) => void;
}
export function TopHeader({
  currentRole,
  onToggleSidebar,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  cartCount = 0,
  onCartClick,
  onNotificationClick,
  userName = 'User',
  onRoleChange,
  onProfileClick,
  searchOptions = [],
  onSearchNavigate
}: TopHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const filteredSearchOptions = searchOptions
    .filter((item) => item.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    .slice(0, 6);

  const runSearchNavigate = (query: string) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized || !onSearchNavigate) {
      return;
    }

    const exactMatch = searchOptions.find((item) => item.toLowerCase() === normalized);
    const partialMatch = searchOptions.find((item) => item.toLowerCase().includes(normalized));
    const target = exactMatch || partialMatch;
    if (target) {
      onSearchNavigate(target);
      setShowSearchResults(false);
    }
  };
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const typeIcons: Record<string, string> = {
    'stock-alert': 'ðŸ“¦',
    'order-update': 'ðŸ›’',
    'delivery-status': 'ðŸšš',
    system: 'âš™ï¸',
    warning: 'âš ï¸'
  };
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-4 lg:px-6">
        {/* Left side */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0"
            aria-label="Toggle sidebar">
            
            <MenuIcon className="h-5 w-5" />
          </button>
          <div className="hidden sm:flex items-center relative flex-1 max-w-xs lg:max-w-sm">
            <div className="relative w-full" ref={searchRef}>
              <SearchIcon className="absolute left-3 h-4 w-4 text-slate-400 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search orders, products..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(true);
              }}
              onFocus={() => setShowSearchResults(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runSearchNavigate(searchQuery);
                }
                if (e.key === 'Escape') {
                  setShowSearchResults(false);
                }
              }}
              className="w-full pl-9 pr-16 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-colors" />
              <button
                onClick={() => runSearchNavigate(searchQuery)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 rounded-md hover:bg-teal-100 transition-colors">
                Go
              </button>

              {showSearchResults && searchQuery.trim() && filteredSearchOptions.length > 0 && <div className="absolute z-40 mt-1.5 w-full bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
                  {filteredSearchOptions.map((item) => <button key={item} onClick={() => {
                setSearchQuery(item);
                runSearchNavigate(item);
              }} className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors">
                      {item}
                    </button>)}
                </div>}
            </div>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {/* Cart (customer only) */}
          {currentRole === 'customer' &&
          <button
            onClick={onCartClick}
            className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label={`Shopping cart with ${cartCount} items`}>
            
              <ShoppingCartIcon className="h-5 w-5" />
              {cartCount > 0 &&
            <span className="absolute -top-0.5 -right-0.5 h-4.5 min-w-[18px] flex items-center justify-center rounded-full bg-teal-500 text-white text-[10px] font-bold px-1">
                  {cartCount}
                </span>
            }
            </button>
          }

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                if (onNotificationClick) {
                  onNotificationClick();
                } else {
                  setNotifOpen(!notifOpen);
                }
              }}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label={`Notifications, ${unreadCount} unread`}>
              
              <BellIcon className="h-5 w-5" />
              {unreadCount > 0 &&
              <span className="absolute -top-0.5 -right-0.5 h-4.5 min-w-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold px-1">
                  {unreadCount}
                </span>
              }
            </button>

            {notifOpen &&
            <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 max-w-80 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Notifications
                  </h3>
                  {unreadCount > 0 &&
                <button
                  onClick={onMarkAllAsRead}
                  className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-700 font-medium">
                  
                      <CheckCheckIcon className="h-3 w-3" />
                      Mark all read
                    </button>
                }
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ?
                <div className="px-4 py-8 text-center text-sm text-slate-400">
                      No notifications
                    </div> :

                notifications.slice(0, 6).map((notif) =>
                <button
                  key={notif.id}
                  onClick={() => onMarkAsRead(notif.id)}
                  className={`w-full text-left px-4 py-3 border-b border-slate-50 transition-colors hover:bg-slate-50 ${!notif.read ? 'bg-teal-50/30' : ''}`}>
                  
                        <div className="flex gap-3">
                          <span className="text-base flex-shrink-0 mt-0.5">
                            {typeIcons[notif.type] || 'ðŸ“Œ'}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p
                          className={`text-xs font-semibold truncate ${!notif.read ? 'text-slate-900' : 'text-slate-600'}`}>
                          
                                {notif.title}
                              </p>
                              {!notif.read &&
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-500 flex-shrink-0" />
                        }
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                              {notif.message}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              {notif.timestamp}
                            </p>
                          </div>
                        </div>
                      </button>
                )
                }
                </div>
                {onNotificationClick &&
              <div className="border-t border-slate-100">
                    <button
                  onClick={() => {
                    onNotificationClick();
                    setNotifOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-purple-600 hover:bg-purple-50 transition-colors text-center">
                  
                      View All Notifications
                    </button>
                  </div>
              }
              </div>
            }
          </div>

          {/* Divider */}
          <div className="h-6 w-px bg-slate-200 mx-0.5 sm:mx-1 hidden sm:block" />

          {/* User Profile */}
          <button
            onClick={onProfileClick}
            className="flex items-center gap-1.5 sm:gap-2.5 px-1.5 sm:px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label="View profile">
            
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-slate-700 flex items-center justify-center text-white text-[10px] sm:text-xs font-bold flex-shrink-0">
              {userName.
              split(' ').
              map((n) => n[0]).
              join('').
              slice(0, 2)}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-slate-900 leading-tight">
                {userName}
              </p>
              <span
                className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${roleColors[currentRole]}`}>
                
                {roleLabels[currentRole]}
              </span>
            </div>
          </button>
        </div>
      </div>
    </header>);

}
