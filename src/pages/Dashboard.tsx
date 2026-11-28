import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Ticket,
  PlaneTakeoff,
  CreditCard,
  BookCheck,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Eye,
  Clock,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import {
  isPendingStage1,
  isPendingStage2,
  isPendingStage3,
  isPendingStage4,
  isPendingStage5,
  isCompletedAll,
  formatDateDisplay,
} from '../utils/columns';
import { StatusBadge } from '../components/common/StatusBadge';
import { NewBookingModal } from '../components/booking/NewBookingModal';
import { BookingDetailsDrawer } from '../components/booking/BookingDetailsDrawer';
import { BookingRecord } from '../types';

/* ───────────────────────── Stage configuration ───────────────────────── */

type Theme = {
  card: string;
  icon: string;
  tag: string;
  cta: string;
  ring: string; // hex, used for the SVG progress ring
};

const THEMES: Record<string, Theme> = {
  indigo: {
    card: 'bg-indigo-100',
    icon: 'bg-indigo-600',
    tag: 'text-indigo-700',
    cta: 'bg-indigo-600 group-hover:bg-indigo-700',
    ring: '#4F46E5',
  },
  violet: {
    card: 'bg-violet-100',
    icon: 'bg-violet-600',
    tag: 'text-violet-700',
    cta: 'bg-violet-600 group-hover:bg-violet-700',
    ring: '#7C3AED',
  },
  sky: {
    card: 'bg-sky-100',
    icon: 'bg-sky-700',
    tag: 'text-sky-800',
    cta: 'bg-sky-700 group-hover:bg-sky-800',
    ring: '#0369A1',
  },
  teal: {
    card: 'bg-teal-100',
    icon: 'bg-teal-700',
    tag: 'text-teal-800',
    cta: 'bg-teal-700 group-hover:bg-teal-800',
    ring: '#0F766E',
  },
  orange: {
    card: 'bg-orange-100',
    icon: 'bg-orange-700',
    tag: 'text-orange-800',
    cta: 'bg-orange-700 group-hover:bg-orange-800',
    ring: '#C2410C',
  },
};

const stageConfigs: {
  stageNum: number;
  title: string;
  description: string;
  icon: LucideIcon;
  link: string;
  permission:
    | 'indentForm'
    | 'bookingOfTicket'
    | 'travelCancelled'
    | 'getPayment'
    | 'tallyEntry';
  theme: Theme;
  isPending: (b: BookingRecord) => boolean;
}[] = [
  {
    stageNum: 1,
    title: 'Indent Form',
    description: 'Requisition & route approvals',
    icon: FileText,
    link: '/stage-1-indent',
    permission: 'indentForm',
    theme: THEMES.indigo,
    isPending: isPendingStage1,
  },
  {
    stageNum: 2,
    title: 'Ticket Booking',
    description: 'Carrier & fare confirmation',
    icon: Ticket,
    link: '/stage-2-booking',
    permission: 'bookingOfTicket',
    theme: THEMES.violet,
    isPending: isPendingStage2,
  },
  {
    stageNum: 3,
    title: 'Travel / Cancel',
    description: 'Travel completion & invoicing',
    icon: PlaneTakeoff,
    link: '/stage-3-travel',
    permission: 'travelCancelled',
    theme: THEMES.sky,
    isPending: isPendingStage3,
  },
  {
    stageNum: 4,
    title: 'Get Payment',
    description: 'Payment verification & receipts',
    icon: CreditCard,
    link: '/stage-4-payment',
    permission: 'getPayment',
    theme: THEMES.teal,
    isPending: isPendingStage4,
  },
  {
    stageNum: 5,
    title: 'Tally Entry',
    description: 'Ledger posting & audit closeout',
    icon: BookCheck,
    link: '/stage-5-tally',
    permission: 'tallyEntry',
    theme: THEMES.orange,
    isPending: isPendingStage5,
  },
];

/* ───────────────────────── Helpers ───────────────────────── */

/** Parses ISO strings, Date-parsable strings, and DD/MM/YYYY or DD-MM-YYYY. */
const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const direct = new Date(value);
  if (!isNaN(direct.getTime()) && /\d{4}-\d{2}-\d{2}/.test(value)) return direct;
  const m = String(value).match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(direct.getTime()) ? null : direct;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const DAY_MS = 24 * 60 * 60 * 1000;

