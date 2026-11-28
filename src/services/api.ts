import {
  User,
  MasterData,
  CreateBookingPayload,
  UpdateActualPayload,
  UploadFilePayload,
  ApiResponse,
  Stage1Payload,
  Stage2Payload,
  Stage3Payload,
  Stage4Payload,
  Stage5Payload,
  SaveUserPayload,
} from '../types';
import { COLS } from '../utils/columns';
import { INITIAL_MOCK_ROWS, INITIAL_MOCK_MASTER } from './mockData';
import { format } from 'date-fns';

const STORAGE_KEY_URL = 'fms_apps_script_url';
export const ACTIVE_DEPLOYMENT_URL = 'https://script.google.com/macros/s/AKfycbzNSL4_55F9puVC1RcmG7xiWYOI90gAHB8mPPVh9p1P0O4xfHCERGpLeEK29hin-ULEMA/exec';
const DEFAULT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || ACTIVE_DEPLOYMENT_URL;

// In-memory persistent mock state for immediate offline testing/fallback of bookings
let memoryRows: any[][] = [...INITIAL_MOCK_ROWS.map((r) => [...r])];
let memoryMaster: MasterData = { ...INITIAL_MOCK_MASTER };

export const getBaseUrl = (): string => {
  try {
    const envUrl = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
    const stored = (localStorage.getItem(STORAGE_KEY_URL) || '').trim();

    // Use stored URL only if it is a valid Google Apps Script exec URL
    if (stored && stored.startsWith('https://script.google.com/macros/s/') && stored.includes('/exec')) {
      return stored;
    }
    if (envUrl && envUrl.startsWith('http')) {
      return envUrl;
    }
    return ACTIVE_DEPLOYMENT_URL;
  } catch {
    return ACTIVE_DEPLOYMENT_URL;
  }
};

export const setBaseUrl = (url: string): void => {
  try {
    localStorage.setItem(STORAGE_KEY_URL, url.trim());
  } catch (e) {
    console.warn('Could not save Base URL to localStorage', e);
  }
};

export const resetToDefaultUrl = (): string => {
  try {
    localStorage.setItem(STORAGE_KEY_URL, ACTIVE_DEPLOYMENT_URL);
  } catch {}
  return ACTIVE_DEPLOYMENT_URL;
};

export const resetMockData = () => {
  memoryRows = [...INITIAL_MOCK_ROWS.map((r) => [...r])];
  memoryMaster = { ...INITIAL_MOCK_MASTER };
};

/**
 * Fetch with timeout helper (Default 30s to accommodate Google Apps Script cold starts)
 */
const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 30000): Promise<Response> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

/**
 * Test Connection to Google Apps Script Web App
 */
export const testConnection = async (url: string): Promise<{ success: boolean; message: string; userCount?: number }> => {
  if (!url || !url.startsWith('http')) {
    return { success: false, message: 'Invalid URL. Must start with https://' };
  }

  try {
    const testUrl = `${url}${url.includes('?') ? '&' : '?'}action=getUsers`;
    const res = await fetchWithTimeout(testUrl, { method: 'GET' }, 12000);

    if (!res.ok) {
      return { success: false, message: `Server responded with HTTP ${res.status}: ${res.statusText}` };
    }

    const data = await res.json();
    if (Array.isArray(data)) {
      return { success: true, message: `Connected successfully! Found ${data.length} users.`, userCount: data.length };
    } else if (data && typeof data === 'object') {
      return { success: true, message: 'Connected to Apps Script endpoint successfully!' };
    }
    return { success: false, message: 'Endpoint reached, but unexpected data format returned.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to connect. Check URL and Web App permissions (Anyone).' };
  }
};

/**
 * GET Users directly from Google Sheet (Login Page / Users tab)
 * CRITICAL: Never return fake mock users. Return live users or empty array.
 */
export const fetchUsers = async (): Promise<User[]> => {
  const url = getBaseUrl();
  if (url && url.startsWith('http')) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const endpoint = `${url}${url.includes('?') ? '&' : '?'}action=getUsers`;
        const res = await fetchWithTimeout(endpoint, { method: 'GET' }, 20000);
        if (res.ok) {
          const text = await res.text();
          if (text.startsWith('[') || text.startsWith('{')) {
            const data = JSON.parse(text);
            if (Array.isArray(data)) {
              return data;
            }
          }
        }
        console.warn(`Live fetchUsers attempt ${attempt} returned non-ok status:`, res.status);
      } catch (err) {
        console.warn(`Live fetchUsers attempt ${attempt} failed:`, err);
      }
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }
  return [];
};

