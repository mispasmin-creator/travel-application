import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { BookingRecord, MasterData } from '../types';
import { rowToBookingRecord } from '../utils/columns';
import { fetchData, fetchMasterData, getBaseUrl, setBaseUrl as persistBaseUrl, testConnection } from '../services/api';
import { INITIAL_MOCK_MASTER } from '../services/mockData';
import toast from 'react-hot-toast';

interface DataContextType {
  bookings: BookingRecord[];
  masterData: MasterData;
  loading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  refreshMasterData: () => Promise<void>;
  apiUrl: string;
  updateApiUrl: (url: string) => Promise<boolean>;
  connectionStatus: 'connected' | 'demo' | 'error' | 'untested';
  isCheckingConnection: boolean;
  checkConnection: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [masterData, setMasterData] = useState<MasterData>(INITIAL_MOCK_MASTER);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [apiUrl, setApiUrlState] = useState<string>(getBaseUrl());
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'demo' | 'error' | 'untested'>('untested');
  const [isCheckingConnection, setIsCheckingConnection] = useState<boolean>(false);

  const loadMasterData = useCallback(async () => {
    try {
      const data = await fetchMasterData();
      if (data) {
        setMasterData(data);
      }
    } catch (err: any) {
      console.warn('Failed to load master data:', err);
      if (err?.message && String(err.message).includes('Google Apps Script returned')) {
        toast.error(err.message, { id: 'master-fetch-error', duration: 8000 });
      }
    }
  }, []);

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setIsRefreshing(true);
    setError(null);

