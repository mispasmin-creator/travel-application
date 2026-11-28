import { User, MasterData } from '../types';

export const INITIAL_MOCK_MASTER: MasterData = {
  firmNames: ['Global Enterprises Ltd', 'Rkl', 'Refrasynth'],
  typesOfBooking: ['Flight', 'Train', 'Hotel', 'Cab / Transport', 'Bus'],
  bookedBy: ['Ahitesh Tandan', 'Himani Pandey', 'Anjali Prasad', 'Sandhya S Nair', 'Admin Desk'],
  headTravelers: ['Rahul Sharma', 'Amit Verma', 'Pooja Singh', 'Vikram Malhotra', 'Suresh Raina', 'Rajesh Patel'],
  bookingStatuses: ['Booked', 'Cancelled', 'Booked And Cancel'],
  statusOfTravel: ['Travelled', 'Cancelled'],
  typesOfBill: ['Tax Invoice', 'GST Bill', 'Cash Receipt', 'Credit Note', 'Cancellation Voucher'],
  paymentStatuses: ['Paid in Full', 'Partially Paid', 'Pending Payment', 'Waived / Adjust'],
};

export const INITIAL_MOCK_USERS: User[] = [
  {
    username: 'admin',
    password: 'password123',
    role: 'Super Administrator',
    firmName: 'Global Enterprises Ltd',
    permissions: {
      bookingDetails: true,
      indentForm: true,
      bookingOfTicket: true,
      travelCancelled: true,
      getPayment: true,
      tallyEntry: true,
    },
  },
  {
    username: 'indent_officer',
    password: 'password123',
    role: 'Indent & Logistics Officer',
    firmName: 'Global Enterprises Ltd',
    permissions: {
      bookingDetails: true,
      indentForm: true,
      bookingOfTicket: false,
      travelCancelled: false,
      getPayment: false,
      tallyEntry: false,
    },
  },
  {
    username: 'ticket_agent',
    password: 'password123',
    role: 'Ticketing Executive',
    firmName: 'Skylink Travel Solutions',
    permissions: {
      bookingDetails: false,
      indentForm: false,
      bookingOfTicket: true,
      travelCancelled: true,
      getPayment: false,
      tallyEntry: false,
    },
  },
  {
    username: 'accounts',
    password: 'password123',
    role: 'Accounts & Finance Head',
    firmName: 'Global Enterprises Ltd',
    permissions: {
      bookingDetails: true,
      indentForm: false,
      bookingOfTicket: false,
      travelCancelled: false,
      getPayment: true,
      tallyEntry: true,
    },
  },
];

// Helper to create a 54-column row filled with empty strings
const createRow = (): any[] => new Array(54).fill('');

// Row 1: Brand new booking, pending Stage 1 (Indent)
const row1 = createRow();
row1[0] = '2026-09-02 09:30';
row1[1] = 'BK-2026-001';
row1[2] = 'Global Enterprises Ltd';
row1[3] = 'Rajesh Sharma';
row1[4] = 'Pooja Sharma, Aryan Sharma';
row1[5] = '2026-09-12';
row1[6] = '14:30';
row1[7] = 3;
row1[8] = 'Flight';
row1[9] = 'Admin Desk';
row1[10] = 'Skyline Tours';
row1[11] = 7500;
row1[12] = 'Self Portal';
row1[13] = 7200;

// Row 2: Completed Stage 1, pending Stage 2 (Booking of Ticket)
const row2 = createRow();
row2[0] = '2026-09-01 11:15';
row2[1] = 'BK-2026-002';
row2[2] = 'Apex Tech Corp';
row2[3] = 'Ananya Sen';
row2[4] = 'Vikram Malhotra';
row2[5] = '2026-09-15';
row2[6] = '08:45';
row2[7] = 2;
row2[8] = 'Flight';
row2[9] = 'HR Department';
row2[10] = 'AirConnect Agency';
row2[11] = 6800;
row2[12] = 'Direct';
row2[13] = 6500;
// Stage 1 fields
row2[15] = '2026-09-01 14:20';
row2[17] = 'TRP-8802';
row2[18] = 'Ananya Sen';
row2[19] = 2;
row2[20] = 'Mumbai (BOM)';
row2[21] = 'Bengaluru (BLR)';
row2[22] = 'Business Trip';
row2[23] = '2026-09-15';
row2[24] = 'Annual Client Strategy Conference';
row2[25] = 'https://drive.google.com/file/d/sample-indent-approval-doc/view';

// Row 3: Completed Stage 1 & 2, pending Stage 3 (Travel / Cancellation)
const row3 = createRow();
row3[0] = '2026-08-28 10:00';
row3[1] = 'BK-2026-003';
row3[2] = 'Zenith Logistics';
row3[3] = 'Kavita Patel';
row3[4] = '';
row3[5] = '2026-09-08';
row3[6] = '18:10';
row3[7] = 1;
row3[8] = 'Flight';
row3[9] = 'Operations Desk';
row3[10] = 'Royal Travels';
row3[11] = 5200;
row3[12] = 'Direct';
row3[13] = 5000;
// Stage 1
row3[15] = '2026-08-28 11:30';
row3[17] = 'TRP-8791';
row3[18] = 'Kavita Patel';
row3[19] = 1;
row3[20] = 'Delhi (DEL)';
row3[21] = 'Kolkata (CCU)';
row3[22] = 'Client Onsite Audit';
row3[23] = '2026-09-08';
row3[24] = 'Q3 Compliance Audit at Kolkata HQ';
row3[25] = '';
// Stage 2
row3[27] = '2026-08-29 16:45';
row3[29] = 'IndiGo 6E-205';
row3[30] = 5400;
row3[31] = 5400;
row3[32] = 'Confirmed';

