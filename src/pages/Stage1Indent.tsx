import React, { useState } from 'react';
import { FileText, ArrowRight, Clock, History, Eye, MapPin, CheckCircle2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { isPendingStage1, formatDateDisplay } from '../utils/columns';
import { Stage1Modal } from '../components/stages/Stage1Modal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';

export const Stage1Indent: React.FC = () => {
  const { bookings, loading } = useData();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerBooking, setDrawerBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter bookings
  const pendingBookings = bookings.filter(isPendingStage1);
  const historyBookings = bookings.filter((b) => Boolean(b.indentTimestamp));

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
      header: 'Head Traveler',
      accessorKey: 'headTraveler',
      sortable: true,
      cell: (b) => (
        <div>
          <span className="font-semibold text-slate-900">{b.headTraveler}</span>
          {b.otherTravelers && (
            <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{b.otherTravelers}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Firm Name',
      accessorKey: 'firmName',
      sortable: true,
      cell: (b) => <span className="text-slate-700 font-medium">{b.firmName}</span>,
    },
    {
      header: 'Flight / Travel Date',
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
        <span className="px-2 py-0.5 rounded-md font-bold text-xs bg-slate-100 text-slate-700 border border-slate-200 font-mono">
          {b.noOfTickets} {b.typeOfBooking}
        </span>
      ),
    },
    {
      header: 'Created On',
      accessorKey: 'timestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.timestamp, true)}</span>,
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
          <span>Fill Indent</span>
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
      header: 'TRP No',
      accessorKey: 'trpNo',
      sortable: true,
      cell: (b) => (
        <span className="font-mono font-semibold text-xs text-slate-800">
          {b.trpNo || '-'}
        </span>
      ),
    },
    {
      header: 'Traveler / Firm',
      accessorKey: 'personName',
      sortable: true,
      cell: (b) => (
        <div>
          <span className="font-semibold text-slate-900">{b.personName || b.headTraveler}</span>
          <span className="text-xs block text-slate-400">{b.firmName}</span>
        </div>
      ),
    },
    {
      header: 'Route (From → To)',
      cell: (b) => (
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>{b.from || '-'}</span>
          <span className="text-slate-400">→</span>
          <span>{b.to || '-'}</span>
        </div>
      ),
    },
    {
      header: 'Travel Date',
      accessorKey: 'departureDate',
      sortable: true,
      cell: (b) => (
        <span className="text-xs font-mono text-slate-500">
          {formatDateDisplay(b.departureDate || b.flightDate)}
        </span>
      ),
    },
    {
      header: 'Travel Type',
      accessorKey: 'typeOfTravel',
      sortable: true,
      cell: (b) => <span className="text-xs font-medium text-slate-700">{b.typeOfTravel || '-'}</span>,
    },
    {
      header: 'Indent Done On',
      accessorKey: 'indentTimestamp',
      sortable: true,
      cell: (b) => <span className="text-xs text-slate-500 font-mono">{formatDateDisplay(b.indentTimestamp, true)}</span>,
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
        icon={FileText}
        title="Indent Form Processing"
        stats={[
          { label: 'Pending Indent', value: pendingBookings.length, variant: 'indigo' },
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
            <span>Pending Queue</span>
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
            <span>Completed Indents</span>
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
        searchPlaceholder="Search by booking #, traveler, firm, route..."
        emptyTitle={activeTab === 'pending' ? 'No pending indents' : 'No history found'}
        emptySubtitle={
          activeTab === 'pending'
            ? 'All current bookings have completed Stage 1 Indents!'
            : 'Completed Stage 1 records will appear here.'
        }
      />

      {/* Modals & Drawer */}
      <Stage1Modal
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
