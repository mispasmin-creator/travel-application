// Type definitions for FMS - Flight/Travel Booking Management System

export interface UserPermissions {
  bookingDetails: boolean;
  indentForm: boolean;
  bookingOfTicket: boolean;
  travelCancelled: boolean;
  getPayment: boolean;
  tallyEntry: boolean;
  reports?: boolean;
  userManagement?: boolean;
}

export interface User {
  username: string;
  password?: string;
  hasPassword?: boolean;
  role: string;
  firmName: string;
  permissions: UserPermissions;
}

export interface SaveUserPayload {
  action: 'saveUser';
  username: string;
  password?: string;
  role: string;
  firmName: string;
  permissions: UserPermissions;
}

// 54-Column Schema Structured Record
export interface BookingRecord {
  // Stage 0: Booking Details (cols 0-13)
  timestamp: string;           // col 0
  bookingNo: string;           // col 1 (Primary Key / Identifier)
  firmName: string;            // col 2
  headTraveler: string;        // col 3
  otherTravelers: string;      // col 4
  flightDate: string;          // col 5
  flightTime: string;          // col 6
  noOfTickets: number | string;// col 7
  typeOfBooking: string;       // col 8
  bookedBy: string;            // col 9
  agentName: string;           // col 10
  agentRate: number | string;  // col 11
  selfName: string;            // col 12
  selfRate: number | string;   // col 13

  // Stage 1: Indent Form (timestamp col 15, data cols 17-25)
  indentTimestamp: string;     // col 15
  trpNo: string;               // col 17
  personName: string;          // col 18
  noOfPersons: number | string;// col 19
  from: string;                // col 20
  to: string;                  // col 21
  typeOfTravel: string;        // col 22
  departureDate: string;       // col 23
  reason: string;              // col 24
  uploadedFileUrl: string;     // col 25

  // Stage 2: Booking of Ticket (timestamp col 27, data cols 29-32)
  bookingTimestamp: string;    // col 27
  travelsName: string;         // col 29
  perTicketAmount: number | string; // col 30
  totalAmount: number | string;     // col 31
  status: string;              // col 32

  // Stage 3: Travel Completed/Cancelled (timestamp col 34, data cols 36-43)
  travelTimestamp: string;     // col 34
  statusOfTravel: string;      // col 36 (e.g., "Travelled" | "Cancelled")
  travelsNameStage3: string;   // col 37
  perTicketAmountStage3: number | string; // col 38
  totalAmountStage3: number | string;     // col 39
  billNumber: string;          // col 40
  typeOfBill: string;          // col 41
  copyOfBillUrl: string;       // col 42
  charges: number | string;    // col 43

  // Stage 4: Get Payment (timestamp col 45, data cols 47-48)
  paymentTimestamp: string;    // col 45
  status2: string;             // col 47
  amountPaid: number | string; // col 48

  // Stage 5: Tally Entry (timestamp col 50, data cols 52-53)
  tallyTimestamp: string;      // col 50
  status3: string;             // col 52
  remark: string;              // col 53

  // Computed Workflow Stage
  currentStage: WorkflowStage;
  isCancelled: boolean;
  rawRow: any[];
}

export type WorkflowStage =
  | 'Pending Stage 1 (Indent)'
  | 'Pending Stage 2 (Booking)'
  | 'Pending Stage 3 (Travel/Cancel)'
  | 'Pending Stage 4 (Payment)'
  | 'Pending Stage 5 (Tally)'
  | 'Completed'
  | 'Cancelled';

// Payload Types
export interface CreateBookingPayload {
  action: 'createBooking';
  bookingNo: string;
  firmName: string;
  headTraveler: string;
  otherTravelers?: string;
  flightDate: string;
  flightTime?: string;
  noOfTickets: number;
  typeOfBooking: string;
  bookedBy: string;
  agentName?: string;
  agentRate?: number;
  selfName?: string;
  selfRate?: number;
}

export interface Stage1Payload {
  trpNo: string;
  personName: string;
  noOfPersons: number;
  from: string;
  to: string;
  typeOfTravel: string;
  departureDate: string;
  reason: string;
  uploadedFileUrl?: string;
}

export interface Stage2Payload {
  travelsName: string;
  perTicketAmount: number;
  totalAmount: number;
  status: string;
}

export interface Stage3Payload {
  statusOfTravel: 'Travelled' | 'Cancelled' | string;
  travelsName: string;
  perTicketAmount: number;
  totalAmount: number;
  billNumber: string;
  typeOfBill: string;
  copyOfBillUrl?: string;
  charges: number;
}

export interface Stage4Payload {
  status2: string;
  amountPaid: number;
}

export interface Stage5Payload {
  status3: string;
  remark: string;
}

export type UpdateActualPayload = {
  action: 'updateActual';
  bookingNo: string;
  stage: 1 | 2 | 3 | 4 | 5;
} & (Stage1Payload | Stage2Payload | Stage3Payload | Stage4Payload | Stage5Payload);

export interface UploadFilePayload {
  action: 'uploadFile';
  bookingNo: string;
  stage: number | string;
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface ApiResponse<T = any> {
  status?: string;
  success?: boolean;
  message?: string;
  data?: T;
  url?: string;
  bookingNo?: string;
  stage?: number;
}

export interface MasterData {
  firmNames: string[];
  typesOfBooking: string[];
  bookedBy: string[];
  headTravelers: string[];
  bookingStatuses?: string[];
  statusOfTravel?: string[];
  typesOfBill?: string[];
  paymentStatuses?: string[];
}

