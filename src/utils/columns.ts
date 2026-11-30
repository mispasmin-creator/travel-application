import { BookingRecord, WorkflowStage } from '../types';
import { format, parseISO, isValid } from 'date-fns';

// 54-Column Indices (0-indexed)
export const COLS = {
  // Stage 0: Initial Booking
  TIMESTAMP: 0,
  BOOKING_NO: 1,
  FIRM_NAME: 2,
  HEAD_TRAVELER: 3,
  OTHER_TRAVELERS: 4,
  FLIGHT_DATE: 5,
  FLIGHT_TIME: 6,
  NO_OF_TICKETS: 7,
  TYPE_OF_BOOKING: 8,
  BOOKED_BY: 9,
  AGENT_NAME: 10,
  AGENT_RATE: 11,
  SELF_NAME: 12,
  SELF_RATE: 13,

  // Stage 1: Indent Form
  INDENT_TIMESTAMP: 15,
  TRP_NO: 17,
  PERSON_NAME: 18,
  NO_OF_PERSONS: 19,
  FROM: 20,
  TO: 21,
  TYPE_OF_TRAVEL: 22,
  DEPARTURE_DATE: 23,
  REASON: 24,
  UPLOADED_FILE_URL: 25,

  // Stage 2: Booking of Ticket
  BOOKING_TIMESTAMP: 27,
  TRAVELS_NAME_S2: 29,
  PER_TICKET_AMOUNT_S2: 30,
  TOTAL_AMOUNT_S2: 31,
  STATUS_S2: 32,

  // Stage 3: Travel Completed / Cancelled
  TRAVEL_TIMESTAMP: 34,
  STATUS_OF_TRAVEL: 36,
  TRAVELS_NAME_S3: 37,
  PER_TICKET_AMOUNT_S3: 38,
  TOTAL_AMOUNT_S3: 39,
  BILL_NUMBER: 40,
  TYPE_OF_BILL: 41,
  COPY_OF_BILL_URL: 42,
  CHARGES: 43,

  // Stage 4: Get Payment
  PAYMENT_TIMESTAMP: 45,
  STATUS2: 47,
  AMOUNT_PAID: 48,

  // Stage 5: Tally Entry
  TALLY_TIMESTAMP: 50,
  STATUS3: 52,
  REMARK: 53,
} as const;

export const hasValue = (val: any): boolean => {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (typeof val === 'number') return true;
  if (val instanceof Date) return true;
  return Boolean(val);
};

export const safeString = (val: any, fallback = ''): string => {
  if (val === null || val === undefined) return fallback;
  if (val instanceof Date) {
    return isValid(val) ? format(val, 'yyyy-MM-dd HH:mm') : fallback;
  }
  return String(val).trim();
};

export const safeNumber = (val: any, fallback = 0): number => {
  if (val === null || val === undefined || val === '') return fallback;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? fallback : parsed;
};

const sheetDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
const sheetTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Older Apps Script deployments serialize Sheet date and time cells as UTC instants.
const getSheetInstant = (value: unknown): Date | undefined => {
  if (value instanceof Date) return isValid(value) ? value : undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return;
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
};

export const cleanFlightTime = (val: any): string => {
  if (!val) return '';
  const instant = getSheetInstant(val);
  if (instant) return sheetTimeFormat.format(instant);
  const str = safeString(val);
  if (str.includes('1899-12-30')) {
    const parts = str.split(/[ T]/);
    if (parts.length > 1) {
      return parts[1].slice(0, 5);
    }
  }
  return str;
};

export const cleanDateForInput = (val: any): string => {
  if (!val) return '';
  const instant = getSheetInstant(val);
  if (instant) return sheetDateFormat.format(instant);
  const str = safeString(val).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) {
    return match[1];
  }
  return str;
};

export const formatDateDisplay = (dateVal: any, includeTime = false): string => {
  if (!dateVal) return '-';
  try {
    const d = typeof dateVal === 'string' ? parseISO(dateVal) : new Date(dateVal);
    if (!isValid(d)) {
      // Return raw string if parseISO fails
      return String(dateVal);
    }
    return format(d, includeTime ? 'dd MMM yyyy, hh:mm a' : 'dd MMM yyyy');
  } catch {
    return String(dateVal);
  }
};