// Last successful raw rows cache to prevent temporary UI flickering
let cachedRawRows: any[][] = [];

/**
 * GET Raw Data (54 Columns)
 */
export const fetchData = async (): Promise<any[][]> => {
  const url = getBaseUrl();
  if (url && url.startsWith('http')) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const endpoint = `${url}${url.includes('?') ? '&' : '?'}action=getData`;
        const res = await fetchWithTimeout(endpoint);
        if (res.ok) {
          const text = await res.text();
          if (text.startsWith('[') || text.startsWith('{')) {
            const data = JSON.parse(text);
            if (Array.isArray(data) && data.length > 0) {
              cachedRawRows = data;
              return data;
            }
          }
        }
        console.warn(`Live fetchData attempt ${attempt} returned non-ok status:`, res.status);
      } catch (err) {
        console.warn(`Live fetchData attempt ${attempt} failed:`, err);
      }
      // Wait 1s before retry
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  // If live fetch temporarily failed, preserve last cached data
  if (cachedRawRows.length > 0) {
    return cachedRawRows;
  }
  return [];
};

/**
 * GET Master Data (Firm Names, Types of Booking, Booked By, Head Travelers)
 */
export const fetchMasterData = async (): Promise<MasterData> => {
  const url = getBaseUrl();
  if (url && url.startsWith('http')) {
    try {
      const endpoint = `${url}${url.includes('?') ? '&' : '?'}action=getMasterData`;
      const res = await fetchWithTimeout(endpoint);
      if (res.ok) {
        const text = await res.text();
        if (text.startsWith('Invalid Action') || text.startsWith('Error:')) {
          throw new Error(`Google Apps Script returned: "${text}". Please ensure the latest Code.gs is deployed as "New version" in Apps Script.`);
        }
        let data: any;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(`Invalid JSON received from Apps Script: ${text.slice(0, 100)}`);
        }

        if (data && typeof data === 'object') {
          let bookingStatuses: string[] = [];
          if (Array.isArray(data.bookingStatuses) && data.bookingStatuses.length > 0) {
            bookingStatuses = data.bookingStatuses;
          } else if (
            Array.isArray(data.typesOfBooking) &&
            data.typesOfBooking.some((v: string) =>
              ['booked', 'cancel', 'wait', 'tentative', 'confirm'].some((k) =>
                String(v).toLowerCase().includes(k)
              )
            )
          ) {
            // The sheet's "Booking Status" column was received under typesOfBooking
            bookingStatuses = data.typesOfBooking;
          } else {
            bookingStatuses = ['Booked', 'Cancelled', 'Booked And Cancel'];
          }

          let statusOfTravel: string[] = [];
          const candidateKeys = [
            'statusOfTravel',
            'statusOfTravelList',
            'Status of Travel',
            'Status Of Travel',
            'status_of_travel',
            'statusoftravel',
            'travelStatus',
            'Travel Status',
            'Travel Outcome',
            'travelOutcome',
          ];

          for (const k of candidateKeys) {
            if (Array.isArray(data[k]) && data[k].length > 0) {
              statusOfTravel = data[k];
              break;
            }
          }

          if (statusOfTravel.length === 0) {
            for (const key of Object.keys(data)) {
              const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanKey.includes('statusoftravel') ||
                cleanKey.includes('travelstatus') ||
                (cleanKey.includes('travel') && cleanKey.includes('status')) ||
                cleanKey.includes('traveloutcome') ||
                (cleanKey.includes('outcome') && !cleanKey.includes('booking'))
              ) {
                if (Array.isArray(data[key]) && data[key].length > 0) {
                  statusOfTravel = data[key];
                  break;
                }
              }
            }
          }

          if (statusOfTravel.length === 0 && data.columns && typeof data.columns === 'object') {
            for (const col of Object.keys(data.columns)) {
              const cleanCol = col.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanCol.includes('statusoftravel') ||
                cleanCol.includes('travelstatus') ||
                (cleanCol.includes('travel') && cleanCol.includes('status')) ||
                cleanCol.includes('outcome')
              ) {
                if (Array.isArray(data.columns[col]) && data.columns[col].length > 0) {
                  statusOfTravel = data.columns[col];
                  break;
                }
              }
            }
          }

          if (statusOfTravel.length === 0) {
            statusOfTravel = ['Travelled', 'Cancelled'];
          }

          // Extract typesOfBill from all candidate keys
          let typesOfBill: string[] = [];
          const candidateBillKeys = [
            'typesOfBill',
            'typeOfBill',
            'Type of Bill',
            'Type Of Bill',
            'type_of_bill',
            'typeofbill',
            'billType',
            'Bill Type',
            'bill_type',
            'billtype',
          ];

          for (const k of candidateBillKeys) {
            if (Array.isArray(data[k]) && data[k].length > 0) {
              typesOfBill = data[k];
              break;
            }
          }

          if (typesOfBill.length === 0) {
            for (const key of Object.keys(data)) {
              const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanKey.includes('typeofbill') ||
                cleanKey.includes('billtype') ||
                (cleanKey.includes('bill') && cleanKey.includes('type'))
              ) {
                if (Array.isArray(data[key]) && data[key].length > 0) {
                  typesOfBill = data[key];
                  break;
                }
              }
            }
          }

          if (typesOfBill.length === 0 && data.columns && typeof data.columns === 'object') {
            for (const col of Object.keys(data.columns)) {
              const cleanCol = col.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanCol.includes('typeofbill') ||
                cleanCol.includes('billtype') ||
                (cleanCol.includes('bill') && cleanCol.includes('type'))
              ) {
                if (Array.isArray(data.columns[col]) && data.columns[col].length > 0) {
                  typesOfBill = data.columns[col];
                  break;
                }
              }
            }
          }

          if (typesOfBill.length === 0) {
            typesOfBill = ['Tax Invoice', 'GST Bill', 'Cash Receipt', 'Credit Note', 'Cancellation Voucher'];
          }

          // Extract paymentStatuses from candidate keys
          let paymentStatuses: string[] = [];
          const candidatePaymentKeys = [
            'paymentStatuses',
            'paymentStatus',
            'paymentStatusList',
            'Payment Status',
            'PaymentStatus',
            'Payment_Status',
            'payment_status',
            'paymentstatus',
          ];

          for (const k of candidatePaymentKeys) {
            if (Array.isArray(data[k]) && data[k].length > 0) {
              paymentStatuses = data[k];
              break;
            }
          }

          if (paymentStatuses.length === 0) {
            for (const key of Object.keys(data)) {
              const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanKey.includes('paymentstatus') ||
                (cleanKey.includes('payment') && cleanKey.includes('status'))
              ) {
                if (Array.isArray(data[key]) && data[key].length > 0) {
                  paymentStatuses = data[key];
                  break;
                }
              }
            }
          }

          if (paymentStatuses.length === 0 && data.columns && typeof data.columns === 'object') {
            for (const col of Object.keys(data.columns)) {
              const cleanCol = col.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (
                cleanCol.includes('paymentstatus') ||
                (cleanCol.includes('payment') && cleanCol.includes('status'))
              ) {
                if (Array.isArray(data.columns[col]) && data.columns[col].length > 0) {
                  paymentStatuses = data.columns[col];
                  break;
                }
              }
            }
          }

          if (paymentStatuses.length === 0) {
            paymentStatuses = ['Paid in Full', 'Partially Paid', 'Pending Payment', 'Waived / Adjust'];
          }

          return {
            firmNames: Array.isArray(data.firmNames) ? data.firmNames : [],
            typesOfBooking: Array.isArray(data.typesOfBooking) ? data.typesOfBooking : [],
            bookedBy: Array.isArray(data.bookedBy) ? data.bookedBy : [],
            headTravelers: Array.isArray(data.headTravelers) ? data.headTravelers : [],
            bookingStatuses,
            statusOfTravel,
            typesOfBill,
            paymentStatuses,
          };
        }
      }
    } catch (err: any) {
      console.warn('Live fetchMasterData failed:', err);
      return memoryMaster;
    }
  }
  return memoryMaster;
};

