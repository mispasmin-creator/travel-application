import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Briefcase,
  Layers,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { bookingFormColumns } from '../utils/bookingTableColumns';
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

/* Stage colours are a colour-blind-checked categorical order. Keep the order. */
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
  color: string;
  isPending: (b: BookingRecord) => boolean;
}[] = [
  {
    stageNum: 1,
    title: 'Indent Form',
    description: 'Requisition & route approvals',
    icon: FileText,
    link: '/stage-1-indent',
    permission: 'indentForm',
    color: '#257de0',
    isPending: isPendingStage1,
  },
  {
    stageNum: 2,
    title: 'Ticket Booking',
    description: 'Carrier & fare confirmation',
    icon: Ticket,
    link: '/stage-2-booking',
    permission: 'bookingOfTicket',
    color: '#f47230',
    isPending: isPendingStage2,
  },
  {
    stageNum: 3,
    title: 'Travel / Cancel',
    description: 'Travel completion & invoicing',
    icon: PlaneTakeoff,
    link: '/stage-3-travel',
    permission: 'travelCancelled',
    color: '#00b894',
    isPending: isPendingStage3,
  },
  {
    stageNum: 4,
    title: 'Get Payment',
    description: 'Payment verification & receipts',
    icon: CreditCard,
    link: '/stage-4-payment',
    permission: 'getPayment',
    color: '#f2a600',
    isPending: isPendingStage4,
  },
  {
    stageNum: 5,
    title: 'Tally Entry',
    description: 'Ledger posting & audit closeout',
    icon: BookCheck,
    link: '/stage-5-tally',
    permission: 'tallyEntry',
    color: '#ee7fac',
    isPending: isPendingStage5,
  },
];

const AGE_SERIES = [
  { key: 'overdue', label: 'Overdue', color: '#d03b3b' },
  { key: 'today', label: 'Travel today', color: '#fab219' },
  { key: 'upcoming', label: 'Upcoming', color: '#257de0' },
  { key: 'undated', label: 'No date', color: '#94a3b8' },
] as const;

/* ───────────────────────── Helpers ───────────────────────── */

/** Parses ISO strings, Date-parsable strings, and DD/MM/YYYY or DD-MM-YYYY. */
const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const raw = String(value);
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  const direct = new Date(raw);
  return isNaN(direct.getTime()) ? null : direct;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const DAY_MS = 24 * 60 * 60 * 1000;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Tracks an element's width so SVG charts stay crisp at every screen size. */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
};

/* ───────────────────────── Building blocks ───────────────────────── */

