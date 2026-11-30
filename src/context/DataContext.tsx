import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { BookingRecord, CreateBookingPayload, MasterData } from '../types';
import { COLS, rowToBookingRecord } from '../utils/columns';
import {
  createBooking, fetchBookingDetail, fetchData, fetchMasterData, getBaseUrl,
  setBaseUrl as persistBaseUrl, testConnection, updateActual,
} from '../services/api';
import { INITIAL_MOCK_MASTER } from '../services/mockData';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

type Stage = 1 | 2 | 3 | 4 | 5;
type BookingInput = Omit<CreateBookingPayload, 'action'>;
type BookingRows = { rows: any[][]; expiresAt: number; legacy: boolean };
type ConnectionStatus = 'connected' | 'demo' | 'error' | 'untested';

const VIEW_BY_PATH: Record<string, string> = {
  '/': 'dashboard',
  '/bookings': 'bookings',
  '/stage-1-indent': 'indent',
  '/stage-2-booking': 'ticket',
  '/stage-3-travel': 'travel',
  '/stage-4-payment': 'payment',
  '/stage-5-tally': 'tally',
  '/reports': 'reports',
};
const CACHE_MS = 30_000;
const SNAPSHOT_KEY = 'travel_fms_booking_snapshot_v1';
const SNAPSHOT_MAX_AGE_MS = 120_000;
const SNAPSHOT_MAX_CHARACTERS = 256_000;
const EMPTY_BOOKINGS: BookingRecord[] = [];

const timestampColumns = [
  COLS.TIMESTAMP, COLS.INDENT_TIMESTAMP, COLS.BOOKING_TIMESTAMP,
  COLS.TRAVEL_TIMESTAMP, COLS.PAYMENT_TIMESTAMP, COLS.TALLY_TIMESTAMP,
];
const stageColumns: ReadonlyArray<Record<string, number>> = [
  {
    firmName: COLS.FIRM_NAME, headTraveler: COLS.HEAD_TRAVELER, otherTravelers: COLS.OTHER_TRAVELERS,
    flightDate: COLS.FLIGHT_DATE, flightTime: COLS.FLIGHT_TIME, noOfTickets: COLS.NO_OF_TICKETS,
    typeOfBooking: COLS.TYPE_OF_BOOKING, bookedBy: COLS.BOOKED_BY, agentName: COLS.AGENT_NAME,
    agentRate: COLS.AGENT_RATE, selfName: COLS.SELF_NAME, selfRate: COLS.SELF_RATE,
  },
  {
    trpNo: COLS.TRP_NO, personName: COLS.PERSON_NAME, noOfPersons: COLS.NO_OF_PERSONS, from: COLS.FROM,
    to: COLS.TO, typeOfTravel: COLS.TYPE_OF_TRAVEL, departureDate: COLS.DEPARTURE_DATE,
    reason: COLS.REASON, uploadedFileUrl: COLS.UPLOADED_FILE_URL,
  },
  { travelsName: COLS.TRAVELS_NAME_S2, perTicketAmount: COLS.PER_TICKET_AMOUNT_S2, totalAmount: COLS.TOTAL_AMOUNT_S2, status: COLS.STATUS_S2 },
  {
    statusOfTravel: COLS.STATUS_OF_TRAVEL, travelsName: COLS.TRAVELS_NAME_S3,
    perTicketAmount: COLS.PER_TICKET_AMOUNT_S3, totalAmount: COLS.TOTAL_AMOUNT_S3,
    billNumber: COLS.BILL_NUMBER, typeOfBill: COLS.TYPE_OF_BILL, copyOfBillUrl: COLS.COPY_OF_BILL_URL,
    charges: COLS.CHARGES,
  },
  { status2: COLS.STATUS2, amountPaid: COLS.AMOUNT_PAID },
  { status3: COLS.STATUS3, remark: COLS.REMARK },
];

function bookingRows(rawRows: any[][]): any[][] {
  const firstColumn = (row: any[]) => String(row?.[0] || '').trim().toLowerCase();
  const bookingColumn = (row: any[]) => String(row?.[1] || '').trim().toLowerCase();
  const header = rawRows.findIndex(row => /timestamp|^date$/.test(firstColumn(row)) && bookingColumn(row).includes('booking'));
  const guideLabels = ['what', 'who', 'how', 'when'];
  const start = header >= 0 ? header + 1 : rawRows.slice(0, 5).some(row => guideLabels.includes(firstColumn(row))) ? 5 : 0;
  const labels = new Set(['booking no', 'bookingno', 'booking details', ...guideLabels, 'why', 'where', 'firm name', 'head traveler', 'actual', 'plan']);
  return rawRows.slice(start).filter(row => {
    const id = bookingColumn(row);
    return id && !labels.has(id) && !guideLabels.includes(firstColumn(row)) && !firstColumn(row).includes('timestamp');
  });
}

type Cache = {
  views: Map<string, BookingRows>;
  lists: Map<string, Promise<BookingRows>>;
  details: Map<string, { request: Promise<BookingRecord>; expiresAt: number }>;
  revision: () => number;
  recordWrite: () => void;
};
function clearSavedSnapshot() {
  try { sessionStorage.removeItem(SNAPSHOT_KEY); } catch { /* Storage can be disabled. */ }
}

