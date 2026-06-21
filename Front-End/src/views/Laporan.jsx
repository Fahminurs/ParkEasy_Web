import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AreaChart, Area,
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, Car, LogIn, LogOut, UserPlus, BarChart3,
  RefreshCw, Loader2, CalendarDays, ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const PERIODS = [
  { key: 'daily',   label: 'Harian' },
  { key: 'weekly',  label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly',  label: 'Tahunan' },
];

const FULL_MONTHS = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember',
];

const formatDateWIB = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(date);

const getDatePartsWIB = (date) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
  };
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatCurrency = (v) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v ?? 0);

const formatCurrencyShort = (v) => {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`;
  if (v >= 1_000)     return `${Math.round(v / 1_000)}rb`;
  return String(v);
};

/**
 * Generates dropdown option list for each period type.
 * Returns array of { value: 'YYYY-MM-DD', label: string }
 */
function buildOptions(period) {
  const today = new Date();
  const todayParts = getDatePartsWIB(today);
  const options = [];

  if (period === 'daily') {
    // Last 60 days
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatDateWIB(d);
      const label = i === 0
        ? `Hari ini — ${d.getDate()} ${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`
        : i === 1
        ? `Kemarin — ${d.getDate()} ${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`
        : `${d.getDate()} ${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      options.push({ value: iso, label });
    }
  }

  if (period === 'weekly') {
    // Last 24 weeks, each entry = Monday of that week
    for (let i = 0; i < 24; i++) {
      const ref = new Date(today);
      ref.setDate(today.getDate() - i * 7);
      const wd  = ref.getDay() === 0 ? 7 : ref.getDay();
      const mon = new Date(ref); mon.setDate(ref.getDate() - wd + 1);
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      const iso = formatDateWIB(mon);
      const monStr = `${mon.getDate()} ${FULL_MONTHS[mon.getMonth()]}`;
      const sunStr = `${sun.getDate()} ${FULL_MONTHS[sun.getMonth()]} ${sun.getFullYear()}`;
      const prefix = i === 0 ? 'Minggu ini — ' : '';
      options.push({ value: iso, label: `${prefix}${monStr} – ${sunStr}` });
    }
  }

  if (period === 'monthly') {
    // Last 24 months
    for (let i = 0; i < 24; i++) {
      const d = new Date(todayParts.year, todayParts.month - 1 - i, 1);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const prefix = i === 0 ? 'Bulan ini — ' : '';
      options.push({ value: iso, label: `${prefix}${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}` });
    }
  }

  if (period === 'yearly') {
    const currentYear = todayParts.year;
    for (let y = currentYear; y >= 2020; y--) {
      const prefix = y === currentYear ? 'Tahun ini — ' : '';
      options.push({ value: `${y}-01-01`, label: `${prefix}${y}` });
    }
  }

  return options;
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0b0f14] border border-[#1f2937] rounded-lg px-3 py-2 text-xs font-mono shadow-xl">
      <p className="text-[#888888] mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-bold">
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

function CountTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0b0f14] border border-[#1f2937] rounded-lg px-3 py-2 text-xs font-mono shadow-xl">
      <p className="text-[#888888] mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-bold">
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

function SummaryCard({ icon, title, value, color, bgColor, borderColor }) {
  const IconComponent = icon;
  return (
    <Card className="bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden relative">
      <div className="absolute inset-0 opacity-5" style={{ background: `radial-gradient(ellipse at 0% 0%, ${color}, transparent 70%)` }} />
      <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
        <CardTitle className="text-xs font-mono tracking-wider text-[#888888] uppercase">{title}</CardTitle>
        <span className={cn('p-2 rounded-md border', bgColor, borderColor)}>
          <IconComponent className="h-4 w-4" style={{ color }} />
        </span>
      </CardHeader>
      <CardContent className="relative z-10">
        <p className="text-xl font-black text-white">{value}</p>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, icon, iconColor, children, loading }) {
  const IconComponent = icon;
  return (
    <Card className="bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)]">
      <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
        <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest uppercase">
          <IconComponent className="w-4 h-4" style={{ color: iconColor }} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5 pl-0 pr-4">
        {loading ? (
          <div className="h-[260px] flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#888888]" />
          </div>
        ) : (
          <div className="h-[260px]">{children}</div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function Laporan() {
  const todayStr = formatDateWIB(new Date());

  const [period,      setPeriod]      = useState('weekly');
  const [anchor,      setAnchor]      = useState(todayStr);
  const [data,        setData]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Build dropdown options each time period changes
  const options = useMemo(() => buildOptions(period), [period]);

  // When period changes, reset anchor to the first (most recent) option
  const handlePeriodChange = (p) => {
    setPeriod(p);
    const opts = buildOptions(p);
    setAnchor(opts[0]?.value ?? todayStr);
  };

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(
        `${API_BASE_URL}/api/analytics?period=${period}&date=${anchor}`,
        {
          headers: {
            'Accept': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
        }
      );
      if (res.status === 401) {
        localStorage.removeItem('access_token');
        window.location.href = '/login';
        return;
      }
      const json = await res.json();
      if (json.success) {
        setData(json);
        setLastUpdated(new Date());
      }
    } catch (e) {
      console.error('Analytics fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [period, anchor]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchData]);

  // Build chart rows
  const chartRows = data
    ? (data.labels || []).map((label, i) => ({
        label,
        pendapatan:       data.pendapatan?.[i]       ?? 0,
        kendaraan_masuk:  data.kendaraan_masuk?.[i]  ?? 0,
        kendaraan_keluar: data.kendaraan_keluar?.[i] ?? 0,
        pendaftar_baru:   data.pendaftar_baru?.[i]   ?? 0,
      }))
    : [];

  const summary     = data?.summary ?? {};
  const periodLabel = data?.period_label ?? '';
  const isEmpty     = !loading && data && chartRows.every(
    (r) => r.pendapatan === 0 && r.kendaraan_masuk === 0 && r.pendaftar_baru === 0
  );

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-5 h-5 text-[#00e5ff] animate-pulse" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Analitik & Laporan</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white">LAPORAN</h1>
          <p className="text-xs mt-2 font-mono text-[#39ff14]">
            {lastUpdated
              ? `✓ Diperbarui ${lastUpdated.toLocaleTimeString('id-ID', { hour12: false })}`
              : '⏳ Memuat data...'}
          </p>
        </div>

        {/* Period Toggle + Refresh */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center bg-[#0b0f14]/80 border border-[#1f2937] rounded-xl p-1 gap-1">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => handlePeriodChange(p.key)}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest transition-all duration-300 uppercase',
                  period === p.key
                    ? 'bg-[#39ff14]/20 text-[#39ff14] border border-[#39ff14]/40 shadow-[0_0_10px_rgba(57,255,20,0.2)]'
                    : 'text-[#888888] hover:text-white hover:bg-white/5'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => fetchData(true)}
            disabled={loading}
            className="p-2.5 rounded-xl border border-[#1f2937] bg-[#0b0f14]/80 text-[#888888] hover:text-[#00e5ff] hover:border-[#00e5ff]/30 transition-all duration-300"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* ── Period Dropdown Navigator ── */}
      <div className="flex items-center gap-3 bg-[#0b0f14]/90 border border-[#1f2937] rounded-2xl p-3">
        <div className="flex items-center gap-2 shrink-0">
          <CalendarDays className="w-4 h-4 text-[#00e5ff]" />
          <span className="text-xs font-mono uppercase tracking-wider text-[#888888]">Tampilkan:</span>
        </div>

        {/* Dropdown */}
        <div className="relative flex-1 max-w-sm">
          <select
            value={anchor}
            onChange={(e) => setAnchor(e.target.value)}
            className="w-full appearance-none bg-[#131c28] border border-[#1f2937] hover:border-[#00e5ff]/40 focus:border-[#00e5ff]/60 text-white text-sm font-mono rounded-xl px-4 py-2.5 pr-10 outline-none transition-all duration-200 cursor-pointer"
            style={{ colorScheme: 'dark' }}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#0b0f14] text-white">
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#00e5ff] pointer-events-none" />
        </div>

        {/* Active period label badge */}
        {periodLabel && (
          <span className="shrink-0 px-3 py-1.5 rounded-lg bg-[#00e5ff]/10 border border-[#00e5ff]/20 text-[#00e5ff] text-xs font-mono font-bold hidden md:block">
            {periodLabel}
          </span>
        )}
      </div>

      {/* ── KPI Summary Cards ── */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={TrendingUp}
          title="Total Pendapatan"
          value={loading ? '...' : formatCurrency(summary.total_pendapatan)}
          color="#00e5ff" bgColor="bg-[#00e5ff]/10" borderColor="border-[#00e5ff]/30"
        />
        <SummaryCard
          icon={LogIn}
          title="Kendaraan Masuk"
          value={loading ? '...' : `${summary.total_masuk ?? 0} kendaraan`}
          color="#39ff14" bgColor="bg-[#39ff14]/10" borderColor="border-[#39ff14]/30"
        />
        <SummaryCard
          icon={LogOut}
          title="Kendaraan Keluar"
          value={loading ? '...' : `${summary.total_keluar ?? 0} kendaraan`}
          color="#f59e0b" bgColor="bg-[#f59e0b]/10" borderColor="border-[#f59e0b]/30"
        />
        <SummaryCard
          icon={UserPlus}
          title="Pendaftar Baru"
          value={loading ? '...' : `${summary.total_pendaftar ?? 0} akun`}
          color="#b026ff" bgColor="bg-[#b026ff]/10" borderColor="border-[#b026ff]/30"
        />
      </div>

      {/* ── Charts Row 1: Pendapatan + Pendaftar ── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard title="Pendapatan Parkir" icon={TrendingUp} iconColor="#00e5ff" loading={loading}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartRows} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradPendapatan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00e5ff" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00e5ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="label" stroke="#555" tickLine={false} axisLine={false} tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                <YAxis stroke="#555" tickLine={false} axisLine={false} tickFormatter={formatCurrencyShort} tick={{ fontSize: 10, fontFamily: 'monospace' }} width={48} />
                <Tooltip content={<CurrencyTooltip />} />
                <Area type="monotone" dataKey="pendapatan" name="Pendapatan" stroke="#00e5ff" strokeWidth={2.5}
                  fill="url(#gradPendapatan)" dot={{ r: 3, fill: '#00e5ff', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#00e5ff', stroke: '#fff', strokeWidth: 1 }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="lg:col-span-1">
          <ChartCard title="Pendaftar Akun Baru" icon={UserPlus} iconColor="#b026ff" loading={loading}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartRows} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradPendaftar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#b026ff" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#b026ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="label" stroke="#555" tickLine={false} axisLine={false} tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                <YAxis stroke="#555" tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 10, fontFamily: 'monospace' }} width={28} />
                <Tooltip content={<CountTooltip />} />
                <Area type="monotone" dataKey="pendaftar_baru" name="Pendaftar" stroke="#b026ff" strokeWidth={2.5}
                  fill="url(#gradPendaftar)" dot={{ r: 3, fill: '#b026ff', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#b026ff', stroke: '#fff', strokeWidth: 1 }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>

      {/* ── Charts Row 2: Lalu Lintas Kendaraan ── */}
      <ChartCard title="Lalu Lintas Kendaraan (Masuk vs Keluar)" icon={Car} iconColor="#39ff14" loading={loading}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartRows} margin={{ top: 5, right: 10, left: 0, bottom: 0 }} barCategoryGap="30%" barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis dataKey="label" stroke="#555" tickLine={false} axisLine={false} tick={{ fontSize: 10, fontFamily: 'monospace' }} />
            <YAxis stroke="#555" tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 10, fontFamily: 'monospace' }} width={28} />
            <Tooltip content={<CountTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '8px' }}
              formatter={(v) => <span style={{ color: '#aaa' }}>{v}</span>}
            />
            <Bar dataKey="kendaraan_masuk"  name="Masuk"  fill="#39ff14" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
            <Bar dataKey="kendaraan_keluar" name="Keluar" fill="#f59e0b" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* ── Empty State ── */}
      {isEmpty && (
        <div className="text-center py-10 font-mono text-[#888888] text-sm border border-dashed border-[#1f2937] rounded-xl">
          <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>Belum ada data untuk periode <span className="text-[#00e5ff]">{periodLabel}</span>.</p>
          <p className="text-xs mt-1 text-[#555]">Data akan muncul seiring aktivitas sistem.</p>
        </div>
      )}
    </div>
  );
}
