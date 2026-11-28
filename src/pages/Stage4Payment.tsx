import React, { useState } from 'react';
import { CreditCard, ArrowRight, CheckCircle2, Clock, History, Eye } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { isPendingStage4, formatDateDisplay, formatCurrency } from '../utils/columns';
import { Stage4Modal } from '../components/stages/Stage4Modal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';

export const Stage4Payment: React.FC = () => {
  const { bookings, loading } = useData();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerBooking, setDrawerBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter bookings
  const pendingBookings = bookings.filter(isPendingStage4);
  const historyBookings = bookings.filter((b) => Boolean(b.paymentTimestamp));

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
      header: 'Billed Total',
      accessorKey: 'totalAmountStage3',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-bold text-xs text-indigo-700">
          {formatCurrency(b.totalAmountStage3 || b.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Travel Status',
      accessorKey: 'statusOfTravel',
      sortable: true,
      cell: (b) => <StatusBadge status={b.statusOfTravel} isCancelled={b.isCancelled} size="sm" />,
    },
    {
      header: 'Travel Recorded On',
      accessorKey: 'travelTimestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.travelTimestamp, true)}</span>,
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
          <span>Get Payment</span>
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
      header: 'Total Billed',
      accessorKey: 'totalAmountStage3',
      sortable: true,
      cell: (b) => (
        <span className="font-mono text-xs text-slate-600">
          {formatCurrency(b.totalAmountStage3 || b.totalAmount)}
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
      header: 'Payment Status',
      accessorKey: 'status2',
      sortable: true,
      cell: (b) => <StatusBadge status={b.status2 || 'Received'} size="sm" />,
    },
    {
      header: 'Payment Recorded On',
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
        icon={CreditCard}
        title="Get Payment"
        stats={[
          { label: 'Pending Payment', value: pendingBookings.length, variant: 'amber' },
          { label: 'Received', value: historyBookings.length, variant: 'emerald' },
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
            <span>Pending Collections</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'pending'
                  ? 'bg-amber-100 text-amber-800'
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
            <span>Cleared Receipts</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'history'
                  ? 'bg-indigo-50 text-indigo-700'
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
        searchPlaceholder="Search by booking #, traveler, bill #, amount..."
        emptyTitle={activeTab === 'pending' ? 'No pending payments' : 'No history found'}
        emptySubtitle={
          activeTab === 'pending'
            ? 'All billed bookings have payment collected!'
            : 'Payment receipt history will appear here.'
        }
      />

      {/* Modals & Drawer */}
      <Stage4Modal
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