function storeSnapshot(scope: string, view: string, data: BookingRows) {
  if (data.rows.length > 500) {
    clearSavedSnapshot();
    return;
  }
  try {
    const serialized = JSON.stringify({ scope, view, data, savedAt: Date.now() });
    if (serialized.length <= SNAPSHOT_MAX_CHARACTERS) sessionStorage.setItem(SNAPSHOT_KEY, serialized);
    else clearSavedSnapshot();
  } catch {
    // In-memory caching still works.
  }
}

const createCache = (scope: string): Cache => {
  let revision = 0;
  const cache: Cache = {
    views: new Map(), lists: new Map(), details: new Map(),
    revision: () => revision,
    recordWrite: () => { revision++; },
  };
  if (scope) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SNAPSHOT_KEY) || 'null');
      if (saved?.scope === scope && Date.now() - saved.savedAt < SNAPSHOT_MAX_AGE_MS
        && typeof saved.view === 'string' && Array.isArray(saved.data?.rows)) {
        // Start a fresh read on reload while rendering the last available rows.
        cache.views.set(saved.data.legacy ? 'legacy' : saved.view, { ...saved.data, expiresAt: 0 });
      }
    } catch {
      // Missing or blocked storage leaves the cache empty.
    }
  }
  return cache;
};

interface DataContextType {
  bookings: BookingRecord[];
  masterData: MasterData;
  loading: boolean;
  loadMasterData: () => void;
  refreshMasterData: () => Promise<void>;
  getBooking: (booking: BookingRecord) => Promise<BookingRecord>;
  getReportRows: (selection: BookingRecord[]) => Promise<BookingRecord[]>;
  saveBooking: (fields: BookingInput) => ReturnType<typeof createBooking>;
  saveStage: (bookingNo: string, stage: Stage, fields: Record<string, any>) => ReturnType<typeof updateActual>;
  apiUrl: string;
  updateApiUrl: (url: string) => Promise<boolean>;
  connectionStatus: ConnectionStatus;
  isCheckingConnection: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const route = pathname.replace(/\/$/, '') || '/';
  const view = VIEW_BY_PATH[route] || (route === '/user-management' ? 'sidebar' : undefined);
  const [apiUrl, setApiUrl] = useState(getBaseUrl);
  const scope = user ? JSON.stringify([user.username, apiUrl]) : '';
  const [cacheState, setCacheState] = useState(() => ({ scope, cache: createCache(scope) }));
  if (cacheState.scope !== scope) setCacheState({ scope, cache: createCache(scope) });
  const { cache } = cacheState;
  const [snapshot, setSnapshot] = useState<{ scope: string; view: string; rows: any[][] }>();
  const [connection, setConnection] = useState<{ url: string; status: ConnectionStatus }>();
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [master, setMaster] = useState<{ scope: string; data: MasterData }>();
  const masterRequest = useRef<{ scope: string; promise: Promise<MasterData> } | undefined>(undefined);

  useEffect(() => {
    if (!scope) {
      clearSavedSnapshot();
      return;
    }
    if (!view) return;
    const cached = cache.views.get('legacy') || cache.views.get(view);
    if (cached) {
      setSnapshot({ scope, view, rows: cached.rows });
      if (cached.expiresAt > Date.now()) {
        storeSnapshot(scope, view, cached);
        return;
      }
    }

    let active = true;
    const load = (): Promise<BookingRows> => {
      const key = cache.views.has('legacy') ? 'legacy' : view;
      const pending = cache.lists.get(key);
      if (pending) return pending;
      const revision = cache.revision();
      const request = fetchData(apiUrl, view).then(result => {
        const value = { ...result, rows: bookingRows(result.rows), expiresAt: Date.now() + CACHE_MS };
        if (cache.revision() === revision) cache.views.set(result.legacy ? 'legacy' : view, value);
        return value;
      }).finally(() => cache.lists.delete(key));
      cache.lists.set(key, request);
      return request;
    };

    const sync = async () => {
      try {
        let revision = cache.revision();
        let value = await load();
        while (active && revision !== cache.revision()) {
          const saved = cache.views.get('legacy') || cache.views.get(view);
          if (saved) {
            value = saved;
            break;
          }
          revision = cache.revision();
          value = await load();
        }
        if (active) {
          setSnapshot({ scope, view, rows: value.rows });
          setConnection({ url: apiUrl, status: 'connected' });
          storeSnapshot(scope, view, value);
        }
      } catch {
        if (active) {
          setSnapshot({ scope, view, rows: cached?.rows || [] });
          setConnection({ url: apiUrl, status: 'error' });
          toast.error('Failed to load bookings from sheet', { id: 'booking-load' });
        }
      }
    };
    void sync();
    return () => { active = false; };
  }, [apiUrl, cache, scope, view]);

  const loadMasterData = useCallback(() => {
    if (!scope || masterRequest.current?.scope === scope) return;
    const promise = fetchMasterData();
    masterRequest.current = { scope, promise };
    void promise.then(data => {
      if (masterRequest.current?.promise === promise) setMaster({ scope, data });
    });
  }, [scope]);

