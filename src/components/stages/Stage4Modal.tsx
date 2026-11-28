import React, { useState, useEffect, useMemo } from 'react';
import { X, CreditCard, CheckCircle2 } from 'lucide-react';
import { BookingRecord } from '../../types';
import { updateActual } from '../../services/api';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/columns';
import toast from 'react-hot-toast';

interface Stage4ModalProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Stage4Modal: React.FC<Stage4ModalProps> = ({ booking, isOpen, onClose }) => {
  const { refreshData, masterData } = useData();

  const paymentStatusOptions = useMemo(() => {
    const list = [...(masterData?.paymentStatuses || [])];
    if (list.length === 0) {
      list.push('Paid in Full', 'Partially Paid', 'Pending Payment', 'Waived / Adjust');
    }
    if (booking?.status2 && !list.includes(booking.status2)) {
      list.push(booking.status2);
    }
    return list;
  }, [masterData?.paymentStatuses, booking?.status2]);

  const [status2, setStatus2] = useState('Paid in Full');
  const [amountPaid, setAmountPaid] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (booking && isOpen) {
      const defaultStatus = booking.status2 || paymentStatusOptions[0] || 'Paid in Full';
      setStatus2(defaultStatus);
      const expectedAmount =
        booking.amountPaid !== ''
          ? Number(booking.amountPaid)
          : Number(booking.totalAmountStage3) || Number(booking.totalAmount) || '';
      setAmountPaid(expectedAmount);
    }
  }, [booking, isOpen, paymentStatusOptions]);

  if (!isOpen || !booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPaid === '') {
      toast.error('Please enter the amount paid');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateActual(booking.bookingNo, 4, {
        status2,
        amountPaid: Number(amountPaid),
      });

      if (res.success !== false) {
        toast.success(`Payment recorded for ${booking.bookingNo}!`);
        await refreshData();
        onClose();
      } else {
        toast.error(res.message || 'Failed to update payment');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error occurred recording Stage 4');
    } finally {
      setSubmitting(false);
    }
  };

  const totalBilled = Number(booking.totalAmountStage3) || Number(booking.totalAmount) || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Stage 4: Payment Reconciliation
              </h3>
              <p className="text-xs text-slate-500">
                Booking: <span className="font-mono font-bold text-indigo-700">{booking.bookingNo}</span> ({booking.firmName})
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
          {/* Reference Billing Pill */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Billed Amount Reference:</span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              {formatCurrency(totalBilled)}
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Payment Status *
            </label>
            <select
              value={status2}
              onChange={(e) => setStatus2(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all cursor-pointer font-medium"
            >
              {paymentStatusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
                Amount Paid (₹) *
              </label>
              {totalBilled > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountPaid(totalBilled)}
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                >
                  Pay Full ({formatCurrency(totalBilled)})
                </button>
              )}
            </div>
            <input
              type="number"
              step="any"
              min={0}
              required
              placeholder="e.g. 15000"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono font-bold text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Balance Indicator */}
          {amountPaid !== '' && totalBilled > 0 && (
            <div className="p-3 rounded-xl border border-slate-200 bg-white text-xs flex items-center justify-between shadow-2xs">
              <span className="text-slate-500">Remaining Balance:</span>
              <span
                className={`font-mono font-bold ${
                  Number(amountPaid) >= totalBilled
                    ? 'text-emerald-600'
                    : 'text-amber-600'
                }`}
              >
                {formatCurrency(Math.max(0, totalBilled - Number(amountPaid)))}
              </span>
            </div>
          )}

          {/* Modal Sticky Footer */}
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
              {submitting ? 'Recording...' : 'Confirm Payment (Stage 4)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