// Row 4: Completed Stage 1, 2, 3, pending Stage 4 (Get Payment)
const row4 = createRow();
row4[0] = '2026-08-20 08:30';
row4[1] = 'BK-2026-004';
row4[2] = 'Global Enterprises Ltd';
row4[3] = 'Siddharth Rao';
row4[4] = 'Amitabh Verma';
row4[5] = '2026-08-25';
row4[6] = '07:00';
row4[7] = 2;
row4[8] = 'Flight';
row4[9] = 'Accounts Admin';
row4[10] = 'Falcon Travels';
row4[11] = 8200;
row4[12] = 'Direct';
row4[13] = 8000;
// Stage 1
row4[15] = '2026-08-20 10:00';
row4[17] = 'TRP-8740';
row4[18] = 'Siddharth Rao';
row4[19] = 2;
row4[20] = 'Hyderabad (HYD)';
row4[21] = 'Delhi (DEL)';
row4[22] = 'Executive Summit';
row4[23] = '2026-08-25';
row4[24] = 'Industry Technology Conclave 2026';
row4[25] = '';
// Stage 2
row4[27] = '2026-08-21 12:00';
row4[29] = 'Air India AI-542';
row4[30] = 8150;
row4[31] = 16300;
row4[32] = 'Confirmed';
// Stage 3
row4[34] = '2026-08-26 10:15';
row4[36] = 'Travelled';
row4[37] = 'Air India';
row4[38] = 8150;
row4[39] = 16300;
row4[40] = 'INV-AI-2026-991';
row4[41] = 'Tax Invoice';
row4[42] = 'https://drive.google.com/file/d/sample-flight-bill/view';
row4[43] = 0;

// Row 5: Completed Stage 1, 2, 3, 4, pending Stage 5 (Tally Entry)
const row5 = createRow();
row5[0] = '2026-08-15 14:00';
row5[1] = 'BK-2026-005';
row5[2] = 'Apex Tech Corp';
row5[3] = 'Neha Gupta';
row5[4] = '';
row5[5] = '2026-08-22';
row5[6] = '19:40';
row5[7] = 1;
row5[8] = 'Flight';
row5[9] = 'Finance Team';
row5[10] = 'Skyline Tours';
row5[11] = 6100;
row5[12] = 'Direct';
row5[13] = 5900;
// Stage 1
row5[15] = '2026-08-15 15:30';
row5[17] = 'TRP-8712';
row5[18] = 'Neha Gupta';
row5[19] = 1;
row5[20] = 'Chennai (MAA)';
row5[21] = 'Mumbai (BOM)';
row5[22] = 'Regional Meet';
row5[23] = '2026-08-22';
row5[24] = 'Vendor Negotiations';
row5[25] = '';
// Stage 2
row5[27] = '2026-08-16 09:30';
row5[29] = 'Vistara UK-833';
row5[30] = 6050;
row5[31] = 6050;
row5[32] = 'Confirmed';
// Stage 3
row5[34] = '2026-08-23 11:00';
row5[36] = 'Travelled';
row5[37] = 'Vistara';
row5[38] = 6050;
row5[39] = 6050;
row5[40] = 'BILL-VIS-772';
row5[41] = 'GST Bill';
row5[42] = '';
row5[43] = 0;
// Stage 4
row5[45] = '2026-08-28 16:20';
row5[47] = 'Paid in Full';
row5[48] = 6050;

// Row 6: Fully Completed Booking (All stages done)
const row6 = createRow();
row6[0] = '2026-08-10 10:00';
row6[1] = 'BK-2026-006';
row6[2] = 'Global Enterprises Ltd';
row6[3] = 'Manoj Tiwari';
row6[4] = '';
row6[5] = '2026-08-18';
row6[6] = '06:15';
row6[7] = 1;
row6[8] = 'Flight';
row6[9] = 'Executive Secretary';
row6[10] = 'AirConnect Agency';
row6[11] = 7300;
row6[12] = 'Direct';
row6[13] = 7100;
// Stage 1
row6[15] = '2026-08-10 11:00';
row6[17] = 'TRP-8690';
row6[18] = 'Manoj Tiwari';
row6[19] = 1;
row6[20] = 'Delhi (DEL)';
row6[21] = 'Pune (PNQ)';
row6[22] = 'Factory Visit';
row6[23] = '2026-08-18';
row6[24] = 'Semi-annual manufacturing facility inspection';
row6[25] = '';
// Stage 2
row6[27] = '2026-08-11 15:10';
row6[29] = 'SpiceJet SG-102';
row6[30] = 7250;
row6[31] = 7250;
row6[32] = 'Confirmed';
// Stage 3
row6[34] = '2026-08-19 14:00';
row6[36] = 'Travelled';
row6[37] = 'SpiceJet';
row6[38] = 7250;
row6[39] = 7250;
row6[40] = 'INV-SG-5002';
row6[41] = 'Tax Invoice';
row6[42] = '';
row6[43] = 0;
// Stage 4
row6[45] = '2026-08-22 17:00';
row6[47] = 'Received';
row6[48] = 7250;
// Stage 5
row6[50] = '2026-08-24 11:30';
row6[52] = 'Tally Reconciled';
row6[53] = 'Voucher #TY-2026-881 ledger posted under Travel Expenses';

export const INITIAL_MOCK_ROWS: any[][] = [];
