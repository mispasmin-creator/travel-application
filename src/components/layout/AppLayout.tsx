import React, { Suspense, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { ApiConfigModal } from '../common/ApiConfigModal';

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = (pathname: string): string => {
    switch (pathname) {
      case '/':
        return 'Executive Dashboard';
      case '/bookings':
        return 'Booking Details & Master Registry';
      case '/stage-1-indent':
        return 'Stage 1: Indent Form Processing';
      case '/stage-2-booking':
        return 'Stage 2: Booking of Ticket';
      case '/stage-3-travel':
        return 'Stage 3: Travel Completion & Cancellation';
      case '/stage-4-payment':
        return 'Stage 4: Payment Reconciliation';
      case '/stage-5-tally':
        return 'Stage 5: Tally Ledger Entry';
      case '/reports':
        return 'Reports & Analytics Export';
      case '/user-management':
        return 'User Management & Permissions';
      default:
        return 'Flight/Travel Booking Management System';
    }
  };

  return (
    <div className="h-screen flex bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
        <Navbar
          onToggleMobile={() => setMobileOpen(!mobileOpen)}
          onOpenSettings={() => setSettingsOpen(true)}
          title={getPageTitle(location.pathname)}
        />

        <main className="flex-1 min-w-0 overflow-hidden flex flex-col p-4 md:p-5 space-y-4">
          <Suspense fallback={<div role="status" className="text-sm text-slate-500">Loading page…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* API Configuration Modal */}
      <ApiConfigModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