    try {
      const rawRows = await fetchData();
      if (Array.isArray(rawRows)) {
        // In Google Sheet FMS templates:
        // Rows 1-5: Title & 5W1H guideline metadata ("What", "Who", "How", "When")
        // Row 6: Column Headers ("Timestamp", "Booking No", "Firm Name", ...)
        // Row 7 onwards: Actual Travel Booking Entries!

        // 1. Find the column header row index (Row 6 in sheet, containing 'Timestamp' & 'Booking No')
        const headerRowIndex = rawRows.findIndex((r) => {
          if (!Array.isArray(r) || r.length < 2) return false;
          const col0 = String(r[0] || '').trim().toLowerCase();
          const col1 = String(r[1] || '').trim().toLowerCase();
          return (
            (col0.includes('timestamp') || col0 === 'date') &&
            (col1.includes('booking') || col1.includes('booking no'))
          ) || (
            col0.includes('timestamp') && col1.includes('booking')
          );
        });

        // 2. Take only rows strictly AFTER the header row (i.e. Row 7 onwards)
        let candidateRows: any[][];
        if (headerRowIndex !== -1) {
          candidateRows = rawRows.slice(headerRowIndex + 1);
        } else {
          // Fallback if header not explicitly named 'Timestamp'/'Booking No':
          // Check if the first rows contain 5W1H keywords (What/Who/How/When)
          const has5W1H = rawRows.slice(0, 5).some((r) => {
            const c0 = String(r[0] || '').trim().toLowerCase();
            return c0 === 'what' || c0 === 'who' || c0 === 'how' || c0 === 'when';
          });
          candidateRows = has5W1H && rawRows.length >= 5 ? rawRows.slice(5) : rawRows;
        }

        // 3. Filter to ensure only rows with a real booking number are included
        const validRows = candidateRows.filter((r) => {
          if (!Array.isArray(r) || r.length === 0) return false;
          const bookingNo = String(r[1] || '').trim();
          if (!bookingNo) return false;

          const lower = bookingNo.toLowerCase();
          const metaKeywords = [
            'booking no', 'bookingno', 'booking details',
            'what', 'who', 'how', 'when', 'why', 'where',
            'firm name', 'head traveler', 'actual', 'plan'
          ];
          if (metaKeywords.includes(lower)) return false;

          const col0 = String(r[0] || '').trim().toLowerCase();
          if (col0 === 'what' || col0 === 'who' || col0 === 'how' || col0 === 'when' || col0.includes('timestamp')) {
            return false;
          }

          return true;
        });

        const records = validRows.map(rowToBookingRecord);
        setBookings(records);

        // Merge any statusOfTravel from existing booking rows into masterData
        const existingStatuses = Array.from(
          new Set(
            records
              .map((r) => String(r.statusOfTravel || '').trim())
              .filter(Boolean)
          )
        );
        if (existingStatuses.length > 0) {
          setMasterData((prev) => {
            const currentList = prev.statusOfTravel || ['Travelled', 'Cancelled'];
            const merged = Array.from(new Set([...currentList, ...existingStatuses]));
            return {
              ...prev,
              statusOfTravel: merged,
            };
          });
        }

        // Merge any typeOfBill from existing booking rows into masterData
        const existingBillTypes = Array.from(
          new Set(
            records
              .map((r) => String(r.typeOfBill || '').trim())
              .filter(Boolean)
          )
        );
        if (existingBillTypes.length > 0) {
          setMasterData((prev) => {
            const currentList = prev.typesOfBill || ['Tax Invoice', 'GST Bill', 'Cash Receipt', 'Credit Note', 'Cancellation Voucher'];
            const merged = Array.from(new Set([...currentList, ...existingBillTypes]));
            return {
              ...prev,
              typesOfBill: merged,
            };
          });
        }

        // Merge any paymentStatus (status2) from existing booking rows into masterData
        const existingPaymentStatuses = Array.from(
          new Set(
            records
              .map((r) => String(r.status2 || '').trim())
              .filter(Boolean)
          )
        );
        if (existingPaymentStatuses.length > 0) {
          setMasterData((prev) => {
            const currentList = prev.paymentStatuses || ['Paid in Full', 'Partially Paid', 'Pending Payment', 'Waived / Adjust'];
            const merged = Array.from(new Set([...currentList, ...existingPaymentStatuses]));
            return {
              ...prev,
              paymentStatuses: merged,
            };
          });
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch bookings');
      toast.error('Failed to load bookings from sheet');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const checkConnection = useCallback(async () => {
    const currentUrl = getBaseUrl();
    if (!currentUrl) {
      setConnectionStatus('demo');
      return;
    }
    setIsCheckingConnection(true);
    try {
      const result = await testConnection(currentUrl);
      setConnectionStatus(result.success ? 'connected' : 'error');
    } catch {
      setConnectionStatus('error');
    } finally {
      setIsCheckingConnection(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadMasterData();
    checkConnection();
  }, [loadData, loadMasterData, checkConnection]);

  const updateApiUrl = async (newUrl: string): Promise<boolean> => {
    persistBaseUrl(newUrl);
    setApiUrlState(newUrl);
    if (!newUrl) {
      setConnectionStatus('demo');
      toast.success('Switched to local demo mode');
      await Promise.all([loadData(), loadMasterData()]);
      return true;
    }

    setIsCheckingConnection(true);
    const res = await testConnection(newUrl);
    setIsCheckingConnection(false);
    if (res.success) {
      setConnectionStatus('connected');
      toast.success('Connected to Google Apps Script successfully!');
      await Promise.all([loadData(), loadMasterData()]);
      return true;
    } else {
      setConnectionStatus('error');
      toast.error(`Connection failed: ${res.message}`);
      return false;
    }
  };

  const refreshData = async () => {
    await Promise.all([loadData(true), loadMasterData()]);
    toast.success('Data refreshed from sheet', { id: 'refresh-toast', duration: 2000 });
  };

  return (
    <DataContext.Provider
      value={{
        bookings,
        masterData,
        loading,
        isRefreshing,
        error,
        refreshData,
        refreshMasterData: loadMasterData,
        apiUrl,
        updateApiUrl,
        connectionStatus,
        isCheckingConnection,
        checkConnection,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
