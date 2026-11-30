import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  Building,
  RefreshCw,
  Search,
  Edit2,
  Lock,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  X,
  CheckCircle2,
} from 'lucide-react';
import { User, UserPermissions } from '../types';
import { fetchUsers, saveUser } from '../services/api';
import { useMasterData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/common/PageHeader';
import { KpiCard } from '../components/common/KpiCard';
import toast from 'react-hot-toast';

const AVAILABLE_PAGES: { key: keyof UserPermissions; label: string; description: string }[] = [
  { key: 'bookingDetails', label: 'Booking Details', description: 'Create bookings & master registry' },
  { key: 'indentForm', label: 'Indent Form', description: 'TRP generation & travel requests' },
  { key: 'bookingOfTicket', label: 'Ticket Booking', description: 'PNR & ticketing confirmation' },
  { key: 'travelCancelled', label: 'Travel / Cancel', description: 'Post-travel billing & refunds' },
  { key: 'getPayment', label: 'Get Payment', description: 'Client payment tracking & status' },
  { key: 'tallyEntry', label: 'Tally Entry', description: 'ERP & ledger account posting' },
  { key: 'reports', label: 'Reports & Export', description: 'Analytics & Excel reports' },
  { key: 'userManagement', label: 'User Management', description: 'Manage accounts & permissions' },
];

export const UserManagement: React.FC = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const masterData = useMasterData(modalOpen);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('Staff');
  const [firmName, setFirmName] = useState('All');
  const [permissions, setPermissions] = useState<UserPermissions>({
    bookingDetails: true,
    indentForm: true,
    bookingOfTicket: true,
    travelCancelled: true,
    getPayment: true,
    tallyEntry: true,
    reports: true,
    userManagement: false,
  });

  const loadUsers = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const data = await fetchUsers();
      if (Array.isArray(data)) {
        setUsers(data);
      }
    } catch (err: any) {
      toast.error('Failed to load users from Google Sheet');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openAddModal = () => {
    setEditingUser(null);
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setRole('Staff');
    setFirmName('All');
    setPermissions({
      bookingDetails: true,
      indentForm: true,
      bookingOfTicket: true,
      travelCancelled: true,
      getPayment: true,
      tallyEntry: true,
      reports: true,
      userManagement: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setUsername(u.username);
    setPassword('');
    setShowPassword(false);
    setRole(u.role || 'Staff');
    setFirmName(u.firmName || 'All');
    setPermissions(
      u.permissions || {
        bookingDetails: true,
        indentForm: true,
        bookingOfTicket: true,
        travelCancelled: true,
        getPayment: true,
        tallyEntry: true,
        reports: true,
        userManagement: false,
      }
    );
    setModalOpen(true);
  };

  const togglePermission = (key: keyof UserPermissions) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSelectAllPermissions = () => {
    const updated: UserPermissions = {} as any;
    AVAILABLE_PAGES.forEach((p) => {
      updated[p.key] = true;
    });
    setPermissions(updated);
  };

  const handleClearAllPermissions = () => {
    const updated: UserPermissions = {} as any;
    AVAILABLE_PAGES.forEach((p) => {
      updated[p.key] = false;
    });
    setPermissions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim()) {
      toast.error('Please enter a username');
      return;
    }

    if (!editingUser && !password.trim()) {
      toast.error('Please enter a password for the new user');
      return;
    }

    setSubmitting(true);
    try {
      const profile = { username: username.trim(), role: role.trim(), firmName: firmName.trim(), permissions };
      const res = await saveUser({
        ...profile,
        password: password.trim() ? password.trim() : undefined,
      });

      if (res.success) {
        setUsers(current => {
          const index = current.findIndex(user => user.username.toLowerCase() === profile.username.toLowerCase());
          const saved = { ...profile, hasPassword: password.trim() ? true : current[index]?.hasPassword };
          if (index < 0) return [...current, saved];
          return current.map((user, position) => position === index ? saved : user);
        });
        toast.success(editingUser ? `User ${username} updated!` : `User ${username} added!`);
        setModalOpen(false);
      } else {
        toast.error(res.message || 'Failed to save user');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error saving user');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase();
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        (u.role && u.role.toLowerCase().includes(q)) ||
        (u.firmName && u.firmName.toLowerCase().includes(q))
    );
  }, [users, searchQuery]);

  const adminCount = users.filter((u) => u.role?.toLowerCase() === 'admin').length;
  const managerCount = users.filter((u) => u.role?.toLowerCase().includes('manager')).length;
  const staffCount = users.filter((u) => !u.role?.toLowerCase().includes('admin') && !u.role?.toLowerCase().includes('manager')).length;

  return (
    <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
      {/* ── Page Header ── */}
      <PageHeader
        icon={Users}
        title="User Management & Access Control"
        description="Configure system user credentials, corporate roles, firm scoping, and granular stage permissions."
        stats={[
          { label: 'Total Accounts', value: users.length, variant: 'indigo' },
          { label: 'Admins', value: adminCount, variant: 'rose' },
          { label: 'Staff', value: staffCount, variant: 'slate' },
        ]}
        action={{
          label: 'Add New User',
          icon: UserPlus,
          onClick: openAddModal,
        }}
      />

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 shrink-0">
        <KpiCard
          title="Total User Accounts"
          value={users.length}
          icon={Users}
          variant="indigo"
          subtext="Active Login Registry"
        />
        <KpiCard
          title="Administrators"
          value={adminCount}
          icon={Shield}
          variant="rose"
          subtext="Full System Access Rights"
        />
        <KpiCard
          title="Operational Staff"
          value={staffCount + managerCount}
          icon={Building}
          variant="emerald"
          subtext="Desk & Finance Specialists"
        />
      </div>

      {/* ── Table Container ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white shrink-0">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search users by name, role, firm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
          </div>

          <button
            onClick={() => loadUsers(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Refresh Users</span>
          </button>
        </div>

        {/* Data Grid */}
        <div className="overflow-x-auto overflow-y-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="sticky top-0 bg-slate-100 z-20 border-b border-slate-300 text-[11px] font-semibold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Password Status</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Firm Access</th>
                <th className="px-4 py-2.5">Permissions Granted</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-4 py-4">
                      <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                    </td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <p className="font-semibold text-slate-700">No user accounts found in Google Sheet.</p>
                      <p className="text-slate-400">Ensure the 'Users' or 'Login Page' tab has user records, or click below to refresh.</p>
                      <button
                        onClick={() => loadUsers(false)}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh from Google Sheet</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    No users found matching "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const granted = AVAILABLE_PAGES.filter(page => u.permissions?.[page.key]);
                  const isCurrent = currentUser?.username?.toLowerCase() === u.username.toLowerCase();

                  return (
                    <tr key={u.username} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                            {u.username.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{u.username}</span>
                            {isCurrent && (
                              <span className="text-[10px] text-indigo-600 font-semibold">(Current Account)</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {u.hasPassword === undefined ? '—' : u.hasPassword ? 'Set' : 'Not set'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            u.role?.toLowerCase() === 'admin'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : u.role?.toLowerCase().includes('manager')
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          <span>{u.role || 'Staff'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium text-xs">
                        {u.firmName || 'All Firms'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-slate-700">{granted.map(page => page.label).join(', ') || '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Add / Edit User Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full flex flex-col max-h-[92vh] animate-scale-up overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    {editingUser ? `Edit User: ${editingUser.username}` : 'Add New System User'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Synchronized directly with the Google Sheet Login Page tab
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-sm flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    placeholder="e.g. john.doe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Password {editingUser ? '(Leave blank to keep current)' : '*'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!editingUser}
                      placeholder={editingUser ? '••••••••' : 'Enter strong password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 pr-9 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Role *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  >
                    <option value="Admin">Admin (Full Access)</option>
                    <option value="Manager">Manager</option>
                    <option value="Staff">Staff (Ticketing / Desk)</option>
                    <option value="Finance">Finance (Accounts & Tally)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Firm / Company Scope *
                  </label>
                  <select
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  >
                    <option value="All">All Firms (Global)</option>
                    {masterData.firmNames.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Permissions Checkbox Grid */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
                    Page Permissions
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      className="text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={handleClearAllPermissions}
                      className="text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {AVAILABLE_PAGES.map((page) => {
                    const isChecked = Boolean(permissions[page.key]);
                    return (
                      <label
                        key={page.key}
                        onClick={() => togglePermission(page.key)}
                        className={`p-2.5 rounded-lg border flex items-center gap-2.5 transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-indigo-50/50 border-indigo-200 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="truncate">
                          <p className="text-xs font-semibold leading-tight truncate">{page.label}</p>
                          <p className="text-[10px] text-slate-400 truncate">{page.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg px-5 py-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
