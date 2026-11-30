import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Users,
  Ticket,
  FileText,
  CreditCard,
  BookCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  PlaneTakeoff,
} from 'lucide-react';
import { BookingRecord } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { formatDateDisplay, formatCurrency } from '../../utils/columns';
import { useData } from '../../context/DataContext';

interface BookingDetailsDrawerProps {
  booking: BookingRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenStageAction?: (booking: BookingRecord, stage: number) => void;
}

export const BookingDetailsDrawer: React.FC<BookingDetailsDrawerProps> = ({ isOpen, booking, ...props }) => (
  isOpen && booking ? <BookingDetailsLoader key={booking.bookingNo} booking={booking} {...props} /> : null
);

type OpenBookingDetailsProps = Omit<BookingDetailsDrawerProps, 'booking' | 'isOpen'> & { booking: BookingRecord };

const BookingDetailsLoader: React.FC<OpenBookingDetailsProps> = ({ booking, onClose, onOpenStageAction }) => {
  const { getBooking } = useData();
  const [details, setDetails] = useState<BookingRecord>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void getBooking(booking).then(
      result => { if (active) setDetails(result); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [booking, getBooking]);

  if (details) return <BookingDetailsContent booking={details} onClose={onClose} onOpenStageAction={onOpenStageAction} />;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40">
      <div className="flex items-center gap-4 rounded-lg bg-white p-5 shadow-lg" role="status">
        <span>{error ? 'Could not load booking details' : 'Loading booking details…'}</span>
        <button type="button" onClick={onClose} aria-label="Close booking details"><X className="h-5 w-5" /></button>
      </div>
    </div>
  );
};

