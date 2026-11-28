import React, { useState, useEffect } from 'react';
import { X, Sparkles, Calendar, Clock, Users, Building, Tag, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { createBooking } from '../../services/api';
import toast from 'react-hot-toast';

interface NewBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewBookingModal: React.FC<NewBookingModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { refreshData, masterData, refreshMasterData } = useData();

  const [bookingNo, setBookingNo] = useState('');
  const [firmName, setFirmName] = useState('');
  const [headTraveler, setHeadTraveler] = useState('');
  const [otherTravelers, setOtherTravelers] = useState('');
  const [flightDate, setFlightDate] = useState('');
  const [flightTime, setFlightTime] = useState('');
  const [noOfTickets, setNoOfTickets] = useState(1);
  const [typeOfBooking, setTypeOfBooking] = useState('Flight');
  const [bookedBy, setBookedBy] = useState('');
  const [agentName, setAgentName] = useState('');
  const [agentRate, setAgentRate] = useState<number | ''>('');
  const [selfName, setSelfName] = useState('');
  const [selfRate, setSelfRate] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [syncingMaster, setSyncingMaster] = useState(false);

  const handleSyncMaster = async () => {
    setSyncingMaster(true);
    try {
      await refreshMasterData();
      toast.success('Master tab synchronized with Google Sheet!');
    } catch (err: any) {
      toast.error(`Sync failed: ${err?.message || err}`);
    } finally {
      setSyncingMaster(false);
    }
  };

  const generateBookingNumber = () => {
    const random = Math.floor(1000 + Math.random() * 9000);
    const datePart = new Date().getFullYear();
    setBookingNo(`BK-${datePart}-${random}`);
  };

  useEffect(() => {
    if (isOpen) {
      generateBookingNumber();

      // Initial Firm Name
      if (user?.firmName && user.firmName !== 'All') {
        setFirmName(user.firmName);
      } else if (masterData.firmNames.length > 0) {
        setFirmName(masterData.firmNames[0]);
      } else {
        setFirmName('Global Enterprises Ltd');
      }

      // Initial Booked By
      if (user?.username && masterData.bookedBy.includes(user.username)) {
        setBookedBy(user.username);
      } else if (masterData.bookedBy.length > 0) {
        setBookedBy(masterData.bookedBy[0]);
      } else {
        setBookedBy(user?.username || '');
      }

      // Initial Type of Booking
      if (masterData.typesOfBooking.length > 0) {
        setTypeOfBooking(masterData.typesOfBooking[0]);
      } else {
        setTypeOfBooking('Flight');
      }

      setHeadTraveler('');

      // Default to tomorrow's date
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setFlightDate(tomorrow.toISOString().split('T')[0]);
      setFlightTime('10:00');
    }
  }, [isOpen, user, masterData]);

  const isOtherTraveler = headTraveler.trim().toLowerCase() === 'other';
  const isAgent = bookedBy.trim().toLowerCase().includes('agent');
  const isSelf = bookedBy.trim().toLowerCase().includes('self');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingNo.trim() || !headTraveler.trim() || !flightDate) {
      toast.error('Please fill in all required fields (Booking #, Name of Head Traveler, Date)');
      return;
    }

    if (isOtherTraveler && !otherTravelers.trim()) {
      toast.error('Please specify other travelers');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createBooking({
        bookingNo: bookingNo.trim(),
        firmName: firmName.trim(),
        headTraveler: headTraveler.trim(),
        otherTravelers: otherTravelers.trim(),
        flightDate,
        flightTime,
        noOfTickets: Number(noOfTickets),
        typeOfBooking,
        bookedBy,
        agentName: isAgent ? agentName : undefined,
        agentRate: isAgent && agentRate !== '' ? Number(agentRate) : undefined,
        selfName: isSelf ? selfName : undefined,
        selfRate: isSelf && selfRate !== '' ? Number(selfRate) : undefined,
      });

      if (res.success !== false) {
        toast.success(`Booking ${bookingNo} created successfully!`);
        await refreshData();
        onClose();
      } else {
        toast.error(res.message || 'Failed to create booking');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error occurred creating booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Create New Travel Booking
              </h3>
              <p className="text-xs text-slate-500">
                Initiates Stage 0 in the 5-stage FMS workflow
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncMaster}
              disabled={syncingMaster}
              title="Refresh options from Google Sheet Master tab"
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingMaster ? 'animate-spin text-indigo-600' : ''}`} />
              <span>{syncingMaster ? 'Syncing...' : 'Sync Master'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-sm flex-1">
          {/* Row 1: Booking No & Firm Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Booking No *</label>
                <button
                  type="button"
                  onClick={generateBookingNumber}
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                >
                  Generate New
                </button>
              </div>
              <input
                type="text"
                required
                value={bookingNo}
                onChange={(e) => setBookingNo(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Firm / Company Name *</label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  required
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                >
                  <option value="">-- Select Firm Name --</option>
                  {masterData.firmNames.map((firm) => (
                    <option key={firm} value={firm}>
                      {firm}
                    </option>
                  ))}
                  {firmName && !masterData.firmNames.includes(firmName) && (
                    <option value={firmName}>{firmName}</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Row 2: Travelers */}
          <div className={`grid grid-cols-1 ${isOtherTraveler ? 'sm:grid-cols-2' : ''} gap-4`}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Name of Head Traveler *</label>
              <div className="relative">
                <Users className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  required
                  value={headTraveler}
                  onChange={(e) => setHeadTraveler(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                >
                  <option value="">-- Select Name of Head Traveler --</option>
                  {masterData.headTravelers.map((traveler) => (
                    <option key={traveler} value={traveler}>
                      {traveler}
                    </option>
                  ))}
                  {!masterData.headTravelers.some((t) => t.toLowerCase() === 'other') && (
                    <option value="Other">Other</option>
                  )}
                  {headTraveler &&
                    headTraveler !== 'Other' &&
                    !masterData.headTravelers.includes(headTraveler) && (
                      <option value={headTraveler}>{headTraveler}</option>
                    )}
                </select>
              </div>
            </div>

            {/* Other Travelers only shown when Head Traveler is 'Other' */}
            {isOtherTraveler && (
              <div className="animate-fade-in">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Other Travelers *</label>
                <input
                  type="text"
                  required
                  placeholder="Enter traveler names"
                  value={otherTravelers}
                  onChange={(e) => setOtherTravelers(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm placeholder-slate-400 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>
            )}
          </div>

          {/* Row 3: Flight Date & Time & Tickets */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Flight / Travel Date *</label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={flightDate}
                  onChange={(e) => setFlightDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Flight Time</label>
              <div className="relative">
                <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="time"
                  value={flightTime}
                  onChange={(e) => setFlightTime(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">No. of Tickets *</label>
              <input
                type="number"
                min={1}
                required
                value={noOfTickets}
                onChange={(e) => setNoOfTickets(parseInt(e.target.value) || 1)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Row 4: Type of Booking & Booked By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Type of Booking *</label>
              <div className="relative">
                <Tag className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  required
                  value={typeOfBooking}
                  onChange={(e) => setTypeOfBooking(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
                >
                  <option value="">-- Select Type of Booking --</option>
                  {masterData.typesOfBooking.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                  {typeOfBooking && !masterData.typesOfBooking.includes(typeOfBooking) && (
                    <option value={typeOfBooking}>{typeOfBooking}</option>
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Booked By *</label>
              <select
                required
                value={bookedBy}
                onChange={(e) => setBookedBy(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              >
                <option value="">-- Select Booked By --</option>
                {masterData.bookedBy.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
                {!masterData.bookedBy.some((b) => b.toLowerCase() === 'agent') && (
                  <option value="Agent">Agent</option>
                )}
                {!masterData.bookedBy.some((b) => b.toLowerCase() === 'self') && (
                  <option value="Self">Self</option>
                )}
                {bookedBy &&
                  bookedBy !== 'Agent' &&
                  bookedBy !== 'Self' &&
                  !masterData.bookedBy.includes(bookedBy) && (
                    <option value={bookedBy}>{bookedBy}</option>
                  )}
              </select>
            </div>
          </div>

          {/* Conditional Rates & Agency Details based on Booked By */}
          {isAgent && (
            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3 animate-fade-in">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Agent Details & Pricing
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agent Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Skyline Tours & Travels"
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agent Rate (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 7500"
                    value={agentRate}
                    onChange={(e) => setAgentRate(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg text-xs font-mono px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {isSelf && (
            <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-3 animate-fade-in">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Self Booking Details & Rate
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Self Name / Portal</label>
                  <input
                    type="text"
                    placeholder="e.g. Direct Portal / MMT"
                    value={selfName}
                    onChange={(e) => setSelfName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Self Rate (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 7200"
                    value={selfRate}
                    onChange={(e) => setSelfRate(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg text-xs font-mono px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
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
              {submitting ? 'Creating Booking...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
