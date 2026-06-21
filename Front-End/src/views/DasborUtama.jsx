import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Activity,
  Car,
  Clock3,
  Cpu,
  DollarSign,
  ExternalLink,
  FileDown,
  LogIn,
  LogOut,
  MapPin,
  Server,
  ShieldCheck,
  Terminal,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  Loader2
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cn } from '@/lib/utils';
import { useApiQuery, apiFetch } from '@/hooks/useApiQuery';

const formatCurrency = (value) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value ?? 0);

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '-';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'Baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)}m lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}j lalu`;
  return `${Math.floor(diff / 86400)}h lalu`;
};

// Skeleton loader for KPI cards
function KpiSkeleton() {
  return (
    <Card className="bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] animate-pulse">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="h-3 w-28 bg-[#1f2937] rounded" />
        <div className="h-8 w-8 bg-[#1f2937] rounded-md" />
      </CardHeader>
      <CardContent>
        <div className="h-7 w-20 bg-[#1f2937] rounded mb-2" />
        <div className="h-3 w-32 bg-[#1f2937] rounded" />
      </CardContent>
    </Card>
  );
}

export function DasborUtama() {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const { data: stats, loading, error } = useApiQuery('/api/overview/stats', { pollInterval: 5000 });

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Safely extract nested stats
  const slots = stats?.slots ?? {};
  const sessions = stats?.sessions ?? {};
  const finance = stats?.finance ?? {};
  const totalUsers = stats?.total_users ?? 0;
  const recentGateLogs = Array.isArray(stats?.recent_gate_logs) ? stats.recent_gate_logs : [];
  const recentSessions = Array.isArray(stats?.recent_sessions) ? stats.recent_sessions : [];

  const occupancyPercent = useMemo(() => {
    if (!slots.total) return 0;
    return Math.round((slots.ditempati / slots.total) * 100);
  }, [slots]);

  // Build mini slot grid from real slot status counts
  const slotMiniGrid = useMemo(() => {
    const grid = [];
    for (let i = 0; i < Math.min(slots.ditempati ?? 0, 24); i++) grid.push('DITEMPATI');
    for (let i = 0; i < Math.min(slots.tersedia ?? 0, 24 - grid.length); i++) grid.push('TERSEDIA');
    for (let i = 0; i < Math.min(slots.perbaikan ?? 0, 24 - grid.length); i++) grid.push('PERBAIKAN');
    // Pad to 24 cells
    while (grid.length < 24) grid.push('TERSEDIA');
    return grid.slice(0, 24);
  }, [slots]);

  // Build 24-hour chart from backend data
  const chartData = useMemo(() => {
    const hourly = finance.hourly_income || Array(24).fill(0);
    return hourly.map((amount, index) => ({
      time: `${index.toString().padStart(2, '0')}:00`,
      pendapatan: amount
    }));
  }, [finance.hourly_income]);

  const exportDailyReport = () => {
    const header = 'waktu,plat,aksi,gerbang\n';
    const rows = recentGateLogs
      .map((log) => {
        const gate = log.gates?.gate_name ?? '-';
        return `${formatTimeAgo(log.created_at)},${log.plate_number ?? '-'},${log.event_type},${gate}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `park-easy-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const allSystemsNormal = !error;
  const statusLabel = loading ? 'MEMUAT DATA...' : error ? 'KONEKSI GAGAL' : 'SEMUA SISTEM NORMAL';
  const statusColor = loading ? '#888888' : error ? '#ff073a' : '#39ff14';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-[#00e5ff] animate-pulse" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Ringkasan Sistem</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white">DASBOR UTAMA</h1>
          <p className="text-xs mt-2 font-mono" style={{ color: statusColor }}>
            {loading ? '⏳ MEMUAT DATA LIVE...' : error ? '⚠ GAGAL MEMUAT DATA' : '✓ LIVE DATA TERHUBUNG'}
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono text-sm border border-[#1f2937] bg-[#0b0f14]/80 p-3 rounded-lg">
          <div className="flex items-center gap-2 px-3 border-r border-[#1f2937]">
            <div
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: statusColor, boxShadow: `0 0 8px ${statusColor}` }}
            />
            <span className="font-bold" style={{ color: statusColor }}>{statusLabel}</span>
          </div>
          <div className="px-3 text-[#00e5ff] font-bold tracking-wider">
            {time.toLocaleTimeString('id-ID', { hour12: false })}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <KpiSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              title="KAPASITAS SAAT INI"
              value={`${slots.ditempati ?? 0}/${slots.total ?? 0}`}
              hint={`${occupancyPercent}% TERISI`}
              icon={Car}
              tone="lime"
            />
            <KpiCard
              title="PENDAPATAN HARI INI"
              value={formatCurrency(finance.pendapatan_parkir)}
              hint="DARI TRANSAKSI SUKSES"
              icon={DollarSign}
              tone="cyan"
            />
            <KpiCard title="KENDARAAN MASUK" value={sessions.masuk_hari_ini ?? 0} hint="AKSES TERCATAT HARI INI" icon={LogIn} tone="purple" />
            <KpiCard title="KENDARAAN KELUAR" value={sessions.keluar_hari_ini ?? 0} hint="SELESAI PARKIR HARI INI" icon={LogOut} tone="red" />
            <KpiCard title="TOTAL USER TERDAFTAR" value={totalUsers} hint="AKUN OPERATOR + PENGGUNA" icon={Users} tone="amber" />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        {/* Revenue Chart */}
        <Card className="lg:col-span-4 bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)]">
          <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
            <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest uppercase">
              <Activity className="w-4 h-4 text-[#00e5ff]" />
              Grafik Pendapatan (24 Jam)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pl-0">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPendapatan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00e5ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="time" stroke="#888888" tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0b0f14', borderColor: '#1f2937', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#00e5ff', fontWeight: 'bold' }}
                    labelStyle={{ color: '#888888', fontFamily: 'monospace' }}
                    formatter={(v) => formatCurrency(v)}
                  />
                  <Area type="monotone" dataKey="pendapatan" name="Pendapatan" stroke="#00e5ff" strokeWidth={3} fillOpacity={1} fill="url(#colorPendapatan)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Activity Terminal Log */}
        <ActivityTerminal />
      </div>

      <div className="grid gap-4 lg:grid-cols-10">
        {/* Slot Occupancy */}
        <Card className="lg:col-span-3 bg-[#0b0f14]/90 border-[#1f2937]">
          <CardHeader className="border-b border-[#1f2937]/50">
            <CardTitle className="text-sm text-white font-mono uppercase tracking-widest flex items-center gap-2">
              <Car className="w-4 h-4 text-[#39ff14]" />
              Slot Occupancy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
     
     
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between"><span className="text-[#39ff14]">TERSEDIA</span><span>{slots.tersedia ?? '-'}</span></div>
              <div className="flex justify-between"><span className="text-[#ff073a]">DITEMPATI</span><span>{slots.ditempati ?? '-'}</span></div>
              <div className="flex justify-between"><span className="text-yellow-400">PERBAIKAN</span><span>{slots.perbaikan ?? '-'}</span></div>
            </div>
            <div className="h-2 rounded-full bg-[#1f2937] overflow-hidden">
              <div className="h-full bg-[#00e5ff] transition-all duration-500" style={{ width: `${occupancyPercent}%` }} />
            </div>
            <Button variant="outline" className="w-full border-[#1f2937]" onClick={() => navigate('/dashboard/slots')}>
              Buka Manajemen Slot <ExternalLink className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>

        {/* Live Parking Sessions */}
        <Card className="lg:col-span-2 bg-[#0b0f14]/90 border-[#1f2937]">
          <CardHeader className="border-b border-[#1f2937]/50">
            <CardTitle className="text-sm text-white font-mono uppercase tracking-widest flex items-center gap-2">
              <Clock3 className="w-4 h-4 text-[#b026ff]" />
              Sesi Parkir Live
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded border border-[#1f2937]">
                <p className="text-xs text-[#888888]">Aktif</p>
                <p className="text-2xl font-black text-white">{loading ? '-' : (sessions.aktif ?? 0)}</p>
              </div>
              <div className="p-3 rounded border border-[#1f2937]">
                <p className="text-xs text-[#888888]">Pending</p>
                <p className="text-2xl font-black text-white">{loading ? '-' : (sessions.pending ?? 0)}</p>
              </div>
            </div>
            <div className="space-y-2">
              {loading ? (
                <div className="animate-pulse space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-10 bg-[#1f2937] rounded" />
                  ))}
                </div>
              ) : recentSessions.length === 0 ? (
                <p className="text-xs text-[#888888] font-mono text-center py-4">Tidak ada sesi aktif</p>
              ) : (
                recentSessions.map((s) => (
                  <div key={s.session_id} className="text-xs font-mono border border-[#1f2937] rounded px-2 py-1.5">
                    <p className="text-white">{s.vehicles?.plate_number ?? '-'}</p>
                    <p className="text-[#888888]">
                      {s.entry_time ? new Date(s.entry_time).toLocaleTimeString('id-ID', { hour12: false }) : '-'}
                      {' - '}
                      {s.parking_locations?.name ?? '-'}
                    </p>
                  </div>
                ))
              )}
            </div>
            <Button variant="outline" className="w-full border-[#1f2937]" onClick={() => navigate('/dashboard/sessions')}>
              Lihat Semua Sesi <ExternalLink className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>

        {/* Finance Summary */}
        <Card className="lg:col-span-2 bg-[#0b0f14]/90 border-[#1f2937]">
          <CardHeader className="border-b border-[#1f2937]/50">
            <CardTitle className="text-sm text-white font-mono uppercase tracking-widest flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#00e5ff]" />
              Ringkasan Keuangan
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <Metric label="Pendapatan Parkir" value={loading ? '...' : formatCurrency(finance.pendapatan_parkir)} />
            <Metric label="Top-up Midtrans" value={loading ? '...' : formatCurrency(finance.total_top_up)} />
            <div className="p-3 rounded border border-[#1f2937]">
              <p className="text-xs text-[#888888]">Distribusi Sumber</p>
              {loading ? (
                <div className="h-2 mt-2 bg-[#1f2937] rounded-full animate-pulse" />
              ) : (
                <>
                  <div className="h-2 mt-2 rounded-full bg-[#1f2937] overflow-hidden flex">
                    <div className="bg-[#00e5ff]" style={{ width: `${finance.pendapatan_parkir ? Math.round((finance.pendapatan_parkir / ((finance.pendapatan_parkir ?? 0) + (finance.total_top_up ?? 1))) * 100) : 50}%` }} />
                    <div className="bg-[#b026ff] flex-1" />
                  </div>
                  <p className="text-[11px] text-[#888888] mt-1">
                    {finance.pendapatan_parkir && finance.total_top_up
                      ? `${Math.round((finance.pendapatan_parkir / (finance.pendapatan_parkir + finance.total_top_up)) * 100)}% Parkir • ${Math.round((finance.total_top_up / (finance.pendapatan_parkir + finance.total_top_up)) * 100)}% Top-up`
                      : 'Belum ada transaksi hari ini'}
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* System Health (static, gerbang dari DB) */}
        <Card className="lg:col-span-3 bg-[#0b0f14]/90 border-[#1f2937]">
          <CardHeader className="border-b border-[#1f2937]/50">
            <CardTitle className="text-sm text-white font-mono uppercase tracking-widest flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#00e5ff]" />
              Status Sistem
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="space-y-2">
              {[
                { name: 'Backend API', status: error ? 'error' : 'online', latency: error ? 'N/A' : '—' },
                { name: 'Supabase DB', status: error ? 'error' : 'online', latency: '—' },
                { name: 'Auth Service', status: 'online', latency: '—' },
              ].map((item) => (
                <div key={item.name} className="flex justify-between items-center border border-[#1f2937] rounded px-2 py-1.5 text-xs">
                  <span className="text-[#c2c2c2]">{item.name}</span>
                  <span className={cn('font-mono', item.status === 'online' ? 'text-[#39ff14]' : 'text-[#ff073a]')}>
                    {item.status} {item.latency !== '—' && `• ${item.latency}`}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#1f2937] pt-3 space-y-2">
              <p className="text-xs text-[#888888] font-mono uppercase">Data Hari Ini</p>
              <div className="flex justify-between text-xs">
                <span className="text-white">Sesi Selesai</span>
                <span className="text-[#00e5ff] font-mono">{loading ? '-' : (sessions.selesai_hari_ini ?? 0)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white">Total Slot</span>
                <span className="text-[#00e5ff] font-mono">{loading ? '-' : (slots.total ?? 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="bg-[#0b0f14]/90 border-[#1f2937]">
        <CardHeader className="border-b border-[#1f2937]/50">
          <CardTitle className="text-sm text-white font-mono uppercase tracking-widest flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#39ff14]" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid md:grid-cols-2 xl:grid-cols-4 gap-3">
          <ActionButton icon={Server} label="Override Gerbang" onClick={() => navigate('/dashboard/gate')} />
          <ActionButton icon={Wrench} label="Set Slot Maintenance" onClick={() => navigate('/dashboard/slots')} />
          <ActionButton icon={Clock3} label="Pantau Sesi Parkir" onClick={() => navigate('/dashboard/sessions')} />
          <ActionButton icon={Users} label="Manajemen Pengguna" onClick={() => navigate('/dashboard/users')} />
          <ActionButton icon={DollarSign} label="Ringkasan Keuangan" onClick={() => navigate('/dashboard/finance')} />
          <ActionButton icon={TrendingUp} label="Lihat Laporan" onClick={() => navigate('/dashboard/laporan')} />
          <ActionButton icon={Cpu} label="Pengaturan Sistem" onClick={() => navigate('/dashboard/settings')} />
          <ActionButton icon={UserPlus} label="Kelola Akun Admin" onClick={() => navigate('/dashboard/akun')} />
          <ActionButton icon={FileDown} label="Export Laporan Harian" onClick={exportDailyReport} />
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCard({ title, value, hint, icon: Icon, tone }) {
  const toneClass = {
    lime: 'text-[#39ff14] bg-[#39ff14]/10 border-[#39ff14]/30',
    cyan: 'text-[#00e5ff] bg-[#00e5ff]/10 border-[#00e5ff]/30',
    purple: 'text-[#b026ff] bg-[#b026ff]/10 border-[#b026ff]/30',
    red: 'text-[#ff073a] bg-[#ff073a]/10 border-[#ff073a]/30',
    amber: 'text-[#f59e0b] bg-[#f59e0b]/10 border-[#f59e0b]/30'
  };

  return (
    <Card className="bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)]">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-mono tracking-wider text-[#888888]">{title}</CardTitle>
        <span className={cn('p-2 rounded-md border', toneClass[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-black text-white">{value}</p>
        <p className="text-xs font-mono mt-2 text-[#39ff14]">{hint}</p>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }) {
  return (
    <div className="p-3 rounded border border-[#1f2937]">
      <p className="text-xs text-[#888888]">{label}</p>
      <p className="text-sm text-white font-semibold">{value}</p>
    </div>
  );
}

function ActionButton({ icon: Icon, label, onClick }) {
  return (
    <Button variant="outline" className="justify-between border-[#1f2937] hover:bg-[#131c28]" onClick={onClick}>
      <span>{label}</span>
      <Icon className="w-4 h-4 text-[#00e5ff]" />
    </Button>
  );
}

function ActivityTerminal() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const offsetRef = React.useRef(0);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const data = await apiFetch(`/api/gates/logs?limit=5&offset=${offsetRef.current}`);
      if (Array.isArray(data)) {
        if (data.length < 5) setHasMore(false);
        setLogs(prev => {
          const newIds = new Set(data.map(d => d.log_id));
          const uniquePrev = prev.filter(p => !newIds.has(p.log_id));
          return [...uniquePrev, ...data];
        });
        offsetRef.current += data.length;
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMore();
  }, []);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight + 10) {
      loadMore();
    }
  };

  return (
    <Card className="lg:col-span-3 bg-[#0b0f14]/90 border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)]">
      <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
        <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest uppercase">
          <Terminal className="w-4 h-4 text-[#39ff14]" />
          Log Aktivitas Terminal
        </CardTitle>
      </CardHeader>
      <CardContent 
        className="divide-y divide-[#1f2937] px-0 py-1 max-h-[300px] overflow-y-auto"
        onScroll={handleScroll}
      >
        {logs.length === 0 && !loading ? (
          <p className="text-center text-xs text-[#888888] py-8 font-mono">Belum ada aktivitas gerbang</p>
        ) : (
          logs.map((log) => (
            <div key={log.log_id} className="px-4 py-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'w-7 h-7 rounded border flex items-center justify-center',
                    log.event_type === 'MASUK' ? 'border-[#39ff14]/30 bg-[#39ff14]/10' : 'border-[#ff073a]/30 bg-[#ff073a]/10'
                  )}
                >
                  {log.event_type === 'MASUK' ? (
                    <LogIn className="w-3 h-3 text-[#39ff14]" />
                  ) : (
                    <LogOut className="w-3 h-3 text-[#ff073a]" />
                  )}
                </span>
                <div>
                  <p className="text-sm text-white font-mono tracking-widest">{log.plate_number ?? 'MANUAL'}</p>
                  <p className="text-xs text-[#888888]">via {log.gates?.gate_name ?? '-'}</p>
                </div>
              </div>
              <p className="text-xs text-[#888888] font-mono">{formatTimeAgo(log.created_at)}</p>
            </div>
          ))
        )}
        {loading && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-[#888888]" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