const Panel: React.FC<{
  title: string;
  subtitle: string;
  className?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, className = '', action, children }) => (
  <section className={`flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-extrabold tracking-tight text-slate-900">{title}</h2>
        <p className="text-xs font-medium text-slate-500">{subtitle}</p>
      </div>
      {action}
    </div>
    {children}
  </section>
);

const Legend: React.FC<{ items: readonly { label: string; color: string }[] }> = ({ items }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
    {items.map((s) => (
      <li key={s.label} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
        <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
        {s.label}
      </li>
    ))}
  </ul>
);

const KpiTile: React.FC<{
  label: string;
  value: number;
  note: string;
  share: number;
  color: string;
  icon: LucideIcon;
}> = ({ label, value, note, share, color, icon: Icon }) => (
  <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[13px] font-bold text-slate-600">{label}</span>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${color}1f` }}>
        <Icon className="h-4 w-4" style={{ color }} strokeWidth={2.4} />
      </span>
    </div>
    <span className="text-3xl font-extrabold leading-none tracking-tight text-slate-900">{value}</span>
    <div className="h-1.5 overflow-hidden rounded-full" style={{ background: `${color}26` }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${share}%`, background: color }} />
    </div>
    <span className="text-xs font-semibold text-slate-500">{note}</span>
  </div>
);

/* ── Donut chart ── */
const DonutChart: React.FC<{
  data: { label: string; value: number; color: string }[];
  totalLabel: string;
}> = ({ data, totalLabel }) => {
  const [active, setActive] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 76;
  const C = 2 * Math.PI * R;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  const current = active === null ? null : data[active];

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <svg width="150" height="150" viewBox="0 0 200 200" role="img" aria-label={`${total} ${totalLabel}`}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="#f1f5f9" strokeWidth="26" />
        {data.map((d, i) => {
          if (!d.value) return null;
          const length = (d.value / total) * C;
          const start = offset;
          offset += length;
          return (
            <circle
              key={d.label}
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke={d.color}
              strokeWidth={active === i ? 34 : 26}
              strokeDasharray={`${Math.max(1, length - gap)} ${C}`}
              strokeDashoffset={-start}
              transform="rotate(-90 100 100)"
              opacity={active === null || active === i ? 1 : 0.35}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            />
          );
        })}
        <text x="100" y="100" textAnchor="middle" fontSize="34" fontWeight="800" fill="#0f172a">
          {current ? current.value : total}
        </text>
        <text x="100" y="121" textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
          {current ? current.label : totalLabel}
        </text>
      </svg>
      <ul className="flex min-w-[10rem] flex-1 flex-col gap-0.5">
        {data.map((d, i) => (
          <li
            key={d.label}
            tabIndex={0}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className={`flex items-center gap-2.5 rounded-lg px-2 py-1 ${active === i ? 'bg-slate-100' : ''}`}
          >
            <span className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: d.color }} />
            <span className="flex-1 text-[13px] font-semibold text-slate-700">{d.label}</span>
            <span className="text-[13px] font-extrabold tabular-nums text-slate-900">{d.value}</span>
            <span className="w-10 text-right text-xs font-semibold tabular-nums text-slate-500">
              {percent(d.value, total)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ── Area + line chart ── */
type MonthPoint = { key: string; label: string; active: number; cancelled: number };

const TREND_SERIES = [
  { key: 'active', label: 'Active trips', color: '#257de0' },
  { key: 'cancelled', label: 'Cancelled', color: '#f47230' },
] as const;

const TrendChart: React.FC<{ data: MonthPoint[] }> = ({ data }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const H = 170;
  const pad = { left: 34, right: 14, top: 12, bottom: 26 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = H - pad.top - pad.bottom;
  const peak = Math.max(...data.map((d) => Math.max(d.active, d.cancelled)));
  const max = Math.max(4, Math.ceil(peak / 4) * 4);
  const x = (i: number) => pad.left + (innerW * i) / Math.max(1, data.length - 1);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const line = (key: 'active' | 'cancelled') =>
    data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[key])}`).join(' ');
  const point = hover === null ? null : data[hover];

  return (
    <div ref={ref} className="relative w-full" onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label="Trips per travel month"
          onMouseMove={(e) => {
            const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
            const i = Math.round(((px - pad.left) / Math.max(1, innerW)) * (data.length - 1));
            setHover(Math.min(data.length - 1, Math.max(0, i)));
          }}
        >
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#257de0" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#257de0" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((t) => {
            const v = (max / 4) * t;
            return (
              <g key={t}>
                <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
                <text x={pad.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {v}
                </text>
              </g>
            );
          })}
          <path d={`${line('active')} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#trendFill)" />
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="#94a3b8" strokeDasharray="4 4" />
          )}
          {TREND_SERIES.map((s) => (
            <g key={s.key}>
              <path d={line(s.key)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
              {data.map((d, i) => (
                <circle key={d.key} cx={x(i)} cy={y(d[s.key])} r={hover === i ? 6 : 4} fill={s.color} stroke="#fff" strokeWidth="2" />
              ))}
            </g>
          ))}
          {data.map((d, i) => (
            <text key={d.key} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
              {d.label}
            </text>
          ))}
        </svg>
      )}
      {point && hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: x(hover), transform: `translateX(${hover > data.length / 2 ? 'calc(-100% - 12px)' : '12px'})` }}
        >
          <div className="mb-1 whitespace-nowrap font-bold">{point.label}</div>
          {TREND_SERIES.map((s) => (
            <div key={s.key} className="flex items-center gap-2 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}: <b>{point[s.key]}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ───────────────────────── Component ───────────────────────── */

const dashboardAdditionalColumns = bookingFormColumns.filter(column =>
  !['bookingNo', 'headTraveler', 'firmName', 'flightDate'].includes(column.accessorKey || ''),
);
const recentBookingColumnCount = 6 + dashboardAdditionalColumns.length;

export const Dashboard: React.FC = () => {
  const { bookings, loading } = useData();
  const { hasPermission, user } = useAuth();
  const navigate = useNavigate();

  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoverDay, setHoverDay] = useState<string | null>(null);

  const totalBookings = bookings.length;
  const countCompleted = bookings.filter(isCompletedAll).length;
  const countCancelled = bookings.filter((b) => b.isCancelled).length;

  // Per-stage numbers, split by how urgent the travel date is
  const stageData = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    return stageConfigs.map((cfg) => {
      const pending = bookings.filter(cfg.isPending);
      const age = { overdue: 0, today: 0, upcoming: 0, undated: 0 };
      pending.forEach((b) => {
        const d = parseDate(b.flightDate);
        if (!d) age.undated += 1;
        else {
          const t = startOfDay(d).getTime();
          if (t === today) age.today += 1;
          else if (t < today) age.overdue += 1;
          else age.upcoming += 1;
        }
      });
      return { cfg, count: pending.length, age };
    });
  }, [bookings]);

  const activePipelineTotal = stageData.reduce((sum, s) => sum + s.count, 0);
  const overdueTotal = stageData.reduce((sum, s) => sum + s.age.overdue, 0);
  const maxStageCount = Math.max(1, ...stageData.map((s) => s.count));
  const busiest = activePipelineTotal ? stageData.find((s) => s.count === maxStageCount) : undefined;

  // Trips per travel month: 5 months back to 2 months ahead
  const monthly = useMemo<MonthPoint[]>(() => {
    const now = new Date();
    const months = Array.from({ length: 8 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        active: 0,
        cancelled: 0,
      };
    });
    bookings.forEach((b) => {
      const d = parseDate(b.flightDate);
      if (!d) return;
      const hit = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (hit) hit[b.isCancelled ? 'cancelled' : 'active'] += 1;
    });
    return months;
  }, [bookings]);

  // Calendar heatmap: 5 weeks, starting from this week's Monday
  const calendar = useMemo(() => {
    const today = startOfDay(new Date());
    const monday = addDays(today, -((today.getDay() + 6) % 7));
    const counts = new Map<number, number>();
    bookings.forEach((b) => {
      if (b.isCancelled) return;
      const d = parseDate(b.flightDate);
      if (!d) return;
      const t = startOfDay(d).getTime();
      counts.set(t, (counts.get(t) || 0) + 1);
    });
    const days = Array.from({ length: 35 }, (_, i) => {
      const d = addDays(monday, i);
      return {
        key: String(d.getTime()),
        date: d.getDate(),
        full: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        count: counts.get(d.getTime()) || 0,
        isToday: d.getTime() === today.getTime(),
        isPast: d.getTime() < today.getTime(),
      };
    });
    return { days, max: Math.max(1, ...days.map((d) => d.count)) };
  }, [bookings]);

  // Top 5 firms by booking volume
  const topFirms = useMemo(() => {
    const map = new Map<string, number>();
    bookings.forEach((b) => {
      const name = b.firmName || 'Unspecified';
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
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
    return items.sort((a, b) => b.daysLate - a.daysLate).slice(0, 4);
  }, [bookings]);

  const handleRowClick = (b: BookingRecord) => {
    setSelectedBooking(b);
    setDrawerOpen(true);
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const hoveredDay = calendar.days.find((d) => d.key === hoverDay);
  const heatColor = (count: number) => {
    if (!count) return '#f1f5f9';
    const ramp = ['#cce3fd', '#84b9f3', '#257de0', '#1757ac'];
    return ramp[Math.min(3, Math.ceil((count / calendar.max) * 4) - 1)];
  };

  return (
    <div className="flex-1 space-y-4 overflow-y-auto pb-6 pr-1">
      {/* ── Header ── */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 px-5 py-4 sm:px-6">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Travel desk · {todayLabel}</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Welcome back, {user?.username || 'Executive'}!
            </h1>
            <p className="text-sm text-indigo-200">
              {loading
                ? 'Loading your pipeline…'
                : activePipelineTotal
                  ? `${plural(activePipelineTotal, 'action')} pending, ${overdueTotal} past the travel date.`
                  : 'No pending actions right now.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {hasPermission('bookingDetails') && (
              <button
                type="button"
                onClick={() => setNewBookingOpen(true)}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-indigo-950 transition-colors hover:bg-indigo-50"
              >
                <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} />
                New Booking
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              View all bookings
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="grid animate-pulse gap-4 md:grid-cols-2" aria-label="Loading dashboard">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-48 rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : (
        <>
          {/* ── KPI tiles ── */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <KpiTile label="Total bookings" value={totalBookings} note="All records" share={totalBookings ? 100 : 0} color="#4f46e5" icon={Briefcase} />
            <KpiTile label="Pending actions" value={activePipelineTotal} note={`${overdueTotal} overdue (${percent(overdueTotal, activePipelineTotal)}%)`} share={percent(overdueTotal, activePipelineTotal)} color="#b45309" icon={Layers} />
            <KpiTile label="Completed" value={countCompleted} note={`${percent(countCompleted, totalBookings)}% of all bookings`} share={percent(countCompleted, totalBookings)} color="#047857" icon={CheckCircle2} />
            <KpiTile label="Cancelled" value={countCancelled} note={`${percent(countCancelled, totalBookings)}% of all bookings`} share={percent(countCancelled, totalBookings)} color="#be123c" icon={XCircle} />
          </div>

          {/* ── Pipeline: flight-route pattern ── */}
          <Panel
            title="Workflow Flight Path"
            subtitle="Five stages, one route. Select a stop to open its queue."
            action={
              busiest && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Busiest: Stage {busiest.cfg.stageNum} · {busiest.cfg.title}
                </span>
              )
            }
          >
            <ol className="relative flex flex-col gap-1 lg:grid lg:grid-cols-5 lg:gap-2">
              {/* route line: vertical on small screens, horizontal on large */}
              <span aria-hidden="true" className="absolute bottom-10 left-[32px] top-10 border-l-2 border-dashed border-slate-300 lg:bottom-auto lg:left-[10%] lg:right-[10%] lg:top-[30px] lg:border-l-0 lg:border-t-2" />
              {stageData.map(({ cfg, count, age }) => {
                const allowed = hasPermission(cfg.permission);
                const Icon = cfg.icon;
                return (
                  <li key={cfg.stageNum} className="relative">
                    <button
                      type="button"
                      disabled={!allowed}
                      onClick={() => navigate(cfg.link)}
                      className={`group flex h-full w-full items-center gap-4 rounded-xl p-1.5 text-left transition-colors lg:flex-col lg:gap-2 lg:text-center ${
                        allowed ? 'cursor-pointer hover:bg-slate-50' : 'cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span
                        className="relative flex h-12 w-12 flex-none items-center justify-center rounded-full border-[3px] bg-white transition-transform group-enabled:group-hover:scale-110"
                        style={{ borderColor: cfg.color }}
                      >
                        <Icon className="h-5 w-5 text-slate-800" />
                        <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-900 px-1.5 text-xs font-extrabold text-white ring-2 ring-white">
                          {count}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5 lg:w-full">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Stage {cfg.stageNum}</span>
                        <span className="text-sm font-extrabold text-slate-900">{cfg.title}</span>
                        <span className="hidden text-xs font-medium leading-snug text-slate-500 xl:block">{cfg.description}</span>
                        <span className="mt-0.5 flex flex-wrap gap-1.5 text-[11px] font-bold lg:justify-center">
                          <span className={`rounded-full px-2 py-0.5 ${age.overdue ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>
                            {age.overdue} overdue
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{age.today} today</span>
                        </span>
                      </span>
                      <span className="flex flex-none items-center gap-1 text-xs font-bold text-indigo-700 lg:mt-auto">
                        {allowed ? (
                          <>Open <ArrowUpRight className="h-3.5 w-3.5" /></>
                        ) : (
                          <><Lock className="h-3.5 w-3.5" /> Restricted</>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>

          {/* ── Split + Trend + Firms ── */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            <Panel title="Pipeline split" subtitle="Pending actions by stage" className="xl:col-span-4">
              <DonutChart
                totalLabel="pending"
                data={stageData.map((s) => ({ label: s.cfg.title, value: s.count, color: s.cfg.color }))}
              />
            </Panel>
            <Panel title="Top firms" subtitle="By number of bookings" className="xl:order-3 xl:col-span-3">
              {topFirms.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No firm data yet.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {topFirms.map((f) => (
                    <li key={f.name} className="space-y-1" title={`${f.name}: ${plural(f.count, 'booking')}`}>
                      <div className="flex justify-between gap-3 text-[13px]">
                        <span className="truncate font-semibold text-slate-700">{f.name}</span>
                        <span className="font-extrabold tabular-nums text-slate-900">{f.count}</span>
                      </div>
                      <div className="h-2">
                        <div className="h-full rounded-r-md bg-[#257de0]" style={{ width: `${(f.count / topFirms[0].count) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Travel trend" subtitle="Bookings by travel month" className="md:col-span-2 xl:order-2 xl:col-span-5" action={<Legend items={TREND_SERIES} />}>
              <TrendChart data={monthly} />
            </Panel>
          </div>

          {/* ── Urgency + Calendar + Attention ── */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            <Panel title="Urgency by stage" subtitle="Pending queue split by travel date" className="md:col-span-2 xl:col-span-5">
              <Legend items={AGE_SERIES} />
              <div className="flex flex-col gap-2.5">
                {stageData.map(({ cfg, count, age }) => (
                  <div key={cfg.stageNum} className="flex items-center gap-3">
                    <span className="w-28 flex-none truncate text-[13px] font-semibold text-slate-700">{cfg.title}</span>
                    <div className="flex h-4 min-w-0 flex-1">
                      <div className="flex h-full gap-0.5 overflow-hidden rounded-r-md" style={{ width: `${(count / maxStageCount) * 100}%` }}>
                        {AGE_SERIES.filter((s) => age[s.key] > 0).map((s) => (
                          <div
                            key={s.key}
                            title={`${cfg.title} · ${s.label}: ${age[s.key]}`}
                            className="h-full transition-opacity hover:opacity-75"
                            style={{ flexGrow: age[s.key], flexBasis: 0, background: s.color }}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="w-8 flex-none text-right text-[13px] font-extrabold tabular-nums text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title="Travel calendar" subtitle="Active trips over 5 weeks" className="xl:col-span-3">
              <div className="grid grid-cols-7 gap-1" onMouseLeave={() => setHoverDay(null)}>
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                  <span key={d} className="text-center text-[11px] font-bold text-slate-500">{d}</span>
                ))}
                {calendar.days.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    aria-label={`${d.full}: ${plural(d.count, 'trip')}`}
                    onMouseEnter={() => setHoverDay(d.key)}
                    onFocus={() => setHoverDay(d.key)}
                    className={`h-7 rounded-md text-[11px] font-bold ${
                      d.count / calendar.max > 0.5 ? 'text-white' : 'text-slate-700'
                    } ${d.isToday ? 'ring-2 ring-slate-900 ring-offset-1' : ''} ${d.isPast ? 'opacity-60' : ''}`}
                    style={{ background: heatColor(d.count) }}
                  >
                    {d.date}
                  </button>
                ))}
              </div>
              <p className="text-xs font-semibold text-slate-600" aria-live="polite">
                {hoveredDay ? `${hoveredDay.full}: ${plural(hoveredDay.count, 'trip')}` : 'Darker means more trips. Hover a day.'}
              </p>
            </Panel>
            <Panel title="Needs attention" subtitle="Pending, but travel date has passed" className="xl:col-span-4">
              {needsAttention.length === 0 ? (
                <div className="rounded-xl bg-emerald-50 px-4 py-5 text-center text-sm font-semibold text-emerald-800">
                  Nothing overdue. You're all caught up!
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {needsAttention.map(({ booking, stageNum, daysLate }) => (
                    <button
                      key={`${booking.bookingNo}-${stageNum}`}
                      type="button"
                      onClick={() => handleRowClick(booking)}
                      className="flex cursor-pointer items-center gap-3 rounded-xl bg-rose-50 px-3 py-2 text-left transition-colors hover:bg-rose-100"
                    >
                      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-rose-600">
                        <Clock className="h-4 w-4 text-white" strokeWidth={2.2} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[13px] font-bold text-slate-900">
                          {booking.bookingNo} · {booking.headTraveler}
                        </span>
                        <span className="text-xs font-semibold text-rose-800">
                          Stage {stageNum} · {plural(daysLate, 'day')} overdue
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      {/* ── Recent Bookings ── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-slate-900">Recent Bookings Activity</h2>
            <p className="text-xs font-medium text-slate-500">Latest records registered across all firms</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 transition-colors hover:bg-indigo-100"
          >
            View all ({bookings.length})
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="whitespace-nowrap bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                <th className="px-6 py-2.5 font-bold">Booking no</th>
                <th className="px-4 py-2.5 font-bold">Head traveler</th>
                <th className="px-4 py-2.5 font-bold">Firm</th>
                <th className="px-4 py-2.5 font-bold">Travel date</th>
                {dashboardAdditionalColumns.map(column => (
                  <th key={column.accessorKey} className="px-4 py-2.5 font-bold">{column.header}</th>
                ))}
                <th className="px-4 py-2.5 font-bold">Stage</th>
                <th className="px-6 py-2.5 text-right font-bold">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-t border-slate-100">
                    <td colSpan={recentBookingColumnCount} className="px-6 py-4">
                      <div className="h-4 w-full rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={recentBookingColumnCount} className="py-12 text-center text-sm text-slate-500">
                    No bookings found. Click "New Booking" to get started!
                  </td>
                </tr>
              ) : (
                bookings.slice(0, 5).map((b) => {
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
                      <td className="whitespace-nowrap px-6 py-2 font-mono text-[13px] font-bold text-indigo-700">
                        {b.bookingNo}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-800">
                            {initials}
                          </span>
                          <span className="text-sm font-bold text-slate-900">{b.headTraveler}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-[13px] font-medium text-slate-600">{b.firmName}</td>
                      <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-slate-600">
                        {formatDateDisplay(b.flightDate)}
                      </td>
                      {dashboardAdditionalColumns.map(column => (
                        <td key={column.accessorKey} className="px-4 py-2 text-xs text-slate-600">
                          {column.cell?.(b)}
                        </td>
                      ))}
                      <td className="px-4 py-2">
                        <StatusBadge stage={b.currentStage} isCancelled={b.isCancelled} />
                      </td>
                      <td className="px-6 py-2 text-right">
                        <button
                          type="button"
                          aria-label="View full booking audit"
                          title="View Full Booking Audit"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRowClick(b);
                          }}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-indigo-100 hover:text-indigo-700"
                        >
                          <Eye className="h-4 w-4" />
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
