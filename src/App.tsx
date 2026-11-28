import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { BookingDetails } from './pages/BookingDetails';
import { Stage1Indent } from './pages/Stage1Indent';
import { Stage2Booking } from './pages/Stage2Booking';
import { Stage3Travel } from './pages/Stage3Travel';
import { Stage4Payment } from './pages/Stage4Payment';
import { Stage5Tally } from './pages/Stage5Tally';
import { Reports } from './pages/Reports';
import { UserManagement } from './pages/UserManagement';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { UserPermissions } from './types';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode; permission?: keyof UserPermissions }> = ({
  children,
  permission,
}) => {
  const { isAuthenticated, hasPermission } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Access Restricted</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your account does not have permission to view or manage this workflow stage. Contact your system administrator to update permissions in Google Sheets.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <DataProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: '#0f172a',
                color: '#fff',
                fontSize: '13px',
                borderRadius: '12px',
                padding: '12px 16px',
              },
            }}
          />

          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route
                path="bookings"
                element={
                  <ProtectedRoute permission="bookingDetails">
                    <BookingDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="stage-1-indent"
                element={
                  <ProtectedRoute permission="indentForm">
                    <Stage1Indent />
                  </ProtectedRoute>
                }
              />
              <Route
                path="stage-2-booking"
                element={
                  <ProtectedRoute permission="bookingOfTicket">
                    <Stage2Booking />
                  </ProtectedRoute>
                }
              />
              <Route
                path="stage-3-travel"
                element={
                  <ProtectedRoute permission="travelCancelled">
                    <Stage3Travel />
                  </ProtectedRoute>
                }
              />
              <Route
                path="stage-4-payment"
                element={
                  <ProtectedRoute permission="getPayment">
                    <Stage4Payment />
                  </ProtectedRoute>
                }
              />
              <Route
                path="stage-5-tally"
                element={
                  <ProtectedRoute permission="tallyEntry">
                    <Stage5Tally />
                  </ProtectedRoute>
                }
              />
              <Route path="reports" element={<Reports />} />
              <Route
                path="user-management"
                element={
                  <ProtectedRoute permission="userManagement">
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
};

export default App;
