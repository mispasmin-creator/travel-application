import React, { useState, useEffect } from 'react';
import { X, BookCheck, CheckCircle2 } from 'lucide-react';
import { BookingRecord } from '../../types';
import { updateActual } from '../../services/api';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/columns';
import toast from 'react-hot-toast';

interface Stage5ModalProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Stage5Modal: React.FC<Stage5ModalProps> = ({ booking, isOpen, onClose }) => {
  const { refreshData } = useData();

  const [status3, setStatus3] = useState('Tally Reconciled');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (booking && isOpen) {
      setStatus3(booking.status3 || 'Tally Reconciled');
      setRemark(booking.remark || `Voucher #TY-${Date.now().toString().slice(-6)} posted to Travel Account`);
    }
  }, [booking, isOpen]);

  if (!isOpen || !booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status3 || !remark.trim()) {
      toast.error('Please provide Tally status and ledger remarks');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateActual(booking.bookingNo, 5, {
        status3,
        remark: remark.trim(),
      });

      if (res.success !== false) {
        toast.success(`Booking ${booking.bookingNo} reconciled and closed out in Tally!`);
        await refreshData();
        onClose();
      } else {
        toast.error(res.message || 'Failed to record Tally entry');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error occurred recording Stage 5');
    } finally {
      setSubmitting(false);
    }
  };

  const totalBilled = Number(booking.totalAmountStage3) || Number(booking.totalAmount) || 0;
  const totalPaid = Number(booking.amountPaid) || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BookCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Stage 5: Tally Ledger Entry
              </h3>
              <p className="text-xs text-slate-500">
                Final closeout for booking: <span className="font-mono font-bold text-indigo-700">{booking.bookingNo}</span>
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
          {/* Financial Reconciliation Summary */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="block text-slate-400">Total Billed:</span>
              <strong className="font-mono text-slate-900 text-sm">{formatCurrency(totalBilled)}</strong>
            </div>
            <div>
              <span className="block text-slate-400">Total Paid:</span>
              <strong className="font-mono text-emerald-600 text-sm">{formatCurrency(totalPaid)}</strong>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Tally Reconciliation Status *
            </label>
            <select
              value={status3}
              onChange={(e) => setStatus3(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all cursor-pointer font-medium"
            >
              <option value="Tally Reconciled">Tally Reconciled</option>
              <option value="Pending Ledger Posting">Pending Ledger Posting</option>
              <option value="Audit Reviewed">Audit Reviewed</option>
              <option value="Discrepancy Flagged">Discrepancy Flagged</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Voucher / Account Remarks *
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Voucher #TY-84920 posted under Travel Expense ledger"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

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
              {submitting ? 'Closing Out...' : 'Complete Stage 5 & Closeout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
