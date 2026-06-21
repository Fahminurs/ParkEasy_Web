import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Search, Bell, User, ShieldAlert, Cpu,
  CheckCheck, AlertTriangle, Info, CheckCircle, XCircle, X, Clock,
  Car, MapPin, UserCircle, ArrowRight, Loader2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ── Shared fetch helper ───────────────────────────────────────────────────────
const apiFetch = async (path, opts = {}) => {
  const token = localStorage.getItem('access_token');
  const res = await fetch(API_BASE_URL + path, {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...opts,
  });
  return res.json();
};

// ── Notification helpers ──────────────────────────────────────────────────────
function timeAgo(isoStr) {
  const diff = (Date.now() - new Date(isoStr).getTime()) / 1000;
  if (diff < 60)    return `${Math.floor(diff)}d yang lalu`;
  if (diff < 3600)  return `${Math.floor(diff / 60)} mnt lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hr lalu`;
}

const NOTIF_TYPE = {
  warning: { icon: AlertTriangle, color: '#f59e0b', bg: 'bg-[#f59e0b]/10', border: 'border-[#f59e0b]/20', dot: 'bg-[#f59e0b]', glow: 'shadow-[0_0_8px_rgba(245,158,11,0.5)]' },
  error:   { icon: XCircle,       color: '#ff073a', bg: 'bg-[#ff073a]/10', border: 'border-[#ff073a]/20', dot: 'bg-[#ff073a]', glow: 'shadow-[0_0_8px_rgba(255,7,58,0.5)]' },
  success: { icon: CheckCircle,   color: '#39ff14', bg: 'bg-[#39ff14]/10', border: 'border-[#39ff14]/20', dot: 'bg-[#39ff14]', glow: 'shadow-[0_0_8px_rgba(57,255,20,0.5)]' },
  info:    { icon: Info,          color: '#00e5ff', bg: 'bg-[#00e5ff]/10', border: 'border-[#00e5ff]/20', dot: 'bg-[#00e5ff]', glow: 'shadow-[0_0_8px_rgba(0,229,255,0.5)]' },
};

// ── Search config ─────────────────────────────────────────────────────────────
const CATEGORY_CFG = {
  'Sesi Parkir': { color: '#00e5ff', bg: 'bg-[#00e5ff]/10', border: 'border-[#00e5ff]/20', Icon: Car },
  'Pengguna':    { color: '#b026ff', bg: 'bg-[#b026ff]/10', border: 'border-[#b026ff]/20', Icon: UserCircle },
  'Kendaraan':   { color: '#f59e0b', bg: 'bg-[#f59e0b]/10', border: 'border-[#f59e0b]/20', Icon: Car },
  'Slot Parkir': { color: '#39ff14', bg: 'bg-[#39ff14]/10', border: 'border-[#39ff14]/20', Icon: MapPin },
};

const STATUS_BADGE = {
  aktif:     'text-[#39ff14] bg-[#39ff14]/10 border-[#39ff14]/30',
  selesai:   'text-[#888888] bg-[#888888]/10 border-[#888888]/30',
  batal:     'text-[#ff073a] bg-[#ff073a]/10 border-[#ff073a]/30',
  TERSEDIA:  'text-[#39ff14] bg-[#39ff14]/10 border-[#39ff14]/30',
  DITEMPATI: 'text-[#f59e0b] bg-[#f59e0b]/10 border-[#f59e0b]/30',
  PERBAIKAN: 'text-[#ff073a] bg-[#ff073a]/10 border-[#ff073a]/30',
  USER:      'text-[#00e5ff] bg-[#00e5ff]/10 border-[#00e5ff]/30',
  ADMIN:     'text-[#39ff14] bg-[#39ff14]/10 border-[#39ff14]/30',
  OPERATOR:  'text-[#f59e0b] bg-[#f59e0b]/10 border-[#f59e0b]/30',
};