/**
 * POST createBooking
 * Note: Apps Script POST requests must be sent without Content-Type: application/json
 * to prevent CORS preflight issues.
 */
export const createBooking = async (payload: Omit<CreateBookingPayload, 'action'>): Promise<ApiResponse> => {
  const url = getBaseUrl();
  const bodyPayload: CreateBookingPayload = {
    action: 'createBooking',
    ...payload,
  };

  if (url && url.startsWith('http')) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: JSON.stringify(bodyPayload),
      });

      let jsonRes: any = {};
      try {
        jsonRes = await res.json();
      } catch {
        jsonRes = { success: res.ok, message: 'Response received' };
      }
      const isSuccess = jsonRes.status === 'success' || jsonRes.success === true || (res.ok && jsonRes.status !== 'error');
      return {
        success: isSuccess,
        message: jsonRes.message || (isSuccess ? `Booking ${payload.bookingNo} created successfully` : 'Failed to create booking'),
        bookingNo: jsonRes.bookingNo || payload.bookingNo,
        data: jsonRes,
      };
    } catch (err: any) {
      console.warn('Live createBooking error, applying to mock fallback:', err);
    }
  }

  // Mock Fallback Update
  const newRow = new Array(54).fill('');
  const nowStr = format(new Date(), 'yyyy-MM-dd HH:mm');
  newRow[COLS.TIMESTAMP] = nowStr;
  newRow[COLS.BOOKING_NO] = payload.bookingNo;
  newRow[COLS.FIRM_NAME] = payload.firmName;
  newRow[COLS.HEAD_TRAVELER] = payload.headTraveler;
  newRow[COLS.OTHER_TRAVELERS] = payload.otherTravelers || '';
  newRow[COLS.FLIGHT_DATE] = payload.flightDate;
  newRow[COLS.FLIGHT_TIME] = payload.flightTime || '';
  newRow[COLS.NO_OF_TICKETS] = payload.noOfTickets;
  newRow[COLS.TYPE_OF_BOOKING] = payload.typeOfBooking;
  newRow[COLS.BOOKED_BY] = payload.bookedBy;
  newRow[COLS.AGENT_NAME] = payload.agentName || '';
  newRow[COLS.AGENT_RATE] = payload.agentRate || '';
  newRow[COLS.SELF_NAME] = payload.selfName || '';
  newRow[COLS.SELF_RATE] = payload.selfRate || '';

  memoryRows.unshift(newRow);
  return { success: true, message: `Booking ${payload.bookingNo} created successfully (Demo Mode)` };
};

