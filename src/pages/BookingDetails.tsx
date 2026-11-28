import React, { useState, useMemo } from 'react';
import { Plus, Eye, Filter, Clock, History, Layers, FileSpreadsheet } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { PageHeader } from '../components/common/PageHeader';
import { NewBookingModal } from '../components/booking/NewBookingModal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';
import { formatDateDisplay, formatCurrency } from '../utils/columns';

export const BookingDetails: React.FC = () => {
  const { bookings, loading } = useData();
  const { hasPermission } = useAuth();

  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'all'>('active');
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filters
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [firmFilter, setFirmFilter] = useState<string>('ALL');

  // Counts
  const activeCount = useMemo(
    () => bookings.filter((b) => !b.tallyTimestamp && !b.isCancelled).length,
    [bookings]
  );
  const historyCount = useMemo(
    () => bookings.filter((b) => Boolean(b.tallyTimestamp || b.isCancelled)).length,
    [bookings]
  );

  // Unique firms for filter dropdown
  const uniqueFirms = useMemo(() => {
    const firms = new Set<string>();
    bookings.forEach((b) => {
      if (b.firmName) firms.add(b.firmName);
    });
    return Array.from(firms);
  }, [bookings]);

  // Filtered dataset
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Tab filter
      if (activeTab === 'active' && (b.tallyTimestamp || b.isCancelled)) return false;
      if (activeTab === 'history' && !b.tallyTimestamp && !b.isCancelled) return false;

      // Stage Filter
      if (stageFilter !== 'ALL') {
        if (stageFilter === 'CANCELLED' && !b.isCancelled) return false;
        if (stageFilter !== 'CANCELLED' && b.currentStage !== stageFilter) return false;
      }
      // Firm Filter
      if (firmFilter !== 'ALL' && b.firmName !== firmFilter) return false;
      return true;
    });
  }, [bookings, activeTab, stageFilter, firmFilter]);

  const handleOpenBooking = (b: BookingRecord) => {
    setSelectedBooking(b);
    setDrawerOpen(true);
  };

  const columns: ColumnDef<BookingRecord>[] = [
    {
      header: 'Booking No',
      accessorKey: 'bookingNo',
      sortable: true,
      cell: (b) => <span className="font-mono font-bold text-indigo-700">{b.bookingNo}</span>,
    },
    {
      header: 'Firm Name',
      accessorKey: 'firmName',
      sortable: true,
      cell: (b) => <span className="font-medium text-slate-800">{b.firmName}</span>,
    },
    {
      header: 'Head Traveler',
      accessorKey: 'headTraveler',
      sortable: true,
      cell: (b) => (
        <div>
          <p className="font-semibold text-slate-900">{b.headTraveler}</p>
          {b.otherTravelers && (
            <p className="text-[11px] text-slate-400 truncate max-w-[150px]">{b.otherTravelers}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Travel Date',
      accessorKey: 'flightDate',
      sortable: true,
      cell: (b) => (
        <span className="text-xs text-slate-500 font-mono">
          {formatDateDisplay(b.flightDate)} {b.flightTime && `(${b.flightTime})`}
        </span>
      ),
    },
    {
      header: 'Tickets',
      accessorKey: 'noOfTickets',
      sortable: true,
      cell: (b) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md font-bold text-xs bg-slate-100 text-slate-700 border border-slate-200 font-mono">
          {b.noOfTickets} {b.typeOfBooking}
        </span>
      ),
    },
    {
      header: 'Workflow Stage',
      cell: (b) => <StatusBadge stage={b.currentStage} isCancelled={b.isCancelled} />,
    },
    {
      header: 'Amount',
      cell: (b) => {
        const amt = b.amountPaid || b.totalAmountStage3 || b.totalAmount;
        return (
          <span className="font-mono text-xs font-semibold text-slate-800">
            {amt ? formatCurrency(amt) : <span className="text-slate-300">-</span>}
          </span>
        );
      },
    },
    {
      header: 'Action',
      className: 'text-right',
      cell: (b) => (
        <div className="flex items-center justify-end">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleOpenBooking(b);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            title="View Full Booking History"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-600" />
            <span>View</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
      {/* ── Page Header ── */}
      <PageHeader
        icon={FileSpreadsheet}
        title="Booking Registry"
        stats={[
          { label: 'Active Pipeline', value: activeCount, variant: 'amber' },
          { label: 'History', value: historyCount, variant: 'emerald' },
          { label: 'Total', value: bookings.length, variant: 'slate' },
        ]}
        action={
          hasPermission('bookingDetails')
            ? {
                label: 'New Booking',
                icon: Plus,
                onClick: () => setNewBookingOpen(true),
              }
            : undefined
        }
      />

      {/* ── Tabs & Filters Bar ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'active'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Active Pipeline</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'active'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {activeCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'history'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {historyCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Records</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'all'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {bookings.length}
            </span>
          </button>
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={firmFilter}
              onChange={(e) => setFirmFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
            >
              <option value="ALL">All Firms</option>
              {uniqueFirms.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
            >
              <option value="ALL">All Stages</option>
              <option value="Pending Stage 1 (Indent)">Pending Stage 1</option>
              <option value="Pending Stage 2 (Booking)">Pending Stage 2</option>
              <option value="Pending Stage 3 (Travel/Cancel)">Pending Stage 3</option>
              <option value="Pending Stage 4 (Payment)">Pending Stage 4</option>
              <option value="Pending Stage 5 (Tally)">Pending Stage 5</option>
              <option value="Completed">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Enterprise Data Grid ── */}
      <DataTable
        data={filteredBookings}
        columns={columns}
        loading={loading}
        onRowClick={handleOpenBooking}
        searchPlaceholder="Search by booking #, traveler, firm, date..."
        emptyTitle="No bookings found"
        emptySubtitle="Try resetting your filters or search keywords."
        emptyAction={
          hasPermission('bookingDetails')
            ? {
                label: 'Create Booking',
                onClick: () => setNewBookingOpen(true),
              }
            : undefined
        }
      />

      {/* Modals & Drawer */}
      <NewBookingModal isOpen={newBookingOpen} onClose={() => setNewBookingOpen(false)} />
      <BookingDetailsDrawer
        booking={selectedBooking}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};