// ── Search result item ────────────────────────────────────────────────────────
function SearchResultItem({ result, isHighlighted, onSelect }) {
  const cfg = CATEGORY_CFG[result.category] ?? CATEGORY_CFG['Slot Parkir'];
  const { Icon } = cfg;

  return (
    <div
      onMouseDown={(e) => { e.preventDefault(); onSelect(result); }}
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all duration-150',
        isHighlighted ? 'bg-white/8' : 'hover:bg-white/5',
      )}
    >
      <div className={cn('shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border', cfg.bg, cfg.border)}>
        <Icon className="w-4 h-4" style={{ color: cfg.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-white truncate">{result.title}</p>
        <p className="text-[10px] text-[#666] truncate">{result.subtitle}</p>
      </div>
      {result.status && (
        <span className={cn('shrink-0 px-2 py-0.5 rounded text-[9px] font-bold font-mono border uppercase tracking-wider', STATUS_BADGE[result.status] ?? 'text-[#888] bg-[#888]/10 border-[#888]/30')}>
          {result.status}
        </span>
      )}
      <ArrowRight className="shrink-0 w-3.5 h-3.5 text-[#555]" />
    </div>
  );
}

// ── Advanced Search Component ─────────────────────────────────────────────────
function AdvancedSearch() {
  const navigate  = useNavigate();
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open,    setOpen]    = useState(false);
  const [hiIdx,   setHiIdx]   = useState(-1);
  const [dropPos, setDropPos] = useState({ top: 0, left: 0, width: 480 });

  const inputRef   = useRef(null);
  const wrapperRef = useRef(null);
  const debounce   = useRef(null);

  // Group results by category
  const grouped = results.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {});
  const flat = Object.values(grouped).flat();

  // Calculate fixed position of dropdown below the search bar
  const updateDropPos = useCallback(() => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    setDropPos({
      top:   rect.bottom + 8,
      left:  rect.left,
      width: Math.max(480, rect.width),
    });
  }, []);

  const doSearch = useCallback(async (q) => {
    if (q.length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true);
    try {
      const data = await apiFetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (data.success) setResults(data.results ?? []);
    } catch (e) {
      console.error('Search error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (e) => {
    const v = e.target.value;
    setQuery(v);
    setHiIdx(-1);
    updateDropPos();
    setOpen(true);
    clearTimeout(debounce.current);
    if (v.length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounce.current = setTimeout(() => doSearch(v), 300);
  };

  const handleFocus = () => {
    updateDropPos();
    if (query.length >= 2) setOpen(true);
  };

  const handleSelect = (result) => {
    navigate(result.navigate_to);
    setQuery('');
    setOpen(false);
    setResults([]);
  };

  const handleKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHiIdx((i) => Math.min(i + 1, flat.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setHiIdx((i) => Math.max(i - 1, -1)); }
    if (e.key === 'Enter' && hiIdx >= 0) handleSelect(flat[hiIdx]);
    if (e.key === 'Escape')    { setOpen(false); inputRef.current?.blur(); }
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Recompute position on scroll / resize
  useEffect(() => {
    window.addEventListener('resize', updateDropPos);
    return () => window.removeEventListener('resize', updateDropPos);
  }, [updateDropPos]);

  const showPanel = open && query.length >= 2;

  // ── Dropdown content (rendered via portal) ──────────────────────────────────
  const dropdown = showPanel
    ? createPortal(
        <div
          style={{
            position: 'fixed',
            top:   dropPos.top,
            left:  dropPos.left,
            width: dropPos.width,
            zIndex: 9999,
          }}
          className="bg-[#0b0f14] border border-[#1f2937] rounded-2xl shadow-[0_8px_60px_rgba(0,0,0,0.9)] overflow-hidden"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {loading && results.length === 0 ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 items-center animate-pulse">
                  <div className="w-8 h-8 rounded-lg bg-[#1f2937]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-[#1f2937] rounded w-32" />
                    <div className="h-2 bg-[#1f2937] rounded w-48" />
                  </div>
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center py-10 gap-2">
              <Search className="w-8 h-8 text-[#1f2937]" />
              <p className="text-xs text-[#555] font-mono">
                Tidak ada hasil untuk <span className="text-[#888]">"{query}"</span>
              </p>
            </div>
          ) : (
            <>
              {Object.entries(grouped).map(([category, items]) => {
                const cfg = CATEGORY_CFG[category];
                return (
                  <div key={category}>
                    <div className="flex items-center gap-2 px-4 pt-3 pb-1.5">
                      <div className="w-1 h-3 rounded-full" style={{ background: cfg?.color ?? '#888' }} />
                      <span className="text-[10px] font-black font-mono tracking-widest uppercase" style={{ color: cfg?.color ?? '#888' }}>
                        {category}
                      </span>
                      <span className="text-[9px] text-[#555] font-mono">{items.length} hasil</span>
                    </div>
                    {items.map((result) => {
                      const globalIdx = flat.indexOf(result);
                      return (
                        <SearchResultItem
                          key={result.id}
                          result={result}
                          isHighlighted={globalIdx === hiIdx}
                          onSelect={handleSelect}
                        />
                      );
                    })}
                  </div>
                );
              })}
              <div className="border-t border-[#1f2937] px-4 py-2 flex items-center justify-between">
                <span className="text-[9px] text-[#444] font-mono">{results.length} hasil ditemukan</span>
                <span className="text-[9px] text-[#444] font-mono">↑↓ navigasi · Enter pilih · Esc tutup</span>
              </div>
            </>
          )}
        </div>,
        document.body
      )
    : null;

  return (
    <div ref={wrapperRef} className="relative flex-1 max-w-md">
      {/* Input */}
      <div className="relative group/search">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
          {loading
            ? <Loader2 className="h-4 w-4 text-[#00e5ff] animate-spin" />
            : <Search className="h-4 w-4 text-[#888888] group-focus-within/search:text-[#00e5ff] transition-colors" />
          }
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder="Cari plat nomor, nama, slot..."
          className="w-full bg-[#131c28]/50 border border-[#1f2937] text-white pl-10 pr-8 h-10 rounded-lg text-sm transition-all duration-300 outline-none focus:ring-1 focus:ring-[#00e5ff]/50 focus:border-[#00e5ff]/50 focus:bg-[#00e5ff]/5 placeholder:text-[#555]"
        />
        {query && (
          <button
            onMouseDown={(e) => { e.preventDefault(); setQuery(''); setResults([]); setOpen(false); }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#555] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Portal dropdown */}
      {dropdown}
    </div>
  );
}

// ── Notification sub-components ───────────────────────────────────────────────
function NotifItem({ notif, onMarkRead }) {
  const cfg = NOTIF_TYPE[notif.type] ?? NOTIF_TYPE.info;
  const Icon = cfg.icon;

  return (
    <div
      className={cn(
        'group flex gap-3 px-4 py-3 border-b border-[#1f2937]/50 transition-all duration-200 cursor-pointer',
        notif.is_read ? 'bg-transparent hover:bg-white/3' : 'bg-white/5 hover:bg-white/10',
      )}
      onClick={() => !notif.is_read && onMarkRead(notif.notification_id)}
    >
      <div className={cn('shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border mt-0.5', cfg.bg, cfg.border)}>
        <Icon className="w-4 h-4" style={{ color: cfg.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn('text-xs font-bold leading-tight', notif.is_read ? 'text-[#888888]' : 'text-white')}>
            {notif.title}
          </p>
          {!notif.is_read && (
            <span className={cn('shrink-0 w-2 h-2 rounded-full mt-1', cfg.dot, cfg.glow)} />
          )}
        </div>
        {notif.message && (
          <p className="text-[10px] text-[#666] mt-0.5 leading-snug line-clamp-2">{notif.message}</p>
        )}
        <div className="flex items-center gap-1 mt-1.5">
          <Clock className="w-2.5 h-2.5 text-[#555]" />
          <span className="text-[9px] text-[#555] font-mono">{timeAgo(notif.created_at)}</span>
        </div>
      </div>
    </div>
  );
}

function NotifPanel({ notifs, unreadCount, loading, onMarkRead, onMarkAll, onClose }) {
  return (
    <div
      className="absolute right-0 top-full mt-3 w-80 bg-[#0b0f14] border border-[#1f2937] rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.8)] overflow-hidden z-50"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1f2937] bg-[#131c28]/60">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#00e5ff]" />
          <span className="text-sm font-black text-white font-mono tracking-widest uppercase">Notifikasi</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#ff073a] text-white text-[9px] font-bold font-mono shadow-[0_0_8px_rgba(255,7,58,0.6)]">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={onMarkAll} className="flex items-center gap-1 text-[10px] text-[#00e5ff] font-mono hover:text-white transition-colors">
              <CheckCheck className="w-3 h-3" />Baca semua
            </button>
          )}
          <button onClick={onClose} className="text-[#555] hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-[380px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-5 h-5 border-2 border-[#00e5ff]/30 border-t-[#00e5ff] rounded-full animate-spin" />
          </div>
        ) : notifs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <Bell className="w-8 h-8 text-[#1f2937]" />
            <p className="text-xs text-[#555] font-mono">Tidak ada notifikasi</p>
          </div>
        ) : (
          notifs.map((n) => <NotifItem key={n.notification_id} notif={n} onMarkRead={onMarkRead} />)
        )}
      </div>

      <div className="px-4 py-2 border-t border-[#1f2937] bg-[#131c28]/60">
        <p className="text-[9px] text-[#444] font-mono text-center tracking-wider">
          Hanya notifikasi penting yang ditampilkan
        </p>
      </div>
    </div>
  );
}

// ── Main Navbar ───────────────────────────────────────────────────────────────
export function Navbar() {
  const [panelOpen, setPanelOpen] = useState(false);
  const [notifs,    setNotifs]    = useState([]);
  const [unread,    setUnread]    = useState(0);
  const [loading,   setLoading]   = useState(false);
  const panelRef = useRef(null);

  const { isOperator, displayName, user } = useAuth();

  const fetchNotifs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await apiFetch('/api/notifications?limit=30');
      if (data.success) {
        setNotifs(data.notifications ?? []);
        setUnread(data.unread_count ?? 0);
      }
    } catch (e) {
      console.error('Notif fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifs();
    const id = setInterval(() => fetchNotifs(true), 30_000);
    return () => clearInterval(id);
  }, [fetchNotifs]);

  useEffect(() => {
    if (!panelOpen) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setPanelOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [panelOpen]);

  const handleMarkRead = async (id) => {
    setNotifs((prev) => prev.map((n) => n.notification_id === id ? { ...n, is_read: true } : n));
    setUnread((prev) => Math.max(0, prev - 1));
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
  };

  const handleMarkAll = async () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
  };

  return (
    <header className="h-16 bg-[#0b0f14]/80 backdrop-blur-md border-b border-[#1f2937]/50 flex items-center justify-between px-6 sticky top-0 z-40">

      {/* Left — Search (Admin) or Operator badge */}
      {isOperator ? (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/30">
            <ShieldAlert className="w-4 h-4 text-[#f59e0b]" />
            <span className="text-sm font-black text-[#f59e0b] font-mono tracking-widest uppercase">Operator</span>
          </div>
          <span className="text-[10px] text-[#555] font-mono">Akses terbatas · Gerbang, Slot, Sesi</span>
        </div>
      ) : (
        <AdvancedSearch />
      )}

      {/* Right — Tools & Profile */}
      <div className="flex items-center gap-4 ml-6">
        {/* Connection Status */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30">
          <Cpu className="w-3.5 h-3.5 text-[#39ff14] animate-pulse" />
          <span className="text-[10px] text-[#39ff14] font-mono font-bold tracking-widest">SERVER ONLINE</span>
        </div>

        <div className="h-6 w-[1px] bg-[#1f2937] mx-2" />

        {/* Notifications — hidden for OPERATOR */}
        {!isOperator && (
          <div className="relative" ref={panelRef}>
            <button
              onClick={() => { setPanelOpen((v) => !v); if (!panelOpen) fetchNotifs(); }}
              className={cn(
                'relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200',
                panelOpen ? 'bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30' : 'text-[#888888] hover:text-white hover:bg-white/5',
              )}
            >
              <Bell className={cn('w-5 h-5 transition-all', panelOpen && 'scale-110')} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff073a] text-white text-[9px] font-black font-mono flex items-center justify-center shadow-[0_0_10px_rgba(255,7,58,0.7)] border border-[#0b0f14] animate-pulse">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {panelOpen && (
              <NotifPanel
                notifs={notifs} unreadCount={unread} loading={loading}
                onMarkRead={handleMarkRead} onMarkAll={handleMarkAll}
                onClose={() => setPanelOpen(false)}
              />
            )}
          </div>
        )}

        {/* Profile */}
        <div className="flex items-center gap-3 pl-2 cursor-pointer group">
          <div className="flex flex-col items-end">
            <span className="text-sm font-bold text-white group-hover:text-[#00e5ff] transition-colors">{displayName}</span>
            <span className="text-[10px] font-mono tracking-widest" style={{ color: isOperator ? '#f59e0b' : '#888888' }}>
              {isOperator ? 'Operator' : 'Admin'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1f2937] to-black border flex items-center justify-center shadow-lg transition-colors overflow-hidden"
            style={{ borderColor: isOperator ? 'rgba(245,158,11,0.4)' : '#1f2937' }}
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 transition-colors" style={{ color: isOperator ? '#f59e0b' : '#888888' }} />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