export const formatCurrency = (val: any): string => {
  const num = safeNumber(val);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

/**
 * Maps a raw 54-column row into a structured BookingRecord
 */
export const rowToBookingRecord = (row: any[]): BookingRecord => {
  const getCol = (idx: number) => (row && row.length > idx ? row[idx] : '');

  const timestamp = safeString(getCol(COLS.TIMESTAMP));
  const indentTimestamp = safeString(getCol(COLS.INDENT_TIMESTAMP));
  const bookingTimestamp = safeString(getCol(COLS.BOOKING_TIMESTAMP));
  const travelTimestamp = safeString(getCol(COLS.TRAVEL_TIMESTAMP));
  const paymentTimestamp = safeString(getCol(COLS.PAYMENT_TIMESTAMP));
  const tallyTimestamp = safeString(getCol(COLS.TALLY_TIMESTAMP));

  const statusOfTravel = safeString(getCol(COLS.STATUS_OF_TRAVEL));
  const isCancelled = statusOfTravel.toLowerCase().includes('cancel');

  // Compute Current Stage according to sequential completion
  let currentStage: WorkflowStage = 'Pending Stage 1 (Indent)';
  if (hasValue(tallyTimestamp)) {
    currentStage = 'Completed';
  } else if (hasValue(paymentTimestamp)) {
    currentStage = 'Pending Stage 5 (Tally)';
  } else if (hasValue(travelTimestamp)) {
    currentStage = 'Pending Stage 4 (Payment)';
  } else if (hasValue(bookingTimestamp)) {
    currentStage = 'Pending Stage 3 (Travel/Cancel)';
  } else if (hasValue(indentTimestamp)) {
    currentStage = 'Pending Stage 2 (Booking)';
  } else {
    currentStage = 'Pending Stage 1 (Indent)';
  }

  return {
    timestamp,
    bookingNo: safeString(getCol(COLS.BOOKING_NO)),
    firmName: safeString(getCol(COLS.FIRM_NAME)),
    headTraveler: safeString(getCol(COLS.HEAD_TRAVELER)),
    otherTravelers: safeString(getCol(COLS.OTHER_TRAVELERS)),
    flightDate: cleanDateForInput(getCol(COLS.FLIGHT_DATE)),
    flightTime: cleanFlightTime(getCol(COLS.FLIGHT_TIME)),
    noOfTickets: safeNumber(getCol(COLS.NO_OF_TICKETS), 1),
    typeOfBooking: safeString(getCol(COLS.TYPE_OF_BOOKING), 'Flight'),
    bookedBy: safeString(getCol(COLS.BOOKED_BY)),
    agentName: safeString(getCol(COLS.AGENT_NAME)),
    agentRate: safeNumber(getCol(COLS.AGENT_RATE)),
    selfName: safeString(getCol(COLS.SELF_NAME)),
    selfRate: safeNumber(getCol(COLS.SELF_RATE)),

    indentTimestamp,
    trpNo: safeString(getCol(COLS.TRP_NO)),
    personName: safeString(getCol(COLS.PERSON_NAME)),
    noOfPersons: safeNumber(getCol(COLS.NO_OF_PERSONS)),
    from: safeString(getCol(COLS.FROM)),
    to: safeString(getCol(COLS.TO)),
    typeOfTravel: safeString(getCol(COLS.TYPE_OF_TRAVEL)),
    departureDate: cleanDateForInput(getCol(COLS.DEPARTURE_DATE)),
    reason: safeString(getCol(COLS.REASON)),
    uploadedFileUrl: safeString(getCol(COLS.UPLOADED_FILE_URL)),

    bookingTimestamp,
    travelsName: safeString(getCol(COLS.TRAVELS_NAME_S2)),
    perTicketAmount: safeNumber(getCol(COLS.PER_TICKET_AMOUNT_S2)),
    totalAmount: safeNumber(getCol(COLS.TOTAL_AMOUNT_S2)),
    status: safeString(getCol(COLS.STATUS_S2)),

    travelTimestamp,
    statusOfTravel,
    travelsNameStage3: safeString(getCol(COLS.TRAVELS_NAME_S3)),
    perTicketAmountStage3: safeNumber(getCol(COLS.PER_TICKET_AMOUNT_S3)),
    totalAmountStage3: safeNumber(getCol(COLS.TOTAL_AMOUNT_S3)),
    billNumber: safeString(getCol(COLS.BILL_NUMBER)),
    typeOfBill: safeString(getCol(COLS.TYPE_OF_BILL)),
    copyOfBillUrl: safeString(getCol(COLS.COPY_OF_BILL_URL)),
    charges: safeNumber(getCol(COLS.CHARGES)),

    paymentTimestamp,
    status2: safeString(getCol(COLS.STATUS2)),
    amountPaid: safeNumber(getCol(COLS.AMOUNT_PAID)),

    tallyTimestamp,
    status3: safeString(getCol(COLS.STATUS3)),
    remark: safeString(getCol(COLS.REMARK)),

    currentStage,
    isCancelled,
    rawRow: row,
  };
};

/**
 * Filter functions for each stage's pending queue
 * Rules:
 * Stage 1: col 0 has timestamp, col 15 is empty
 * Stage 2: col 15 has timestamp, col 27 is empty
 * Stage 3: col 27 has timestamp, col 34 is empty
 * Stage 4: col 34 has timestamp, col 45 is empty
 * Stage 5: col 45 has timestamp, col 50 is empty
 */
export const isPendingStage1 = (b: BookingRecord) => Boolean(b.timestamp && !b.indentTimestamp);
export const isPendingStage2 = (b: BookingRecord) => Boolean(b.indentTimestamp && !b.bookingTimestamp);
export const isPendingStage3 = (b: BookingRecord) => Boolean(b.bookingTimestamp && !b.travelTimestamp);
export const isPendingStage4 = (b: BookingRecord) => Boolean(b.travelTimestamp && !b.paymentTimestamp);
export const isPendingStage5 = (b: BookingRecord) => Boolean(b.paymentTimestamp && !b.tallyTimestamp);
export const isCompletedAll = (b: BookingRecord) => Boolean(b.tallyTimestamp);
