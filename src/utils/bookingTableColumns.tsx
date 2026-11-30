import type { ColumnDef } from '../components/common/DataTable';
import type { BookingRecord } from '../types';
import { COLS, formatDateDisplay, hasValue } from './columns';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
});

function field(
  header: string,
  key: keyof BookingRecord,
  column: number,
  kind: 'text' | 'date' | 'money' | 'file' = 'text',
): ColumnDef<BookingRecord> {
  return {
    header,
    accessorKey: key,
    sortable: kind !== 'file',
    cell: (booking) => {
      const value = booking[key];
      if (!hasValue(booking.rawRow[column])) return <span className="text-slate-400">—</span>;
      if (key === 'bookingNo') return <span className="whitespace-nowrap font-mono font-bold text-indigo-700">{booking.bookingNo}</span>;
      if (kind === 'date') return formatDateDisplay(value);
      if (kind === 'money') return currency.format(Number(value));
      if (kind === 'file') {
        const url = String(value);
        return /^https?:\/\//i.test(url) ? (
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}
            className="whitespace-nowrap font-semibold text-indigo-700 hover:underline">
            Open file
          </a>
        ) : <span className="text-slate-400">—</span>;
      }
      return <span className="block max-w-72 whitespace-normal break-words">{String(value)}</span>;
    },
  };
}

export const bookingFormColumns = [
  field('Booking No', 'bookingNo', COLS.BOOKING_NO),
  field('Firm / Company Name', 'firmName', COLS.FIRM_NAME),
  field('Head Traveler', 'headTraveler', COLS.HEAD_TRAVELER),
  field('Other Travelers', 'otherTravelers', COLS.OTHER_TRAVELERS),
  field('Travel Date', 'flightDate', COLS.FLIGHT_DATE, 'date'),
  field('Flight Time', 'flightTime', COLS.FLIGHT_TIME),
  field('No. of Tickets', 'noOfTickets', COLS.NO_OF_TICKETS),
  field('Type of Booking', 'typeOfBooking', COLS.TYPE_OF_BOOKING),
  field('Booked By', 'bookedBy', COLS.BOOKED_BY),
  field('Agent Name', 'agentName', COLS.AGENT_NAME),
  field('Agent Rate', 'agentRate', COLS.AGENT_RATE, 'money'),
  field('Self Name / Portal', 'selfName', COLS.SELF_NAME),
  field('Self Rate', 'selfRate', COLS.SELF_RATE, 'money'),
];

export const indentFormColumns = [
  field('TRP No', 'trpNo', COLS.TRP_NO),
  field('Person Name', 'personName', COLS.PERSON_NAME),
  field('No. of Persons', 'noOfPersons', COLS.NO_OF_PERSONS),
  field('Origin (From)', 'from', COLS.FROM),
  field('Destination (To)', 'to', COLS.TO),
  field('Type of Travel', 'typeOfTravel', COLS.TYPE_OF_TRAVEL),
  field('Departure Date', 'departureDate', COLS.DEPARTURE_DATE, 'date'),
  field('Reason / Purpose', 'reason', COLS.REASON),
  field('Indent Approval / Requisition', 'uploadedFileUrl', COLS.UPLOADED_FILE_URL, 'file'),
];

export const ticketFormColumns = [
  field('Carrier / Travels', 'travelsName', COLS.TRAVELS_NAME_S2),
  field('Per Ticket Amount', 'perTicketAmount', COLS.PER_TICKET_AMOUNT_S2, 'money'),
  field('Total Fare', 'totalAmount', COLS.TOTAL_AMOUNT_S2, 'money'),
  field('Booking Status', 'status', COLS.STATUS_S2),
];

export const travelFormColumns = [
  field('Status of Travel', 'statusOfTravel', COLS.STATUS_OF_TRAVEL),
  field('Actual Carrier / Travels', 'travelsNameStage3', COLS.TRAVELS_NAME_S3),
  field('Actual Per Ticket Amount', 'perTicketAmountStage3', COLS.PER_TICKET_AMOUNT_S3, 'money'),
  field('Total Bill Amount', 'totalAmountStage3', COLS.TOTAL_AMOUNT_S3, 'money'),
  field('Bill / Invoice Number', 'billNumber', COLS.BILL_NUMBER),
  field('Type of Bill', 'typeOfBill', COLS.TYPE_OF_BILL),
  field('Charges', 'charges', COLS.CHARGES, 'money'),
  field('Copy of Bill / Invoice', 'copyOfBillUrl', COLS.COPY_OF_BILL_URL, 'file'),
];

export const paymentFormColumns = [
  field('Payment Status', 'status2', COLS.STATUS2),
  field('Amount Paid', 'amountPaid', COLS.AMOUNT_PAID, 'money'),
];

export const tallyFormColumns = [
  field('Tally Status', 'status3', COLS.STATUS3),
  field('Ledger Remark', 'remark', COLS.REMARK),
];
