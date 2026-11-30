import React, { useState, useMemo } from 'react';
import { Download, Filter, Eye, FileBarChart2, Calendar, RotateCcw } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DataTable, ColumnDef } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';
import { formatDateDisplay, formatCurrency, safeNumber } from '../utils/columns';
import toast from 'react-hot-toast';

export const Reports: React.FC = () => {
  const { bookings, loading, getReportRows } = useData();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedFirm, setSelectedFirm] = useState('ALL');
  const [selectedAgent, setSelectedAgent] = useState('ALL');
  const [selectedStage, setSelectedStage] = useState('ALL');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Extract unique firms & agents for filters
  const uniqueFirms = useMemo(() => {
    const set = new Set<string>();
    bookings.forEach((b) => {
      if (b.firmName) set.add(b.firmName);
    });
    return Array.from(set);
  }, [bookings]);

  const uniqueAgents = useMemo(() => {
    const set = new Set<string>();
    bookings.forEach((b) => {
      if (b.agentName) set.add(b.agentName);
      if (b.travelsName) set.add(b.travelsName);
    });
    return Array.from(set);
  }, [bookings]);

  // Filtered dataset
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Date filter (flightDate or timestamp)
      if (startDate) {
        const d = b.flightDate || b.timestamp;
        if (d && d < startDate) return false;
      }
      if (endDate) {
        const d = b.flightDate || b.timestamp;
        if (d && d > endDate) return false;
      }
      // Firm filter
      if (selectedFirm !== 'ALL' && b.firmName !== selectedFirm) return false;
      // Agent filter
      if (selectedAgent !== 'ALL' && b.agentName !== selectedAgent && b.travelsName !== selectedAgent) {
        return false;
      }
      // Stage filter
      if (selectedStage !== 'ALL') {
        if (selectedStage === 'CANCELLED' && !b.isCancelled) return false;
        if (selectedStage !== 'CANCELLED' && b.currentStage !== selectedStage) return false;
      }
      return true;
    });
  }, [bookings, startDate, endDate, selectedFirm, selectedAgent, selectedStage]);

  // Aggregate Metrics
  const totalRecords = filteredBookings.length;
  const totalTickets = filteredBookings.reduce((sum, b) => sum + (Number(b.noOfTickets) || 1), 0);
  const totalBilled = filteredBookings.reduce(
    (sum, b) => sum + (safeNumber(b.totalAmountStage3) || safeNumber(b.totalAmount)),
    0
  );
  const totalPaid = filteredBookings.reduce((sum, b) => sum + safeNumber(b.amountPaid), 0);

  // Export to Excel using SheetJS
  const exportToExcel = async () => {
    if (exporting) return;
    if (filteredBookings.length === 0) {
      toast.error('No records available to export');
      return;
    }

    setExporting(true);
    try {
      const [records, XLSX] = await Promise.all([getReportRows(filteredBookings), import('xlsx')]);
      if (!records.length) {
        toast.error('No records available to export');
        return;
      }
      const exportRows = records.map((b) => ({
        'Booking No': b.bookingNo,
        'Booking Date': b.timestamp,
        'Firm Name': b.firmName,
        'Head Traveler': b.headTraveler,
        'Other Travelers': b.otherTravelers,
        'Flight Date': b.flightDate,
        'Flight Time': b.flightTime,
        'No of Tickets': b.noOfTickets,
        'Booking Type': b.typeOfBooking,
        'Booked By': b.bookedBy,
        'Agent Name': b.agentName,
        'Agent Rate': b.agentRate,
        'Current Stage': b.currentStage,
        'Cancelled?': b.isCancelled ? 'Yes' : 'No',

        // Stage 1
        'TRP No': b.trpNo,
        'Origin (From)': b.from,
        'Destination (To)': b.to,
        'Travel Type': b.typeOfTravel,
        'Indent Reason': b.reason,
        'Indent Done': b.indentTimestamp,

        // Stage 2
        'Ticket Carrier': b.travelsName,
        'Per Ticket Fare': b.perTicketAmount,
        'Total Ticket Fare': b.totalAmount,
        'Ticket Booked': b.bookingTimestamp,

        // Stage 3
        'Status of Travel': b.statusOfTravel,
        'Bill Number': b.billNumber,
        'Bill Type': b.typeOfBill,
        'Total Billed': b.totalAmountStage3,
        'Incidental Charges': b.charges,
        'Travel Verified': b.travelTimestamp,

        // Stage 4
        'Payment Status': b.status2,
        'Amount Paid': b.amountPaid,
        'Payment Verified': b.paymentTimestamp,

        // Stage 5
        'Tally Status': b.status3,
        'Tally Remarks': b.remark,
        'Tally Done': b.tallyTimestamp,
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      const colWidths = Object.keys(exportRows[0] || {}).map((k) => ({
        wch: Math.max(k.length + 3, 14),
      }));
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Travel Bookings');

      const fileName = `FMS_Travel_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      toast.success(`Exported ${records.length} records to ${fileName}`);
    } catch (err: any) {
      toast.error(`Export failed: ${err?.message || 'Error creating spreadsheet'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleOpenBooking = (b: BookingRecord) => {
    setSelectedBooking(b);
    setDrawerOpen(true);
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setSelectedFirm('ALL');
    setSelectedAgent('ALL');
    setSelectedStage('ALL');
  };

  const columns: ColumnDef<BookingRecord>[] = [
    {
      header: 'Booking No',
      accessorKey: 'bookingNo',
      sortable: true,
      cell: (b) => <span className="font-mono font-bold text-xs text-indigo-700">{b.bookingNo}</span>,
    },
    {
      header: 'Firm',
      accessorKey: 'firmName',
      sortable: true,
      cell: (b) => <span className="text-xs font-medium text-slate-800">{b.firmName}</span>,
    },
    {
      header: 'Traveler',
      accessorKey: 'headTraveler',
      sortable: true,
      cell: (b) => (
        <div>
          <span className="font-semibold text-slate-900">{b.headTraveler}</span>
          <span className="text-[11px] block text-slate-400">{b.from ? `${b.from} → ${b.to}` : ''}</span>
        </div>
      ),
    },
    {
      header: 'Travel Date',
      accessorKey: 'flightDate',
      sortable: true,
      cell: (b) => <span className="text-xs font-mono text-slate-500">{formatDateDisplay(b.flightDate)}</span>,
    },
    {
      header: 'Current Stage',
      cell: (b) => <StatusBadge stage={b.currentStage} isCancelled={b.isCancelled} size="sm" />,
    },
    {
      header: 'Total Billed',
      cell: (b) => {
        const amt = b.totalAmountStage3 || b.totalAmount;
        return <span className="font-bold font-mono text-xs text-slate-900">{amt ? formatCurrency(amt) : '-'}</span>;
      },
    },
    {
      header: 'Amount Paid',
      cell: (b) => {
        return (
          <span className="font-bold font-mono text-xs text-emerald-700">
            {b.amountPaid ? formatCurrency(b.amountPaid) : '-'}
          </span>
        );
      },
    },
    {
      header: 'Action',
      className: 'text-right',
      cell: (b) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleOpenBooking(b);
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
        icon={FileBarChart2}
        title="Reports & Export"
        description="Filter by date range, company, and stage. Export complete multi-stage audit records to Excel."
        stats={[
          { label: 'Matching Records', value: totalRecords, variant: 'indigo' },
          { label: 'Total Billed', value: formatCurrency(totalBilled), variant: 'slate' },
          { label: 'Total Paid', value: formatCurrency(totalPaid), variant: 'emerald' },
        ]}
        action={{
          label: 'Export to Excel',
          icon: Download,
          onClick: exportToExcel,
        }}
      />

      {/* ── KPI Summary Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 shrink-0">
        <KpiCard
          title="Matching Records"
          value={totalRecords}
          icon={FileBarChart2}
          variant="indigo"
          subtext="Filtered Records Count"
        />
        <KpiCard
          title="Total Tickets"
          value={totalTickets}
          icon={Filter}
          variant="amber"
          subtext="Combined Passenger Volume"
        />
        <KpiCard
          title="Total Billed"
          value={formatCurrency(totalBilled)}
          icon={Calendar}
          variant="slate"
          subtext="Invoiced Travel Sum"
        />
        <KpiCard
          title="Total Paid"
          value={formatCurrency(totalPaid)}
          icon={Download}
          variant="emerald"
          subtext="Realized Collections"
        />
      </div>

      {/* ── Enterprise Filter Bar ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3.5 flex flex-wrap items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dates:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="From Date"
          />
          <span className="text-slate-400 text-xs">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="To Date"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap flex-1">
          <select
            value={selectedFirm}
            onChange={(e) => setSelectedFirm(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="ALL">All Firms</option>
            {uniqueFirms.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="ALL">All Agents & Carriers</option>
            {uniqueAgents.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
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

          {(startDate || endDate || selectedFirm !== 'ALL' || selectedAgent !== 'ALL' || selectedStage !== 'ALL') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Enterprise Data Grid ── */}
      <DataTable
        data={filteredBookings}
        columns={columns}
        loading={loading}
        onRowClick={handleOpenBooking}
        searchPlaceholder="Search filtered records..."
        emptyTitle="No records match current filters"
        emptySubtitle="Try adjusting the date range or dropdown selections."
        emptyAction={{
          label: 'Reset Filters',
          onClick: handleResetFilters,
        }}
      />

      {/* Drawer */}
      <BookingDetailsDrawer
        booking={selectedBooking}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};