const RING_R = 22;
const RING_C = 2 * Math.PI * RING_R;

/* ───────────────────────── Component ───────────────────────── */

export const Dashboard: React.FC = () => {
  const { bookings, loading } = useData();
  const { hasPermission, user } = useAuth();
  const navigate = useNavigate();

  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const totalBookings = bookings.length;
  const countCompleted = bookings.filter(isCompletedAll).length;
  const countCancelled = bookings.filter((b) => b.isCancelled).length;

  // Per-stage numbers: pending count, travelling today, overdue (flight date already passed)
  const stageData = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    return stageConfigs.map((cfg) => {
      const pending = bookings.filter(cfg.isPending);
      let dueToday = 0;
      let overdue = 0;
      pending.forEach((b) => {
        const d = parseDate(b.flightDate);
        if (!d) return;
        const t = startOfDay(d).getTime();
        if (t === today) dueToday += 1;
        else if (t < today) overdue += 1;
      });
      return { cfg, count: pending.length, dueToday, overdue };
    });
  }, [bookings]);

  const activePipelineTotal = stageData.reduce((sum, s) => sum + s.count, 0);

  // Bookings with a travel date in the next 7 days
  const upcomingBars = useMemo(() => {
    const today = startOfDay(new Date());
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today.getTime() + i * DAY_MS);
      return {
        key: d.getTime(),
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
        count: 0,
      };
    });
    bookings.forEach((b) => {
      if (b.isCancelled) return;
      const d = parseDate(b.flightDate);
      if (!d) return;
      const hit = days.find((x) => x.key === startOfDay(d).getTime());
      if (hit) hit.count += 1;
    });
    const max = Math.max(1, ...days.map((d) => d.count));
    const total = days.reduce((s, d) => s + d.count, 0);
    return { days, max, total };
  }, [bookings]);

  // Pending bookings whose travel date has already passed (oldest first)
  const needsAttention = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    const items: { booking: BookingRecord; stageNum: number; daysLate: number }[] = [];
    stageConfigs.forEach((cfg) => {
      bookings.filter(cfg.isPending).forEach((b) => {
        const d = parseDate(b.flightDate);
        if (!d) return;
        const t = startOfDay(d).getTime();
        if (t < today) {
          items.push({ booking: b, stageNum: cfg.stageNum, daysLate: Math.round((today - t) / DAY_MS) });
        }
      });
    });
    return items.sort((a, b) => b.daysLate - a.daysLate).slice(0, 3);
  }, [bookings]);

  const handleRowClick = (b: BookingRecord) => {
    setSelectedBooking(b);
    setDrawerOpen(true);
  };

  const heroStats = [
    { label: 'Total bookings', value: totalBookings },
    { label: 'In pipeline', value: activePipelineTotal },
    { label: 'Completed', value: countCompleted },
    { label: 'Cancelled', value: countCancelled },
  ];

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="flex-1 overflow-y-auto space-y-5 pr-1 pb-6">
      {/* ── Hero ── */}
      <div className="relative overflow-hidden rounded-3xl bg-indigo-950 px-6 py-7 sm:px-9 sm:py-8">
        <svg
          className="pointer-events-none absolute -right-10 -top-8 opacity-50 hidden sm:block"
          width="520"
          height="260"
          viewBox="0 0 520 260"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="400" cy="90" r="150" stroke="#4338CA" strokeWidth="1.5" />
          <circle cx="400" cy="90" r="100" stroke="#4338CA" strokeWidth="1.5" />
          <circle cx="400" cy="90" r="50" stroke="#4338CA" strokeWidth="1.5" />
          <path
            d="M40 220 C 180 60, 320 40, 470 120"
            stroke="#818CF8"
            strokeWidth="2"
            strokeDasharray="6 8"
            strokeLinecap="round"
          />
          <circle cx="40" cy="220" r="6" fill="#818CF8" />
        </svg>

        <div className="relative flex flex-wrap items-center justify-between gap-7">
          <div className="flex min-w-0 flex-1 basis-[22rem] flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-indigo-900 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Travel desk · {todayLabel}
            </span>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
              Welcome back, {user?.username || 'Executive'}!
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-indigo-200">
              Your booking pipeline, approvals and ledger tracking, all in one place.
              {activePipelineTotal > 0 && (
                <>
                  {' '}
                  <span className="font-semibold text-white">
                    {activePipelineTotal} booking{activePipelineTotal === 1 ? '' : 's'}
                  </span>{' '}
                  waiting for action.
                </>
              )}
            </p>
            <div className="mt-1 flex flex-wrap gap-3">
              {hasPermission('bookingDetails') && (
                <button
                  type="button"
                  onClick={() => setNewBookingOpen(true)}
                  className="flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-white px-5 text-sm font-bold text-indigo-950 transition-colors hover:bg-indigo-50"
                >
                  <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} />
                  New Booking
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/bookings')}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-[1.5px] border-indigo-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-900"
              >
                View all bookings
              </button>
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-3">
            {heroStats.map((h) => (
              <div key={h.label} className="flex min-w-[8.5rem] flex-col gap-1.5 rounded-2xl bg-indigo-900 px-[18px] py-4">
                <span className="font-mono text-[28px] font-extrabold leading-none text-white">{h.value}</span>
                <span className="text-xs font-semibold text-indigo-200">{h.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 5-Stage Pipeline ── */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">5-Stage Workflow Pipeline</h2>
          <span className="text-[13px] font-medium text-slate-500">Click any stage to open its queue</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {stageData.map(({ cfg, count, dueToday, overdue }) => {
            const hasPerm = hasPermission(cfg.permission);
            const share = activePipelineTotal ? count / activePipelineTotal : 0;
            const pct = Math.round(share * 100);
            const Icon = cfg.icon;
            return (
              <button
                key={cfg.stageNum}
                type="button"
                disabled={!hasPerm}
                onClick={() => navigate(cfg.link)}
                className={`group flex flex-col rounded-[22px] p-5 text-left transition-all ${cfg.theme.card} ${
                  hasPerm
                    ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg'
                    : 'cursor-not-allowed opacity-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <span className={`flex h-[52px] w-[52px] items-center justify-center rounded-2xl ${cfg.theme.icon}`}>
                    <Icon className="h-6 w-6 text-white" strokeWidth={2} />
                  </span>
                  <span
                    className={`rounded-full bg-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${cfg.theme.tag}`}
                  >
                    Stage {cfg.stageNum}
                  </span>
                </div>

                <div className="mt-[18px] flex flex-col gap-0.5">
                  <span className="text-base font-extrabold tracking-tight text-slate-900">{cfg.title}</span>
                  <span className="text-[12.5px] font-medium leading-snug text-slate-600">{cfg.description}</span>
                </div>

                <div className="mt-[18px] flex items-center justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[44px] font-extrabold leading-none tracking-tighter text-slate-900">
                      {count}
                    </span>
                    <span className="text-[13px] font-semibold text-slate-600">pending</span>
                  </div>
                  <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`${pct} percent of pipeline`}>
                    <circle cx="28" cy="28" r={RING_R} fill="none" stroke="#fff" strokeWidth="7" />
                    <circle
                      cx="28"
                      cy="28"
                      r={RING_R}
                      fill="none"
                      stroke={cfg.theme.ring}
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={`${(share * RING_C).toFixed(1)} ${RING_C.toFixed(1)}`}
                      transform="rotate(-90 28 28)"
                    />
                    <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F172A">
                      {pct}%
                    </text>
                  </svg>
                </div>

                <div className="mt-4 flex gap-2">
                  <span className="flex flex-1 flex-col rounded-[10px] bg-white px-2.5 py-2">
                    <span className="text-[11px] font-semibold text-slate-600">Travel today</span>
                    <span className="text-[15px] font-extrabold text-slate-900">{dueToday}</span>
                  </span>
                  <span className="flex flex-1 flex-col rounded-[10px] bg-white px-2.5 py-2">
                    <span className="text-[11px] font-semibold text-slate-600">Overdue</span>
                    <span className={`text-[15px] font-extrabold ${overdue > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                      {overdue}
                    </span>
                  </span>
                </div>

                <div
                  className={`mt-4 flex min-h-11 items-center justify-between rounded-[14px] px-4 text-[13px] font-bold text-white transition-colors ${
                    hasPerm ? cfg.theme.cta : 'bg-slate-500'
                  }`}
                >
                  <span>{hasPerm ? 'Open queue' : 'Restricted'}</span>
                  {hasPerm && <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Upcoming travel + Needs attention ── */}
      <div className="flex flex-wrap gap-4">
        <div className="flex min-w-0 flex-[2_1_32rem] flex-col gap-[18px] rounded-[20px] border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">Upcoming travel · next 7 days</h2>
              <p className="text-[13px] font-medium text-slate-500">Active bookings by travel date</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
              <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.4} />
              {upcomingBars.total} trips
            </span>
          </div>

          <div className="flex h-[170px] items-end gap-3.5">
            {upcomingBars.days.map((d, i) => (
              <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="font-mono text-xs font-bold text-slate-700">{d.count}</span>
                <div
                  className={`w-full max-w-11 rounded-t-[10px] rounded-b-[4px] ${
                    i === 0 ? 'bg-indigo-600' : 'bg-indigo-200'
                  }`}
                  style={{ height: `${Math.max(4, Math.round((d.count / upcomingBars.max) * 110))}px` }}
                />
                <span className="text-xs font-semibold text-slate-500">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-3.5 rounded-[20px] border border-slate-200 bg-white p-6">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">Needs attention</h2>
            <p className="text-[13px] font-medium text-slate-500">Pending, but travel date has passed</p>
          </div>
          {needsAttention.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 px-4 py-6 text-center text-sm font-semibold text-emerald-800">
              Nothing overdue. You're all caught up!
            </div>
          ) : (
            needsAttention.map(({ booking, stageNum, daysLate }) => (
              <button
                key={booking.bookingNo}
                type="button"
                onClick={() => handleRowClick(booking)}
                className="flex cursor-pointer items-center gap-3 rounded-2xl bg-rose-50 p-3 text-left transition-colors hover:bg-rose-100"
              >
                <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-rose-600">
                  <Clock className="h-[18px] w-[18px] text-white" strokeWidth={2.2} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] font-bold text-slate-900">
                    {booking.bookingNo} · {booking.headTraveler}
                  </span>
                  <span className="text-xs font-semibold text-rose-800">
                    Stage {stageNum} · {daysLate} day{daysLate === 1 ? '' : 's'} overdue
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Recent Bookings ── */}
      <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">Recent Bookings Activity</h2>
            <p className="text-[13px] font-medium text-slate-500">Latest records registered across all firms</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-[13px] font-bold text-indigo-800 transition-colors hover:bg-indigo-100"
          >
            View all ({bookings.length})
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="whitespace-nowrap bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                <th className="px-6 py-3 font-bold">Booking no</th>
                <th className="px-4 py-3 font-bold">Head traveler</th>
                <th className="px-4 py-3 font-bold">Firm</th>
                <th className="px-4 py-3 font-bold">Travel date</th>
                <th className="px-4 py-3 font-bold">Stage</th>
                <th className="px-6 py-3 text-right font-bold">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-t border-slate-100">
                    <td colSpan={6} className="px-6 py-4">
                      <div className="h-4 w-full rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    No bookings found. Click "New Booking" to get started!
                  </td>
                </tr>
              ) : (
                bookings.slice(0, 6).map((b) => {
                  const initials = (b.headTraveler || '?')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('');
                  return (
                    <tr
                      key={b.bookingNo}
                      onClick={() => handleRowClick(b)}
                      className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-6 py-3.5 font-mono text-[13px] font-bold text-indigo-700">
                        {b.bookingNo}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-800">
                            {initials}
                          </span>
                          <span className="text-sm font-bold text-slate-900">{b.headTraveler}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] font-medium text-slate-600">{b.firmName}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                        {formatDateDisplay(b.flightDate)} {b.flightTime && `(${b.flightTime})`}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge stage={b.currentStage} isCancelled={b.isCancelled} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          aria-label="View full booking audit"
                          title="View Full Booking Audit"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRowClick(b);
                          }}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-indigo-100 hover:text-indigo-700"
                        >
                          <Eye className="h-[18px] w-[18px]" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Drawer & New Booking Modal */}
      <NewBookingModal isOpen={newBookingOpen} onClose={() => setNewBookingOpen(false)} />
      <BookingDetailsDrawer
        booking={selectedBooking}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};