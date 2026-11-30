import React, { useState } from 'react';
import { X, Ticket, CheckCircle2, Calculator } from 'lucide-react';
import { BookingRecord } from '../../types';
import { useData, useMasterData } from '../../context/DataContext';
import { COLS, formatCurrency, hasValue } from '../../utils/columns';
import toast from 'react-hot-toast';

interface Stage2ModalProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Stage2Modal: React.FC<Stage2ModalProps> = ({ booking, isOpen, onClose }) => (
  isOpen && booking ? <Stage2Form key={booking.bookingNo} booking={booking} onClose={onClose} /> : null
);

const Stage2Form: React.FC<{ booking: BookingRecord; onClose: () => void }> = ({ booking, onClose }) => {
  const { saveStage } = useData();
  const masterData = useMasterData();

  const statusOptions = (masterData.bookingStatuses && masterData.bookingStatuses.length > 0)
    ? masterData.bookingStatuses
    : ['Booked', 'Cancelled', 'Booked And Cancel'];

  const [travelsName, setTravelsName] = useState(booking.travelsName);
  const [perTicketAmount, setPerTicketAmount] = useState<number | ''>(() =>
    hasValue(booking.rawRow[COLS.PER_TICKET_AMOUNT_S2]) ? Number(booking.perTicketAmount) : Number(booking.agentRate) || '');
  const [totalAmount, setTotalAmount] = useState<number | ''>(() =>
    hasValue(booking.rawRow[COLS.TOTAL_AMOUNT_S2]) ? Number(booking.totalAmount) : '');
  const [status, setStatus] = useState(booking.status || statusOptions[0] || 'Booked');
  const [submitting, setSubmitting] = useState(false);

  // Automatically update Total Amount when Per Ticket Amount changes
  const handlePerTicketChange = (val: string) => {
    const num = val === '' ? '' : Number(val);
    setPerTicketAmount(num);
    if (num !== '' && booking) {
      const tickets = Number(booking.noOfTickets) || 1;
      setTotalAmount(num * tickets);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!travelsName || perTicketAmount === '') {
      toast.error('Please enter Travels/Carrier name and Per Ticket Amount');
      return;
    }

    setSubmitting(true);
    try {
      const tickets = Number(booking.noOfTickets) || 1;
      const finalTotal = totalAmount !== '' ? Number(totalAmount) : (Number(perTicketAmount) * tickets);

      const res = await saveStage(booking.bookingNo, 2, {
        travelsName: travelsName.trim(),
        perTicketAmount: Number(perTicketAmount),
        totalAmount: finalTotal,
        status,
      });

      if (res.success !== false) {
        toast.success(`Ticket booking recorded for ${booking.bookingNo}!`);
        onClose();
      } else {
        toast.error(res.message || 'Failed to record ticket booking');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error occurred recording Stage 2');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Stage 2: Ticket Booking & Carrier
              </h3>
              <p className="text-xs text-slate-500">
                Booking: <span className="font-mono font-bold text-amber-700">{booking.bookingNo}</span> ({booking.noOfTickets} {booking.typeOfBooking} tickets)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-sm flex-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Travels / Carrier / Airline Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Indigo Airlines, Air India, SpiceJet"
              value={travelsName}
              onChange={(e) => setTravelsName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Per Ticket Amount (₹) *
              </label>
              <input
                type="number"
                step="any"
                min={0}
                required
                placeholder="e.g. 6500"
                value={perTicketAmount}
                onChange={(e) => handlePerTicketChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
                  Total Amount (₹) *
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {booking.noOfTickets} ticket(s)
                </span>
              </div>
              <input
                type="number"
                step="any"
                min={0}
                required
                placeholder="Auto-calculated"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono font-bold text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Quick Summary Pill */}
          {perTicketAmount !== '' && totalAmount !== '' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-600">
                <Calculator className="w-4 h-4 text-indigo-600" />
                <span>Computed Fare Calculation:</span>
              </div>
              <strong className="font-mono text-indigo-700">
                {formatCurrency(Number(perTicketAmount))} × {booking.noOfTickets} = {formatCurrency(Number(totalAmount))}
              </strong>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Booking Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            >
              {(statusOptions.includes(status) ? statusOptions : [...statusOptions, status]).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Sticky Footer */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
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
              {submitting ? 'Recording Ticket...' : 'Confirm Ticket Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
