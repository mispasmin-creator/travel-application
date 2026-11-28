import React, { useState, useEffect } from 'react';
import { X, FileText, CheckCircle2 } from 'lucide-react';
import { BookingRecord } from '../../types';
import { updateActual, uploadFile } from '../../services/api';
import { FileUpload } from '../common/FileUpload';
import { useData } from '../../context/DataContext';
import { cleanDateForInput } from '../../utils/columns';
import toast from 'react-hot-toast';

interface Stage1ModalProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Stage1Modal: React.FC<Stage1ModalProps> = ({ booking, isOpen, onClose }) => {
  const { refreshData } = useData();

  const [trpNo, setTrpNo] = useState('');
  const [personName, setPersonName] = useState('');
  const [noOfPersons, setNoOfPersons] = useState<number | string>(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typeOfTravel, setTypeOfTravel] = useState('Business Trip');
  const [departureDate, setDepartureDate] = useState('');
  const [reason, setReason] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (booking && isOpen) {
      setTrpNo(booking.trpNo || `TRP-${Math.floor(1000 + Math.random() * 9000)}`);
      setPersonName(booking.personName || booking.headTraveler || '');
      setNoOfPersons(booking.noOfPersons || booking.noOfTickets || 1);
      setFrom(booking.from || '');
      setTo(booking.to || '');
      setTypeOfTravel(booking.typeOfTravel || 'Business Trip');
      setDepartureDate(cleanDateForInput(booking.departureDate || booking.flightDate || ''));
      setReason(booking.reason || '');
      setSelectedFile(null);
    }
  }, [booking, isOpen]);

  if (!isOpen || !booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trpNo || !personName || !from || !to) {
      toast.error('Please complete all required fields');
      return;
    }

    setSubmitting(true);
    try {
      let fileUrl = booking.uploadedFileUrl;

      // Upload file if selected
      if (selectedFile) {
        toast.loading('Uploading indent document...', { id: 'file-upload' });
        const uploadRes = await uploadFile(booking.bookingNo, 1, selectedFile);
        if (uploadRes.success) {
          fileUrl = uploadRes.url;
          toast.success('Document uploaded successfully', { id: 'file-upload' });
        } else {
          toast.error(uploadRes.message || 'File upload failed, proceeding with indent', { id: 'file-upload' });
        }
      }

      const res = await updateActual(booking.bookingNo, 1, {
        trpNo,
        personName,
        noOfPersons: Number(noOfPersons),
        from,
        to,
        typeOfTravel,
        departureDate,
        reason,
        uploadedFileUrl: fileUrl,
      });

      if (res.success || (res as any)?.status === 'success') {
        toast.success(res.message || 'Stage 1: Indent processed successfully!');
        await refreshData();
        onClose();
      } else {
        toast.error(res.message || 'Failed to update Stage 1 Indent');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error submitting Stage 1 form');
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
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Stage 1: Indent Form Processing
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">TRP No. *</label>
              <input
                type="text"
                required
                value={trpNo}
                onChange={(e) => setTrpNo(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Person Name *</label>
              <input
                type="text"
                required
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">No. of Persons *</label>
              <input
                type="number"
                min={1}
                required
                value={noOfPersons}
                onChange={(e) => setNoOfPersons(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Origin (From) *</label>
              <input
                type="text"
                required
                placeholder="City / Airport"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Destination (To) *</label>
              <input
                type="text"
                required
                placeholder="City / Airport"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Type of Travel</label>
              <select
                value={typeOfTravel}
                onChange={(e) => setTypeOfTravel(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              >
                <option value="Business Trip">Business Trip</option>
                <option value="Client Onsite">Client Onsite</option>
                <option value="Conference / Training">Conference / Training</option>
                <option value="Executive Meeting">Executive Meeting</option>
                <option value="Factory / Branch Visit">Factory / Branch Visit</option>
                <option value="Personal / Other">Personal / Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Departure Date</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Reason / Purpose of Travel</label>
            <textarea
              rows={2}
              placeholder="e.g. Q3 Regional compliance and client meetings"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Document Upload */}
          <FileUpload
            label="Upload Indent Approval / Requisition Form (Optional)"
            onFileSelect={setSelectedFile}
            selectedFile={selectedFile}
            existingUrl={booking.uploadedFileUrl}
          />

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
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg px-5 py-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Submitting Indent...' : 'Submit Indent (Stage 1)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
