import React, { useState } from 'react';
import { BookCheck, ArrowRight, CheckCircle2, Clock, History, Eye } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { isPendingStage5, formatDateDisplay, formatCurrency } from '../utils/columns';
import { Stage5Modal } from '../components/stages/Stage5Modal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';

export const Stage5Tally: React.FC = () => {
  const { bookings, loading } = useData();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerBooking, setDrawerBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter bookings
  const pendingBookings = bookings.filter(isPendingStage5);
  const historyBookings = bookings.filter((b) => Boolean(b.tallyTimestamp));

  const handlePendingRowClick = (b: BookingRecord) => {
    setSelectedBooking(b);
    setModalOpen(true);
  };

  const handleHistoryRowClick = (b: BookingRecord) => {
    setDrawerBooking(b);
    setDrawerOpen(true);
  };

  const pendingColumns: ColumnDef<BookingRecord>[] = [
    {
      header: 'Booking No',
      accessorKey: 'bookingNo',
      sortable: true,
      cell: (b) => <span className="font-mono font-bold text-xs text-indigo-700">{b.bookingNo}</span>,
    },
    {
      header: 'Traveler / Firm',
      accessorKey: 'headTraveler',
      sortable: true,
      cell: (b) => (
        <div>
          <span className="font-semibold text-slate-900">{b.headTraveler}</span>
          <span className="text-xs block text-slate-400">{b.firmName}</span>
        </div>
      ),
    },
    {
      header: 'Bill Number',
      accessorKey: 'billNumber',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-semibold text-xs text-slate-800">
          {b.billNumber || '-'}
        </span>
      ),
    },
    {
      header: 'Amount Paid',
      accessorKey: 'amountPaid',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-bold text-xs text-emerald-700">
          {formatCurrency(b.amountPaid || b.totalAmountStage3 || b.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Payment Date',
      accessorKey: 'paymentTimestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.paymentTimestamp, true)}</span>,
    },
    {
      header: 'Action',
      className: 'text-right',
      cell: (b) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handlePendingRowClick(b);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all cursor-pointer"
        >
          <span>Tally Entry</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  const historyColumns: ColumnDef<BookingRecord>[] = [
    {
      header: 'Booking No',
      accessorKey: 'bookingNo',
      sortable: true,
      cell: (b) => <span className="font-mono font-bold text-xs text-indigo-700">{b.bookingNo}</span>,
    },
    {
      header: 'Traveler / Firm',
      accessorKey: 'headTraveler',
      sortable: true,
      cell: (b) => (
        <div>
          <span className="font-semibold text-slate-900">{b.headTraveler}</span>
          <span className="text-xs block text-slate-400">{b.firmName}</span>
        </div>
      ),
    },
    {
      header: 'Bill Number',
      accessorKey: 'billNumber',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-semibold text-xs text-slate-800">
          {b.billNumber || '-'}
        </span>
      ),
    },
    {
      header: 'Total Paid',
      accessorKey: 'amountPaid',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-bold text-xs text-emerald-700">
          {formatCurrency(b.amountPaid || b.totalAmountStage3 || b.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Tally Status',
      accessorKey: 'status3',
      sortable: true,
      cell: (b) => <StatusBadge status={b.status3 || 'Entry Done'} size="sm" />,
    },
    {
      header: 'Remark',
      accessorKey: 'remark',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-600 max-w-[200px] truncate block">{b.remark || '-'}</span>,
    },
    {
      header: 'Closed Out On',
      accessorKey: 'tallyTimestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.tallyTimestamp, true)}</span>,
    },
    {
      header: 'Action',
      className: 'text-right',
      cell: (b) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleHistoryRowClick(b);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-indigo-600" />
          <span>View</span>
        </button>
      ),
    },
  ];

  return (
    <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
      {/* ── Page Header ── */}
      <PageHeader
        icon={BookCheck}
        title="Tally Entry"
        stats={[
          { label: 'Pending Tally', value: pendingBookings.length, variant: 'slate' },
          { label: 'Reconciled', value: historyBookings.length, variant: 'emerald' },
          { label: 'Total', value: bookings.length, variant: 'slate' },
        ]}
      />

      {/* ── Tabs Bar ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Tally Entry</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'pending'
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {pendingBookings.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Reconciled History</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'history'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {historyBookings.length}
            </span>
          </button>
        </div>
      </div>

      {/* ── Enterprise Data Grid ── */}
      <DataTable
        data={activeTab === 'pending' ? pendingBookings : historyBookings}
        columns={activeTab === 'pending' ? pendingColumns : historyColumns}
        loading={loading}
        onRowClick={activeTab === 'pending' ? handlePendingRowClick : handleHistoryRowClick}
        searchPlaceholder="Search by booking #, traveler, voucher remark..."
        emptyTitle={activeTab === 'pending' ? 'No pending tally entries' : 'No history found'}
        emptySubtitle={
          activeTab === 'pending'
            ? 'All payment receipts have been entered into Tally!'
            : 'Reconciled Tally closeout records will appear here.'
        }
      />

      {/* Modals & Drawer */}
      <Stage5Modal
        booking={selectedBooking}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
      <BookingDetailsDrawer
        booking={drawerBooking}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};
