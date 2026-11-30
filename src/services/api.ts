import {
  User,
  MasterData,
  CreateBookingPayload,
  UploadFilePayload,
  ApiResponse,
  SaveUserPayload,
} from '../types';
import { INITIAL_MOCK_MASTER } from './mockData';

const STORAGE_KEY_URL = 'fms_apps_script_url';
export const ACTIVE_DEPLOYMENT_URL = 'https://script.google.com/macros/s/AKfycbzNSL4_55F9puVC1RcmG7xiWYOI90gAHB8mPPVh9p1P0O4xfHCERGpLeEK29hin-ULEMA/exec';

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
    const testUrl = `${url}${url.includes('?') ? '&' : '?'}action=getUsers&profiles=1`;
    const res = await fetchWithTimeout(testUrl, { method: 'GET' }, 12000);

    if (!res.ok) {
      return { success: false, message: `Server responded with HTTP ${res.status}: ${res.statusText}` };
    }

    const data = await res.json();
    if (Array.isArray(data)) {
      return { success: true, message: `Connected successfully! Found ${data.length} users.`, userCount: data.length };
    }
    return { success: false, message: data?.message || 'Endpoint reached, but unexpected data format returned.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to connect. Check URL and Web App permissions (Anyone).' };
  }
};

const readEndpoint = (url: string, action: string, params: Record<string, string> = {}) =>
  `${url}${url.includes('?') ? '&' : '?'}${new URLSearchParams({ action, ...params })}`;

const userReads = new Map<string, Promise<User[]>>();

export const fetchUsers = (username?: string): Promise<User[]> => {
  const params: Record<string, string> = username ? { username } : { profiles: '1' };
  const url = readEndpoint(getBaseUrl(), 'getUsers', params);
  const pending = userReads.get(url);
  if (pending) return pending;
  const request = fetchWithTimeout(url, {}, 15000).then(async res => {
    if (!res.ok) throw new Error(`Could not load users (HTTP ${res.status})`);
    const users: User[] = await res.json();
    if (!Array.isArray(users)) throw new Error('Could not load users from Google Sheet');
    return username ? users : users.map(({ username, role, firmName, permissions, hasPassword, password }) => ({
      username, role, firmName, permissions,
      hasPassword: hasPassword ?? (typeof password === 'string' ? Boolean(password.trim()) : undefined),
    }));
  }).finally(() => userReads.delete(url));
  userReads.set(url, request);
  return request;
};

export const fetchData = async (url: string, view: string): Promise<{ rows: any[][]; legacy: boolean }> => {
  // Older deployments ignore the view parameter and return raw rows in the same request.
  const res = await fetchWithTimeout(readEndpoint(url, 'getData', { view }), { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load bookings (HTTP ${res.status})`);
  const data = await res.json();
  if (Array.isArray(data)) return { rows: data, legacy: true };
  if (!Array.isArray(data?.columns) || !Array.isArray(data?.rows)) {
    throw new Error(data?.message || 'Unexpected booking list response');
  }
  const columns: number[] = data.columns;
  return {
    legacy: false,
    rows: data.rows.map((values: any[]) => {
      const row: any[] = [];
      columns.forEach((column, index) => { row[column] = values[index]; });
      return row;
    }),
  };
};

export const fetchBookingDetail = async (url: string, bookingNo: string): Promise<any[]> => {
  const res = await fetchWithTimeout(readEndpoint(url, 'getBooking', { bookingNo }), { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load booking details (HTTP ${res.status})`);
  const data = await res.json();
  if (!Array.isArray(data?.row)) throw new Error(data?.message || 'Could not load booking details');
  return data.row;
};

/**
 * GET Master Data (Firm Names, Types of Booking, Booked By, Head Travelers)
 */
export const fetchMasterData = async (requireLive = false): Promise<MasterData> => {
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

        if (data && typeof data === 'object' && !Array.isArray(data) && data.status !== 'error' && data.success !== false) {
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
      if (requireLive) throw new Error(res.ok ? 'Unexpected master data response' : `Server returned HTTP ${res.status}`);
    } catch (err: any) {
      if (requireLive) throw err;
      console.warn('Live fetchMasterData failed:', err);
      return INITIAL_MOCK_MASTER;
    }
  }
  if (requireLive) throw new Error('Backend URL is not configured');
  return INITIAL_MOCK_MASTER;
};

/**
 * POST booking changes to Apps Script
 * Note: Apps Script POST requests must be sent without Content-Type: application/json
 * to prevent CORS preflight issues.
 */
const saveBookingChange = async (
  payload: CreateBookingPayload | { action: 'updateActual'; bookingNo: string; stage: number },
  label: string,
): Promise<ApiResponse> => {
  const url = getBaseUrl();
  if (!url || !url.startsWith('http')) {
    return { success: false, message: 'Backend URL is not configured' };
  }

  const unconfirmed = `${label} save could not be confirmed`;
  const beforeRetry = 'Refresh the booking list before retrying.';
  try {
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { success: false, message: `${unconfirmed} (HTTP ${res.status}). ${beforeRetry}` };
    }

    const data = await res.json();
    const success = data?.status === 'success' || (data?.status !== 'error' && data?.success === true);
    return {
      success,
      message: data?.message || (success ? `${label} saved successfully` : `${unconfirmed}. ${beforeRetry}`),
      bookingNo: data?.bookingNo || payload.bookingNo,
      data,
    };
  } catch (err) {
    console.warn(unconfirmed, err);
    return { success: false, message: `${unconfirmed}. ${beforeRetry}` };
  }
};

export const createBooking = (payload: Omit<CreateBookingPayload, 'action'>): Promise<ApiResponse> =>
  saveBookingChange({ ...payload, action: 'createBooking' }, `Booking ${payload.bookingNo}`);

/**
 * POST updateActual
 * Updates stage-specific columns and records stage completion timestamp
 */
export const updateActual = async (
  bookingNo: string,
  stage: 1 | 2 | 3 | 4 | 5,
  fields: Record<string, any>
): Promise<ApiResponse> => {
  // The older web app numbers the two sets of carrier and fare fields separately.
  const legacyFields = stage === 2 ? {
    travelsName1: fields.travelsName,
    perTicketAmount1: fields.perTicketAmount,
    totalAmount1: fields.totalAmount,
    status1: fields.status,
  } : stage === 3 ? {
    travelsName2: fields.travelsName,
    perTicketAmount2: fields.perTicketAmount,
    totalAmount2: fields.totalAmount,
  } : {};
  const result = await saveBookingChange({ ...fields, ...legacyFields, action: 'updateActual', bookingNo, stage }, `Stage ${stage}`);
  return { ...result, stage };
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
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (res.ok && data?.status !== 'error' && data?.success !== false && (data?.url || data?.fileUrl)) {
        return { success: true, url: data.url || data.fileUrl, message: 'File uploaded to Drive successfully' };
      }
      return { success: false, url: '', message: data?.message || 'Could not upload the file to Drive' };
    } catch (err) {
      console.warn('Drive upload failed:', err);
    }
  }
  return { success: false, url: '', message: 'Could not upload the file to Drive' };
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
        const data = await res.json();
        const success = data?.status === 'success' || (data?.status !== 'error' && data?.success === true);
        return { success, message: data?.message || (success ? 'User saved successfully' : 'User save could not be confirmed') };
      }
      return { success: false, message: `Server returned HTTP ${res.status}` };
    } catch (err: any) {
      console.error('Live saveUser error:', err);
      return { success: false, message: err?.message || 'Failed to save user to Google Sheet' };
    }
  }

  return { success: false, message: 'Backend URL is not configured' };
};