/**
 * POST updateActual
 * Updates stage-specific columns and records stage completion timestamp
 */
export const updateActual = async (
  bookingNo: string,
  stage: 1 | 2 | 3 | 4 | 5,
  fields: Record<string, any>
): Promise<ApiResponse> => {
  const url = getBaseUrl();
  const bodyPayload = {
    action: 'updateActual',
    bookingNo,
    stage,
    ...fields,
  };

  if (url && url.startsWith('http')) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: JSON.stringify(bodyPayload),
      });

      let jsonRes: any = {};
      try {
        jsonRes = await res.json();
      } catch {
        jsonRes = { success: res.ok, message: `Stage ${stage} updated` };
      }
      const isSuccess = jsonRes.status === 'success' || jsonRes.success === true || (res.ok && jsonRes.status !== 'error');
      return {
        success: isSuccess,
        message: jsonRes.message || (isSuccess ? `Stage ${stage} processed successfully` : `Failed to process Stage ${stage}`),
        bookingNo: jsonRes.bookingNo || bookingNo,
        stage,
        data: jsonRes,
      };
    } catch (err: any) {
      console.warn(`Live updateActual stage ${stage} error, updating mock fallback:`, err);
    }
  }

  // Mock Fallback Update
  const rowIndex = memoryRows.findIndex((r) => r[COLS.BOOKING_NO] === bookingNo);
  const nowStr = format(new Date(), 'yyyy-MM-dd HH:mm');

  if (rowIndex !== -1) {
    const row = [...memoryRows[rowIndex]];
    if (stage === 1) {
      const p = fields as Stage1Payload;
      row[COLS.INDENT_TIMESTAMP] = nowStr;
      row[COLS.TRP_NO] = p.trpNo || '';
      row[COLS.PERSON_NAME] = p.personName || '';
      row[COLS.NO_OF_PERSONS] = p.noOfPersons || '';
      row[COLS.FROM] = p.from || '';
      row[COLS.TO] = p.to || '';
      row[COLS.TYPE_OF_TRAVEL] = p.typeOfTravel || '';
      row[COLS.DEPARTURE_DATE] = p.departureDate || '';
      row[COLS.REASON] = p.reason || '';
      if (p.uploadedFileUrl) row[COLS.UPLOADED_FILE_URL] = p.uploadedFileUrl;
    } else if (stage === 2) {
      const p = fields as Stage2Payload;
      row[COLS.BOOKING_TIMESTAMP] = nowStr;
      row[COLS.TRAVELS_NAME_S2] = p.travelsName || '';
      row[COLS.PER_TICKET_AMOUNT_S2] = p.perTicketAmount || '';
      row[COLS.TOTAL_AMOUNT_S2] = p.totalAmount || '';
      row[COLS.STATUS_S2] = p.status || 'Confirmed';
    } else if (stage === 3) {
      const p = fields as Stage3Payload;
      row[COLS.TRAVEL_TIMESTAMP] = nowStr;
      row[COLS.STATUS_OF_TRAVEL] = p.statusOfTravel || 'Travelled';
      row[COLS.TRAVELS_NAME_S3] = p.travelsName || '';
      row[COLS.PER_TICKET_AMOUNT_S3] = p.perTicketAmount || '';
      row[COLS.TOTAL_AMOUNT_S3] = p.totalAmount || '';
      row[COLS.BILL_NUMBER] = p.billNumber || '';
      row[COLS.TYPE_OF_BILL] = p.typeOfBill || '';
      if (p.copyOfBillUrl) row[COLS.COPY_OF_BILL_URL] = p.copyOfBillUrl;
      row[COLS.CHARGES] = p.charges || 0;
    } else if (stage === 4) {
      const p = fields as Stage4Payload;
      row[COLS.PAYMENT_TIMESTAMP] = nowStr;
      row[COLS.STATUS2] = p.status2 || 'Received';
      row[COLS.AMOUNT_PAID] = p.amountPaid || '';
    } else if (stage === 5) {
      const p = fields as Stage5Payload;
      row[COLS.TALLY_TIMESTAMP] = nowStr;
      row[COLS.STATUS3] = p.status3 || 'Completed';
      row[COLS.REMARK] = p.remark || '';
    }
    memoryRows[rowIndex] = row;
  }

  return { success: true, message: `Stage ${stage} recorded successfully (Demo Mode)` };
};