  const refreshMasterData = async () => {
    const promise = fetchMasterData(true);
    const previous = masterRequest.current;
    masterRequest.current = { scope, promise };
    try {
      const data = await promise;
      if (masterRequest.current?.promise === promise) setMaster({ scope, data });
    } catch (error) {
      if (masterRequest.current?.promise === promise) masterRequest.current = previous;
      throw error;
    }
  };

  const updateApiUrl = async (newUrl: string) => {
    const cleaned = newUrl.trim();
    setIsCheckingConnection(true);
    const result = await testConnection(cleaned);
    setIsCheckingConnection(false);
    if (!result.success) {
      toast.error(`Connection failed: ${result.message}`);
      return false;
    }
    persistBaseUrl(cleaned);
    setApiUrl(getBaseUrl());
    toast.success('Connected to Google Apps Script successfully!');
    return true;
  };

  const applySave = (bookingNo: string, stage: number, fields: Record<string, any>, timestamp?: string) => {
    const patch: Record<number, any> = {
      [COLS.BOOKING_NO]: bookingNo,
      [timestampColumns[stage]]: timestamp || new Date().toISOString(),
    };
    Object.entries(stageColumns[stage]).forEach(([name, column]) => {
      const value = fields[name];
      if (value === undefined || ((column === COLS.UPLOADED_FILE_URL || column === COLS.COPY_OF_BILL_URL) && !value)) return;
      patch[column] = value;
    });
    cache.recordWrite();
    clearSavedSnapshot();
    cache.details.delete(bookingNo);
    for (const [key, value] of cache.views) {
      const index = value.rows.findIndex(row => String(row[COLS.BOOKING_NO]).trim() === bookingNo);
      const rows = value.rows.slice();
      if (index >= 0) rows[index] = Object.assign(rows[index].slice(), patch);
      else if (stage === 0) rows.push(Object.assign([], patch));
      cache.views.set(key, { ...value, rows });
    }
    // Read the route that is still on screen if the user moved while the save was in flight.
    setSnapshot(current => {
      if (current?.scope !== scope) return current;
      const updated = cache.views.get('legacy') || cache.views.get(current.view);
      return updated ? { ...current, rows: updated.rows } : current;
    });
  };

  const saveBooking = async (fields: BookingInput) => {
    const result = await createBooking(fields);
    if (result.success) applySave(result.bookingNo || fields.bookingNo, 0, fields, result.data?.timestamp);
    return result;
  };

  const saveStage = async (bookingNo: string, stage: Stage, fields: Record<string, any>) => {
    const result = await updateActual(bookingNo, stage, fields);
    if (result.success) applySave(bookingNo, stage, fields, result.data?.timestamp);
    return result;
  };

  const getBooking = useCallback((booking: BookingRecord) => {
    const legacy = cache.views.get('legacy');
    if (legacy) {
      const row = legacy.rows.find(row => String(row[COLS.BOOKING_NO]).trim() === booking.bookingNo);
      return Promise.resolve(row ? rowToBookingRecord(row) : booking);
    }
    const cached = cache.details.get(booking.bookingNo);
    if (cached && cached.expiresAt > Date.now()) return cached.request;
    const request = fetchBookingDetail(apiUrl, booking.bookingNo).then(rowToBookingRecord).catch(error => {
      if (cache.details.get(booking.bookingNo)?.request === request) cache.details.delete(booking.bookingNo);
      throw error;
    });
    cache.details.set(booking.bookingNo, { request, expiresAt: Date.now() + CACHE_MS });
    return request;
  }, [apiUrl, cache]);

  const getReportRows = async (selection: BookingRecord[]) => {
    const legacy = cache.views.get('legacy');
    if (legacy) return selection;
    const { rows } = await fetchData(apiUrl, 'reportExport');
    const byId = new Map(bookingRows(rows).map(row => [String(row[COLS.BOOKING_NO]).trim(), row]));
    return selection.flatMap(({ bookingNo }) => {
      const row = byId.get(bookingNo);
      return row ? [rowToBookingRecord(row)] : [];
    });
  };

  const visibleRows = scope && snapshot?.scope === scope && snapshot.view === view ? snapshot.rows : undefined;
  const bookings = useMemo(() => visibleRows?.map(rowToBookingRecord) || EMPTY_BOOKINGS, [visibleRows]);
  const masterData = master?.scope === scope ? master.data : INITIAL_MOCK_MASTER;

  return (
    <DataContext.Provider value={{
      bookings, masterData, loading: Boolean(scope && !visibleRows), loadMasterData, refreshMasterData, getBooking, getReportRows,
      saveBooking, saveStage, apiUrl, updateApiUrl, isCheckingConnection,
      connectionStatus: connection?.url === apiUrl ? connection.status : 'untested',
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};

export function useMasterData(enabled = true) {
  const { masterData, loadMasterData } = useData();
  useEffect(() => {
    if (enabled) loadMasterData();
  }, [enabled, loadMasterData]);
  return masterData;
}
