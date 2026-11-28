import React, { useState } from 'react';
import { PlaneTakeoff, ArrowRight, CheckCircle2, Clock, History, Eye, XCircle } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { isPendingStage3, formatDateDisplay, formatCurrency } from '../utils/columns';
import { Stage3Modal } from '../components/stages/Stage3Modal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';

export const Stage3Travel: React.FC = () => {
  const { bookings, loading } = useData();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerBooking, setDrawerBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter bookings
  const pendingBookings = bookings.filter(isPendingStage3);
  const historyBookings = bookings.filter((b) => Boolean(b.travelTimestamp));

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
      header: 'Traveler',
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
      header: 'Travel / Departure Date',
      accessorKey: 'flightDate',
      sortable: true,
      cell: (b) => (
        <span className="text-xs font-mono text-slate-500">
          {formatDateDisplay(b.flightDate)} {b.flightTime && `(${b.flightTime})`}
        </span>
      ),
    },
    {
      header: 'Carrier / Travels',
      accessorKey: 'travelsName',
      sortable: true,
      cell: (b) => <span className="font-medium text-slate-800 text-xs">{b.travelsName || '-'}</span>,
    },
    {
      header: 'Estimated Fare',
      accessorKey: 'totalAmount',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-bold text-xs text-indigo-700">
          {formatCurrency(b.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Booking Status',
      accessorKey: 'status',
      sortable: true,
      cell: (b) => <StatusBadge status={b.status || 'Confirmed'} size="sm" />,
    },
    {
      header: 'Booked On',
      accessorKey: 'bookingTimestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.bookingTimestamp, true)}</span>,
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
          <span>Travel / Cancel</span>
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
      header: 'Status of Travel',
      accessorKey: 'statusOfTravel',
      sortable: true,
      cell: (b) => <StatusBadge status={b.statusOfTravel} isCancelled={b.isCancelled} size="sm" />,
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
      header: 'Bill Type',
      accessorKey: 'typeOfBill',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-700">{b.typeOfBill || '-'}</span>,
    },
    {
      header: 'Total Bill Amount',
      accessorKey: 'totalAmountStage3',
      sortable: true,
      cell: (b) => (
        <span className="font-bold font-mono text-xs text-slate-900">
          {formatCurrency(b.totalAmountStage3 || b.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Charges',
      accessorKey: 'charges',
      sortable: true,
      cell: (b) => (
        <span className="text-xs font-mono text-slate-500">
          {b.charges ? formatCurrency(b.charges) : '-'}
        </span>
      ),
    },
    {
      header: 'Recorded On',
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
        icon={PlaneTakeoff}
        title="Travel Completion & Cancellation"
        stats={[
          { label: 'Pending Travel/Cancel', value: pendingBookings.length, variant: 'indigo' },
          { label: 'Processed', value: historyBookings.length, variant: 'emerald' },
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
            <span>Pending Travel Filing</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'pending'
                  ? 'bg-indigo-50 text-indigo-700'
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
            <span>Filing History</span>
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
        searchPlaceholder="Search by booking #, traveler, invoice #, carrier..."
        emptyTitle={activeTab === 'pending' ? 'No pending travel filings' : 'No history found'}
        emptySubtitle={
          activeTab === 'pending'
            ? 'All booked tickets have filed travel completion or cancellation!'
            : 'Filing history records will appear here.'
        }
      />

      {/* Modals & Drawer */}
      <Stage3Modal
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