/**
 * POST uploadFile
 * Converts file to base64 client-side and transmits to Google Apps Script
 */
export const uploadFile = async (
  bookingNo: string,
  stage: number | string,
  file: File
): Promise<{ success: boolean; url: string; message?: string }> => {
  // Convert to base64
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Extract base64 portion after comma
      const base64Clean = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64Clean);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

  const url = getBaseUrl();
  const bodyPayload: UploadFilePayload = {
    action: 'uploadFile',
    bookingNo,
    stage,
    base64,
    mimeType: file.type || 'application/octet-stream',
    fileName: file.name,
  };

  if (url && url.startsWith('http')) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (data && (data.url || data.fileUrl)) {
        return { success: true, url: data.url || data.fileUrl, message: 'File uploaded to Drive successfully' };
      }
    } catch (err) {
      console.warn('Live uploadFile error, using mock file placeholder:', err);
    }
  }

  // Fallback demo file URL
  const mockFileUrl = `https://drive.google.com/file/d/mock-${bookingNo}-stage${stage}-${Date.now()}/view`;
  return {
    success: true,
    url: mockFileUrl,
    message: `File "${file.name}" uploaded successfully (Demo Drive Link)`,
  };
};

/**
 * POST saveUser / createUser to Google Sheet
 */
export const saveUser = async (payload: Omit<SaveUserPayload, 'action'>): Promise<ApiResponse> => {
  const url = getBaseUrl();
  const bodyPayload: SaveUserPayload = {
    action: 'saveUser',
    ...payload,
  };

  if (url && url.startsWith('http')) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyPayload),
      }, 30000);
      if (res.ok) {
        const text = await res.text();
        if (text.startsWith('{')) {
          const data = JSON.parse(text);
          return { success: data.status === 'success' || data.success === true, message: data.message || 'User saved successfully' };
        }
        return { success: true, message: 'User saved to Google Sheet successfully' };
      }
      return { success: false, message: `Server returned HTTP ${res.status}` };
    } catch (err: any) {
      console.error('Live saveUser error:', err);
      return { success: false, message: err?.message || 'Failed to save user to Google Sheet' };
    }
  }

  return { success: false, message: 'Backend URL is not configured' };
};