const BookingDetailsContent: React.FC<OpenBookingDetailsProps> = ({
  booking,
  onClose,
  onOpenStageAction,
}) => {
  const stages = [
    {
      num: 0,
      name: 'Booking Created',
      timestamp: booking.timestamp,
      done: Boolean(booking.timestamp),
    },
    {
      num: 1,
      name: 'Stage 1: Indent',
      timestamp: booking.indentTimestamp,
      done: Boolean(booking.indentTimestamp),
    },
    {
      num: 2,
      name: 'Stage 2: Booking',
      timestamp: booking.bookingTimestamp,
      done: Boolean(booking.bookingTimestamp),
    },
    {
      num: 3,
      name: 'Stage 3: Travel',
      timestamp: booking.travelTimestamp,
      done: Boolean(booking.travelTimestamp),
    },
    {
      num: 4,
      name: 'Stage 4: Payment',
      timestamp: booking.paymentTimestamp,
      done: Boolean(booking.paymentTimestamp),
    },
    {
      num: 5,
      name: 'Stage 5: Tally',
      timestamp: booking.tallyTimestamp,
      done: Boolean(booking.tallyTimestamp),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end animate-fade-in">
      <div className="w-full max-w-2xl h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-slide-in overflow-hidden">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-base font-bold text-indigo-700">
                {booking.bookingNo}
              </span>
              <StatusBadge stage={booking.currentStage} isCancelled={booking.isCancelled} />
            </div>
            <p className="text-xs flex items-center gap-2 text-slate-500 font-medium">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{booking.firmName}</span> • Created {formatDateDisplay(booking.timestamp, true)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Details */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm bg-slate-50/40">
          {/* Workflow Progress Stepper */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Workflow Stage Progress
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {stages.map((st) => (
                <div
                  key={st.num}
                  className={`p-2.5 rounded-lg border flex items-start gap-2 transition-all ${
                    st.done
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {st.done ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Clock className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                  )}
                  <div className="truncate">
                    <p className="text-xs font-semibold truncate leading-tight">
                      {st.name}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                      {st.timestamp ? formatDateDisplay(st.timestamp, true) : 'Pending'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 0: Booking & Traveler Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Initial Booking & Passenger Info</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="block text-slate-400">Head Traveler:</span>
                <strong className="text-slate-800 font-semibold">{booking.headTraveler}</strong>
              </div>
              <div>
                <span className="block text-slate-400">Other Travelers:</span>
                <span className="text-slate-700">{booking.otherTravelers || 'None'}</span>
              </div>
              <div>
                <span className="block text-slate-400">Travel Date:</span>
                <strong className="text-slate-800">{formatDateDisplay(booking.flightDate)} {booking.flightTime}</strong>
              </div>
              <div>
                <span className="block text-slate-400">Type of Booking:</span>
                <span className="font-medium text-slate-800">{booking.typeOfBooking}</span>
              </div>
              <div>
                <span className="block text-slate-400">No. of Tickets:</span>
                <span className="font-bold text-indigo-600 font-mono">{booking.noOfTickets}</span>
              </div>
              <div>
                <span className="block text-slate-400">Booked By:</span>
                <span className="text-slate-800">{booking.bookedBy || 'N/A'}</span>
              </div>
              {booking.agentName && (
                <div>
                  <span className="block text-slate-400">Agent Name & Rate:</span>
                  <span className="text-slate-800 font-mono">{booking.agentName} ({formatCurrency(booking.agentRate)})</span>
                </div>
              )}
              {booking.selfName && (
                <div>
                  <span className="block text-slate-400">Self Name & Rate:</span>
                  <span className="text-slate-800 font-mono">{booking.selfName} ({formatCurrency(booking.selfRate)})</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 1: Stage 1 Indent Form */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Stage 1: Indent Form Details</span>
              </div>
              {booking.indentTimestamp ? (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Completed • {formatDateDisplay(booking.indentTimestamp, true)}
                </span>
              ) : onOpenStageAction ? (
                <button
                  onClick={() => onOpenStageAction(booking, 1)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Fill Indent Now
                </button>
              ) : (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Pending</span>
              )}
            </div>

            {booking.indentTimestamp ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400">TRP Number:</span>
                  <strong className="font-mono text-indigo-700">{booking.trpNo}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Route:</span>
                  <strong className="text-slate-800">{booking.from} → {booking.to}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Travel Type:</span>
                  <span className="text-slate-800">{booking.typeOfTravel}</span>
                </div>
                <div>
                  <span className="block text-slate-400">Person Name:</span>
                  <span className="text-slate-800">{booking.personName}</span>
                </div>
                <div>
                  <span className="block text-slate-400">Reason:</span>
                  <span className="text-slate-700">{booking.reason || 'N/A'}</span>
                </div>
                {booking.uploadedFileUrl && (
                  <div>
                    <span className="block text-slate-400">Attachment:</span>
                    <a
                      href={booking.uploadedFileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline inline-flex items-center gap-1 font-medium text-indigo-600"
                    >
                      View Indent File <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs italic text-slate-400">Stage 1 Indent Form not yet submitted.</p>
            )}
          </div>

          {/* Section 2: Stage 2 Ticket Booking */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
                <Ticket className="w-4 h-4 text-indigo-600" />
                <span>Stage 2: Ticket Booking Details</span>
              </div>
              {booking.bookingTimestamp ? (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Completed • {formatDateDisplay(booking.bookingTimestamp, true)}
                </span>
              ) : onOpenStageAction && booking.indentTimestamp ? (
                <button
                  onClick={() => onOpenStageAction(booking, 2)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Book Ticket Now
                </button>
              ) : (
                <span className="text-[11px] font-medium text-slate-400">Pending Stage 1</span>
              )}
            </div>

            {booking.bookingTimestamp ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400">Travels / Carrier:</span>
                  <strong className="text-slate-800">{booking.travelsName}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Per Ticket Amount:</span>
                  <strong className="text-slate-800 font-mono">{formatCurrency(booking.perTicketAmount)}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Total Amount:</span>
                  <strong className="font-bold text-indigo-700 font-mono">{formatCurrency(booking.totalAmount)}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Status:</span>
                  <span className="font-medium text-slate-800">{booking.status}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs italic text-slate-400">Stage 2 Ticket details not yet recorded.</p>
            )}
          </div>

          {/* Section 3: Stage 3 Travel / Cancel */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
                <PlaneTakeoff className="w-4 h-4 text-indigo-600" />
                <span>Stage 3: Travel Completion / Cancel</span>
              </div>
              {booking.travelTimestamp ? (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Completed • {formatDateDisplay(booking.travelTimestamp, true)}
                </span>
              ) : onOpenStageAction && booking.bookingTimestamp ? (
                <button
                  onClick={() => onOpenStageAction(booking, 3)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Update Travel
                </button>
              ) : (
                <span className="text-[11px] font-medium text-slate-400">Pending Stage 2</span>
              )}
            </div>

            {booking.travelTimestamp ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400">Status of Travel:</span>
                  <strong className={booking.isCancelled ? 'text-rose-600' : 'text-emerald-700'}>
                    {booking.statusOfTravel}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-400">Bill Number:</span>
                  <strong className="font-mono text-slate-800">{booking.billNumber}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Billed Total:</span>
                  <strong className="font-bold text-indigo-700 font-mono">{formatCurrency(booking.totalAmountStage3)}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Type of Bill:</span>
                  <span className="text-slate-800">{booking.typeOfBill}</span>
                </div>
                {booking.copyOfBillUrl && (
                  <div className="col-span-2">
                    <span className="block text-slate-400">Bill Copy:</span>
                    <a
                      href={booking.copyOfBillUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline inline-flex items-center gap-1 font-medium text-indigo-600"
                    >
                      View Invoice File <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs italic text-slate-400">Stage 3 travel completion not yet filed.</p>
            )}
          </div>

          {/* Section 4: Stage 4 Payment */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                <span>Stage 4: Payment Reconciliation</span>
              </div>
              {booking.paymentTimestamp ? (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Completed • {formatDateDisplay(booking.paymentTimestamp, true)}
                </span>
              ) : onOpenStageAction && booking.travelTimestamp ? (
                <button
                  onClick={() => onOpenStageAction(booking, 4)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Record Payment
                </button>
              ) : (
                <span className="text-[11px] font-medium text-slate-400">Pending Stage 3</span>
              )}
            </div>

            {booking.paymentTimestamp ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400">Payment Status:</span>
                  <strong className="text-slate-800">{booking.status2}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Amount Paid:</span>
                  <strong className="font-bold text-emerald-700 font-mono">{formatCurrency(booking.amountPaid)}</strong>
                </div>
              </div>
            ) : (
              <p className="text-xs italic text-slate-400">Stage 4 payment not yet recorded.</p>
            )}
          </div>

          {/* Section 5: Stage 5 Tally Entry */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-slate-700">
                <BookCheck className="w-4 h-4 text-indigo-600" />
                <span>Stage 5: Tally Accounting Entry</span>
              </div>
              {booking.tallyTimestamp ? (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Completed • {formatDateDisplay(booking.tallyTimestamp, true)}
                </span>
              ) : onOpenStageAction && booking.paymentTimestamp ? (
                <button
                  onClick={() => onOpenStageAction(booking, 5)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Closeout Tally
                </button>
              ) : (
                <span className="text-[11px] font-medium text-slate-400">Pending Stage 4</span>
              )}
            </div>

            {booking.tallyTimestamp ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400">Tally Status:</span>
                  <strong className="text-slate-800">{booking.status3}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Remark / Voucher:</span>
                  <span className="text-slate-800">{booking.remark}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs italic text-slate-400">Stage 5 Tally closeout not yet completed.</p>
            )}
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
