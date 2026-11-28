import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSpreadsheet,
  FileText,
  Ticket,
  PlaneTakeoff,
  CreditCard,
  BookCheck,
  FileBarChart2,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Building2,
  Settings,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  isPendingStage1,
  isPendingStage2,
  isPendingStage3,
  isPendingStage4,
  isPendingStage5,
} from '../../utils/columns';
import { UserPermissions } from '../../types';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenSettings: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItemConfig {
  to: string;
  label: string;
  icon: React.ElementType;
  permission?: keyof UserPermissions;
  getBadgeCount?: (bookings: any[]) => number;
  badgeTheme?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  onOpenSettings,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { user, logout, hasPermission } = useAuth();
  const { bookings } = useData();

  // Pending counts for live badges
  const pendingS1 = bookings.filter(isPendingStage1).length;
  const pendingS2 = bookings.filter(isPendingStage2).length;
  const pendingS3 = bookings.filter(isPendingStage3).length;
  const pendingS4 = bookings.filter(isPendingStage4).length;
  const pendingS5 = bookings.filter(isPendingStage5).length;

  const navItems: NavItemConfig[] = [
    {
      to: '/',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/bookings',
      label: 'Booking Details',
      icon: FileSpreadsheet,
      permission: 'bookingDetails',
      getBadgeCount: (b) => b.length,
      badgeTheme: 'slate',
    },
    {
      to: '/stage-1-indent',
      label: 'Indent Form',
      icon: FileText,
      permission: 'indentForm',
      getBadgeCount: () => pendingS1,
      badgeTheme: 'indigo',
    },
    {
      to: '/stage-2-booking',
      label: 'Ticket Booking',
      icon: Ticket,
      permission: 'bookingOfTicket',
      getBadgeCount: () => pendingS2,
      badgeTheme: 'amber',
    },
    {
      to: '/stage-3-travel',
      label: 'Travel / Cancel',
      icon: PlaneTakeoff,
      permission: 'travelCancelled',
      getBadgeCount: () => pendingS3,
      badgeTheme: 'indigo',
    },
    {
      to: '/stage-4-payment',
      label: 'Get Payment',
      icon: CreditCard,
      permission: 'getPayment',
      getBadgeCount: () => pendingS4,
      badgeTheme: 'amber',
    },
    {
      to: '/stage-5-tally',
      label: 'Tally Entry',
      icon: BookCheck,
      permission: 'tallyEntry',
      getBadgeCount: () => pendingS5,
      badgeTheme: 'slate',
    },
    {
      to: '/reports',
      label: 'Reports & Export',
      icon: FileBarChart2,
    },
    {
      to: '/user-management',
      label: 'User Management',
      icon: UserCog,
      permission: 'userManagement',
    },
  ];

  // Filter items based on logged-in user permissions
  const visibleNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden animate-fade-in"
        />
      )}

      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200 shadow-2xs transition-all duration-200 ease-out h-full shrink-0 ${
          collapsed ? 'w-18' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img src="/logo.png" alt="Logo" className="w-8 h-8 rounded-lg object-cover shadow-xs shrink-0" />
            {!collapsed && (
              <div className="truncate">
                <span className="block text-sm font-bold text-slate-900 tracking-tight leading-tight">
                  Travel FMS
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>


        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {visibleNavItems.map((item) => {
            const count = item.getBadgeCount ? item.getBadgeCount(bookings) : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all group select-none ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold border-r-2 border-indigo-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  } ${collapsed ? 'justify-center px-2' : 'justify-between'}`
                }
                title={collapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <item.icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-105" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!collapsed && count !== undefined && count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full font-mono shrink-0 ${
                      item.badgeTheme === 'indigo'
                        ? 'bg-indigo-100 text-indigo-700'
                        : item.badgeTheme === 'amber'
                        ? 'bg-amber-100 text-amber-700'
                        : item.badgeTheme === 'rose'
                        ? 'bg-rose-100 text-rose-700'
                        : item.badgeTheme === 'emerald'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-3 border-t border-slate-200 space-y-2 shrink-0 bg-slate-50/50">
          {/* Settings / API Config */}
          <button
            onClick={onOpenSettings}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Backend Settings"
          >
            <Settings className="w-4 h-4 shrink-0 text-slate-400" />
            {!collapsed && <span>Backend Settings</span>}
          </button>

          {/* User Profile Card */}
          {user && (
            <div
              className={`flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200 shadow-2xs ${
                collapsed ? 'justify-center p-1.5' : ''
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                {user.username.slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="truncate flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate leading-tight">
                    {user.username}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate capitalize font-medium">
                    {user.role || 'Staff'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Logout Button */}
          <button
            onClick={logout}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Logout"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
