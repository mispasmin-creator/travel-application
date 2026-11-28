import React, { useState, useEffect } from 'react';
import { X, PlaneTakeoff, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BookingRecord } from '../../types';
import { updateActual, uploadFile } from '../../services/api';
import { FileUpload } from '../common/FileUpload';
import { useData } from '../../context/DataContext';
import toast from 'react-hot-toast';

interface Stage3ModalProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Stage3Modal: React.FC<Stage3ModalProps> = ({ booking, isOpen, onClose }) => {
  const { refreshData, masterData } = useData();

  const statusOfTravelOptions = React.useMemo(() => {
    const list = [...(masterData.statusOfTravel || [])];
    if (list.length === 0) {
      list.push('Travelled', 'Cancelled');
    }
    if (booking?.statusOfTravel && !list.includes(booking.statusOfTravel)) {
      list.push(booking.statusOfTravel);
    }
    return list;
  }, [masterData.statusOfTravel, booking?.statusOfTravel]);

  const typeOfBillOptions = React.useMemo(() => {
    const list = [...(masterData.typesOfBill || [])];
    if (list.length === 0) {
      list.push('Tax Invoice', 'GST Bill', 'Cash Receipt', 'Credit Note', 'Cancellation Voucher');
    }
    if (booking?.typeOfBill && !list.includes(booking.typeOfBill)) {
      list.push(booking.typeOfBill);
    }
    return list;
  }, [masterData.typesOfBill, booking?.typeOfBill]);

  const [statusOfTravel, setStatusOfTravel] = useState<string>('Travelled');
  const [travelsName, setTravelsName] = useState('');
  const [perTicketAmount, setPerTicketAmount] = useState<number | ''>('');
  const [totalAmount, setTotalAmount] = useState<number | ''>('');
  const [billNumber, setBillNumber] = useState('');
  const [typeOfBill, setTypeOfBill] = useState('Tax Invoice');
  const [charges, setCharges] = useState<number | ''>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (booking && isOpen) {
      const defaultStatus = booking.statusOfTravel || statusOfTravelOptions[0] || 'Travelled';
      setStatusOfTravel(defaultStatus);
      setTravelsName(booking.travelsNameStage3 || booking.travelsName || '');
      setPerTicketAmount(booking.perTicketAmountStage3 !== '' ? Number(booking.perTicketAmountStage3) : (Number(booking.perTicketAmount) || ''));
      setTotalAmount(booking.totalAmountStage3 !== '' ? Number(booking.totalAmountStage3) : (Number(booking.totalAmount) || ''));
      setBillNumber(booking.billNumber || `INV-${Math.floor(10000 + Math.random() * 90000)}`);
      setTypeOfBill(booking.typeOfBill || typeOfBillOptions[0] || 'Tax Invoice');
      setCharges(booking.charges !== '' ? Number(booking.charges) : 0);
      setSelectedFile(null);
    }
  }, [booking, isOpen, statusOfTravelOptions, typeOfBillOptions]);

  if (!isOpen || !booking) return null;

  const isCancelled = statusOfTravel.toLowerCase().includes('cancel');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let fileUrl = booking.copyOfBillUrl;

      if (selectedFile) {
        toast.loading('Uploading bill document...', { id: 'bill-upload' });
        const uploadRes = await uploadFile(booking.bookingNo, 3, selectedFile);
        if (uploadRes.success) {
          fileUrl = uploadRes.url;
          toast.success('Bill uploaded successfully', { id: 'bill-upload' });
        } else {
          toast.error('Bill upload failed, continuing submission', { id: 'bill-upload' });
        }
      }

      const res = await updateActual(booking.bookingNo, 3, {
        statusOfTravel,
        travelsName: isCancelled ? '' : travelsName.trim(),
        perTicketAmount: isCancelled ? 0 : (perTicketAmount === '' ? 0 : Number(perTicketAmount)),
        totalAmount: isCancelled ? 0 : (totalAmount === '' ? 0 : Number(totalAmount)),
        billNumber: isCancelled ? '' : billNumber.trim(),
        typeOfBill: isCancelled ? 'Cancellation Voucher' : typeOfBill,
        copyOfBillUrl: isCancelled ? '' : (fileUrl || ''),
        charges: charges === '' ? 0 : Number(charges),
      });

      if (res.success !== false) {
        toast.success(`Stage 3 recorded as ${statusOfTravel} for ${booking.bookingNo}!`);
        await refreshData();
        onClose();
      } else {
        toast.error(res.message || 'Failed to update Stage 3');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error occurred recording Stage 3');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full flex flex-col max-h-[92vh] animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCancelled ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
              <PlaneTakeoff className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Stage 3: Travel Completion / Cancellation
              </h3>
              <p className="text-xs text-slate-500">
                Booking: <span className="font-mono font-bold text-indigo-700">{booking.bookingNo}</span> ({booking.headTraveler})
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
          {/* Status of Travel Dropdown */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Status of Travel *
            </label>
            <select
              value={statusOfTravel}
              onChange={(e) => setStatusOfTravel(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all cursor-pointer font-medium"
            >
              {statusOfTravelOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              {statusOfTravel && !statusOfTravelOptions.includes(statusOfTravel) && (
                <option value={statusOfTravel}>{statusOfTravel}</option>
              )}
            </select>
          </div>

          {/* Cancellation Alert Banner */}
          {isCancelled && (
            <div className="p-3.5 rounded-xl flex items-center gap-2.5 text-xs bg-rose-50 border border-rose-200 text-rose-800 animate-fade-in">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>
                Booking marked as <strong>{statusOfTravel}</strong>. Enter cancellation or penalty charges below.
              </span>
            </div>
          )}

          {/* Regular Invoice Fields when NOT cancelled */}
          {!isCancelled && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Travels / Carrier</label>
                  <input
                    type="text"
                    value={travelsName}
                    onChange={(e) => setTravelsName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Bill / Invoice Number *</label>
                  <input
                    type="text"
                    required={!isCancelled}
                    value={billNumber}
                    onChange={(e) => setBillNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Per Ticket Amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={perTicketAmount}
                    onChange={(e) => setPerTicketAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Total Bill Amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono font-bold text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Type of Bill</label>
                  <select
                    value={typeOfBill}
                    onChange={(e) => setTypeOfBill(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
                  >
                    {typeOfBillOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    {typeOfBill && !typeOfBillOptions.includes(typeOfBill) && (
                      <option value={typeOfBill}>{typeOfBill}</option>
                    )}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Incidental / Extra Charges */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Incidental / Extra Charges (₹)
            </label>
            <input
              type="number"
              min={0}
              value={charges}
              onChange={(e) => setCharges(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Document Upload */}
          {!isCancelled && (
            <FileUpload
              label="Upload Copy of Bill / Ticket Invoice (Optional)"
              onFileSelect={setSelectedFile}
              selectedFile={selectedFile}
              existingUrl={booking.copyOfBillUrl}
            />
          )}

          {/* Sticky Modal Footer */}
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
              className={`inline-flex items-center gap-2 font-semibold text-sm rounded-lg px-5 py-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer ${
                isCancelled
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Recording...' : `Record ${statusOfTravel} (Stage 3)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
