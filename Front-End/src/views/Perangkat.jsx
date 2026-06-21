import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { useGateSocket } from '@/hooks/useGateSocket';
import { useToast } from '@/context/ToastContext';
import {
  Cpu, Wifi, WifiOff,
  Ruler, Monitor, Volume2, Cog, Grid3x3,
  Car, CarFront, Camera, Activity, ChevronRight,
  AlertCircle, Zap, Gauge, PlugZap, ServerCrash, ShieldAlert, RotateCcw
} from 'lucide-react';

// ─────────────────────────────────────────
//  Sensor initial state (sama persis dgn server)
// ─────────────────────────────────────────
const SENSOR_ICONS = {
  hcsr04: Ruler,
  lcd:    Monitor,
  buzzer: Volume2,
  servo:  Cog,
  tca:    Grid3x3,
};

const INITIAL_SENSORS = {
  hcsr04: { id: 'hcsr04', label: 'HCSR04 / JARAK',   status: 'ok', units: [
    { name: 'Sensor Masuk',  value: '---', unit: 'cm', status: 'ok' },
    { name: 'Sensor Keluar', value: '---', unit: 'cm', status: 'ok' },
  ]},
  lcd: { id: 'lcd', label: 'LCD 2004', status: 'ok', units: [
    { name: 'LCD Masuk',  value: 'Siap', unit: '', status: 'ok' },
    { name: 'LCD Keluar', value: 'Siap', unit: '', status: 'ok' },
  ]},
  buzzer: { id: 'buzzer', label: 'Buzzer', status: 'ok', units: [
    { name: 'Buzzer Masuk',  value: 'Aktif', unit: '', status: 'ok' },
    { name: 'Buzzer Keluar', value: 'Aktif', unit: '', status: 'ok' },
  ]},
  servo: { id: 'servo', label: 'SERVO / PALANG', status: 'ok', units: [
    { name: 'Servo Masuk',  value: 'Tutup', unit: '', status: 'ok' },
    { name: 'Servo Keluar', value: 'Tutup', unit: '', status: 'ok' },
  ]},
  tca: { id: 'tca', label: 'TCA9548A / SLOT PARKIR', status: 'ok', units: [
    { name: 'VL53L1X — Slot A1', value: 'Terhubung', unit: '', status: 'ok' },
    { name: 'VL53L1X — Slot A2', value: 'Terhubung', unit: '', status: 'ok' },
    { name: 'VL53L1X — Slot B1', value: 'Terhubung', unit: '', status: 'ok' },
  ]},
};

const PARKING_LOCATION_ID = import.meta.env.VITE_PARKING_LOCATION_ID || '1835b728-7640-46fe-9e57-96e7511fafd3';
const GATE_ID_MASUK = import.meta.env.VITE_GATE_ID_MASUK || '8153d381-69ef-41ca-abf4-d4c4365f36d1';
const GATE_ID_KELUAR = import.meta.env.VITE_GATE_ID_KELUAR || 'aa1609e8-f3a8-4f51-9bbd-56cd5a2e2d33';
const GATE_SERVER_URL = import.meta.env.VITE_GATE_SERVER_URL || 'http://localhost:8765';

const normalizePlate = (value) => {
  const clean = (value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = clean.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{1,3})$/);
  if (!match) return clean;
  return `${match[1]} ${match[2]} ${match[3]}`;
};

// ─────────────────────────────────────────
//  Status helpers
// ─────────────────────────────────────────
const statusStyle = (status) => {
  switch (status) {
    case 'ok':    return { dot: 'bg-[#39ff14] shadow-[0_0_8px_rgba(57,255,20,0.8)]',  text: 'text-[#39ff14]',  border: 'border-[#39ff14]/30', bg: 'bg-[#39ff14]/5' };
    case 'warn':  return { dot: 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]', text: 'text-yellow-400', border: 'border-yellow-400/30', bg: 'bg-yellow-400/5' };
    case 'error': return { dot: 'bg-[#ff073a] shadow-[0_0_8px_rgba(255,7,58,0.8)]',   text: 'text-[#ff073a]',  border: 'border-[#ff073a]/30', bg: 'bg-[#ff073a]/5' };
    default:      return { dot: 'bg-gray-500', text: 'text-gray-400', border: 'border-gray-700', bg: 'bg-gray-900/30' };
  }
};

const logLevelStyle = (level) => {
  switch (level) {
    case 'ok':    return 'text-[#39ff14]';
    case 'error': return 'text-[#ff073a]';
    case 'warn':  return 'text-yellow-400';
    case 'uart':  return 'text-[#b026ff]';
    default:      return 'text-[#888]';
  }
};

// ─────────────────────────────────────────
//  Sensor Card
// ─────────────────────────────────────────
function SensorCard({ sensor, onClick }) {
  const Icon = SENSOR_ICONS[sensor.id] || Cpu;
  const sty  = statusStyle(sensor.status);
  const hasError = sensor.units.some(u => u.status !== 'ok');

  return (
    <button
      onClick={() => onClick(sensor)}
      className={cn(
        'relative flex flex-col gap-3 p-4 rounded-2xl border transition-all duration-300 text-left w-full',
        'cursor-pointer hover:scale-[1.03] hover:shadow-lg',
        sty.bg, sty.border
      )}
    >
      {/* Badge error */}
      {hasError && (
        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#ff073a] border-2 border-[#0b0f14] flex items-center justify-center shadow-[0_0_8px_rgba(255,7,58,0.9)] z-10">
          <AlertCircle className="w-2.5 h-2.5 text-white" />
        </span>
      )}
      {/* Badge jumlah unit */}
      <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-[#00e5ff] border-2 border-[#0b0f14] flex items-center justify-center text-[8px] font-black text-black z-10">
        {sensor.units.length}
      </span>

      <div className="flex items-center justify-between">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center border', sty.border, sty.bg)}>
          <Icon className={cn('w-5 h-5', sty.text)} />
        </div>
        <div className={cn('flex items-center gap-1.5 text-[9px] font-mono font-bold tracking-widest uppercase', sty.text)}>
          <span className={cn('w-2 h-2 rounded-full animate-pulse', sty.dot)} />
          {sensor.status === 'ok' ? 'OK' : sensor.status === 'warn' ? 'WARN' : 'ERROR'}
        </div>
      </div>

      <div>
        <p className="text-[10px] text-[#888] font-mono tracking-widest uppercase">{sensor.label}</p>
        <div className="flex items-center gap-1 mt-1">
          <span className="text-xs text-[#00e5ff] font-mono">{sensor.units.length} sensor</span>
          <ChevronRight className="w-3 h-3 text-[#00e5ff]" />
        </div>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────
//  Sensor Modal (Real-time update)
// ─────────────────────────────────────────
function SensorModal({ sensors, modalSensorId, open, onClose }) {
  // Selalu ambil data sensor terbaru dari state utama
  const currentSensor = modalSensorId ? sensors[modalSensorId] : null;
  const sensor = currentSensor;

  if (!sensor) return null;
  const Icon = SENSOR_ICONS[sensor.id] || Cpu;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#1f2937] text-white shadow-[0_0_60px_rgba(0,229,255,0.15)] max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-white font-black tracking-widest uppercase font-mono">
            <div className="w-10 h-10 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/30 flex items-center justify-center">
              <Icon className="w-5 h-5 text-[#00e5ff]" />
            </div>
            {sensor.label}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          {sensor.units.map((unit, i) => {
            const sty = statusStyle(unit.status);
            return (
              <div key={i} className={cn('flex items-center justify-between p-4 rounded-xl border transition-all duration-300', sty.bg, sty.border)}>
                <div>
                  <p className="text-[10px] text-[#888] font-mono tracking-widest uppercase">{unit.name}</p>
                  <p className={cn('text-xl font-black font-mono mt-0.5', sty.text)}>
                    {unit.value} <span className="text-sm font-normal text-[#888]">{unit.unit}</span>
                  </p>
                </div>
                <div className={cn('flex items-center gap-1.5 text-[9px] font-mono font-bold tracking-widest uppercase', sty.text)}>
                  <span className={cn('w-2 h-2 rounded-full animate-pulse', sty.dot)} />
                  {unit.status === 'ok' ? 'AKTIF' : unit.status === 'warn' ? 'PERINGATAN' : 'ERROR'}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-[#555] font-mono text-center mt-4">
          Data diperbarui secara real-time dari ESP32 via gate_server
        </p>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────
//  Camera Feed (MJPEG)
// ─────────────────────────────────────────
function CameraFeed({ title, streamUrl, distance, connected }) {
  const streamIdentity = `${streamUrl}-${connected ? 'online' : 'offline'}`;
  const [failedStreamIdentity, setFailedStreamIdentity] = useState(null);
  const imgError = failedStreamIdentity === streamIdentity;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-video bg-[#050810] rounded-2xl border border-[#1f2937] overflow-hidden shadow-[inset_0_0_40px_rgba(0,0,0,0.8)]">

        {/* Grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:24px_24px]" />

        {connected && !imgError ? (
          <img
            src={streamUrl}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
            onError={() => setFailedStreamIdentity(streamIdentity)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-40">
            <Camera className="w-12 h-12 text-[#1f2937]" />
            <span className="text-[10px] text-[#555] font-mono tracking-widest">
              {connected ? 'STREAM TIDAK TERSEDIA' : 'MENUNGGU SERVER...'}
            </span>
          </div>
        )}

        {/* Scan line */}
        {connected && !imgError && (
          <div className="absolute left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#00e5ff]/30 to-transparent animate-[shimmer_4s_infinite] pointer-events-none z-10" />
        )}

        {/* REC badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm px-2 py-1 rounded-lg border border-[#ff073a]/40 z-20">
          <span className={cn('w-1.5 h-1.5 rounded-full', connected && !imgError ? 'bg-[#ff073a] animate-pulse shadow-[0_0_6px_rgba(255,7,58,1)]' : 'bg-gray-600')} />
          <span className="text-[9px] font-bold text-[#ff073a] tracking-widest font-mono">REC</span>
        </div>

        {/* Channel label */}
        <div className="absolute top-3 right-3 text-[9px] font-bold text-[#00e5ff] tracking-widest font-mono bg-[#00e5ff]/10 border border-[#00e5ff]/30 px-2 py-1 rounded-lg backdrop-blur-sm z-20">
          {title}
        </div>

        {/* Corner markers */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-white/10" />
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-white/10" />
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-white/10" />
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-white/10" />
      </div>

      {/* Distance */}
      <div className="flex items-center gap-2 px-1">
        <Gauge className="w-4 h-4 text-[#00e5ff] shrink-0" />
        <span className="text-xs text-[#888] font-mono">Jarak Kendaraan :</span>
        <span className={cn(
          'text-xs font-black font-mono',
          distance !== null && distance > 0 && distance <= 10 ? 'text-[#ff073a]' : 'text-[#00e5ff]'
        )}>
          {distance !== null ? `${distance} cm` : '--- cm'}
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────
//  Main Component
// ─────────────────────────────────────────
export function Perangkat() {
  const [sensors, setSensors]           = useState(INITIAL_SENSORS);
  const [modalSensor, setModalSensor]   = useState(null);
  const [vehicleStats, setVehicleStats] = useState({ masuk: 0, keluar: 0 });
  const [distanceMasuk, setDistanceMasuk]   = useState(null);
  const [distanceKeluar, setDistanceKeluar] = useState(null);
  const [logs, setLogs] = useState([]);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [emergencyKeyword, setEmergencyKeyword] = useState('');
  const [emergencyGate, setEmergencyGate] = useState('MASUK');
  const [emergencyPlate, setEmergencyPlate] = useState('');
  const [isEmergencySubmitting, setIsEmergencySubmitting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetKeyword, setResetKeyword] = useState('');
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);
  const [resetLoadingOpen, setResetLoadingOpen] = useState(false);
  const [resetProgress, setResetProgress] = useState(0);
  const [resetStatusText, setResetStatusText] = useState('Menyiapkan reset sistem...');
  const [resetAwaitReconnect, setResetAwaitReconnect] = useState(false);
  const [resetSawDisconnect, setResetSawDisconnect] = useState(false);
  const logRef = useRef(null);
  const { toast } = useToast();

  const addLog = useCallback((msg, level = 'info') => {
    const timeNow = new Date().toLocaleTimeString('id-ID', { hour12: false });
    setLogs(prev => [...prev.slice(-299), { time: timeNow, msg, level }]);
  }, []);

  const emergencyUnlocked = emergencyKeyword.trim().toLowerCase() === 'darurat';
  const resetUnlocked = resetKeyword.trim().toUpperCase() === 'RESET';

  // ── WebSocket handler ──
  const handleMessage = useCallback((data) => {
    switch (data.type) {
      case 'log':
        setLogs(prev => [...prev.slice(-299), {
          time:  data.time  || '--:--:--',
          msg:   data.msg   || '',
          level: data.level || 'info',
        }]);
        break;
      case 'hcsr04':
        setDistanceMasuk(data.masuk ?? null);
        setDistanceKeluar(data.keluar ?? null);
        break;
      case 'sensors':
        // Hanya update status & units — pertahankan id, label, icon dari INITIAL_SENSORS
        // Batasi units dari server sesuai jumlah yang ada di INITIAL_SENSORS (guard stale data)
        setSensors(prev => {
          const updated = { ...prev };
          Object.entries(data.data).forEach(([key, val]) => {
            if (updated[key]) {
              const expectedCount = INITIAL_SENSORS[key]?.units?.length ?? val.units.length;
              updated[key] = {
                ...updated[key],        // pertahankan id, label
                status: val.status,
                units:  val.units.slice(0, expectedCount),
              };
            }
          });
          return updated;
        });
        break;
      case 'stats_refresh':
        fetchStats();
        break;
      default:
        break;
    }
  }, []);

  const { connected, streamMasukUrl, streamKeluarUrl } = useGateSocket({ onMessage: handleMessage });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (connected) {
        addLog('Terhubung ke gate_server.', 'ok');
      } else {
        addLog('Menunggu koneksi ke gate_server...', 'warn');
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [connected, addLog]);
  // ── Fetch vehicle stats harian ──
  async function fetchStats() {
    try {
      const now = new Date();
      const today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const tomorrow = tomorrowDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

      const startAt = `${today}T00:00:00+07:00`;
      const endAt = `${tomorrow}T00:00:00+07:00`;

      const { count: masukCount } = await supabase
        .from('parking_sessions')
        .select('session_id', { count: 'exact', head: true })
        .gte('entry_time', startAt)
        .lt('entry_time', endAt);

      const { count: keluarCount } = await supabase
        .from('parking_sessions')
        .select('session_id', { count: 'exact', head: true })
        .eq('status', 'selesai')
        .gte('exit_time', startAt)
        .lt('exit_time', endAt);

      setVehicleStats({ masuk: masukCount ?? 0, keluar: keluarCount ?? 0 });
    } catch (e) {
      console.error('Gagal ambil stats:', e);
    }
  }

  useEffect(() => {
    fetchStats();
    const iv = setInterval(fetchStats, 30000);
    return () => clearInterval(iv);
  }, []);

  // ── Auto-scroll log ──
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  const resetEmergencyForm = () => {
    setEmergencyKeyword('');
    setEmergencyPlate('');
    setEmergencyGate('MASUK');
  };

  const resetResetForm = () => {
    setResetKeyword('');
  };

  const handleEmergencyModalChange = (open) => {
    setEmergencyModalOpen(open);
    if (!open && !isEmergencySubmitting) {
      resetEmergencyForm();
    }
  };

  const handleResetModalChange = (open) => {
    setResetModalOpen(open);
    if (!open && !isResetSubmitting) {
      resetResetForm();
    }
  };

  useEffect(() => {
    if (!resetLoadingOpen) return undefined;

    const timer = window.setInterval(() => {
      setResetProgress((prev) => {
        let target = 18;

        if (resetAwaitReconnect) {
          if (!resetSawDisconnect) {
            target = 42;
          } else if (connected) {
            target = 100;
          } else {
            target = 88;
          }
        } else {
          target = 100;
        }

        if (prev >= target) return prev;
        const increment = target >= 100 ? 4 : 2;
        return Math.min(prev + increment, target);
      });
    }, 180);

    return () => window.clearInterval(timer);
  }, [connected, resetAwaitReconnect, resetLoadingOpen, resetSawDisconnect]);

  useEffect(() => {
    if (!resetLoadingOpen || !resetAwaitReconnect) return;

    if (!resetSawDisconnect && !connected) {
      setResetSawDisconnect(true);
      setResetStatusText('Koneksi ke gate server terputus. Sedang memulai ulang layanan Laptop...');
      addLog('[RESET] Koneksi terputus, gate server sedang restart.', 'warn');
      return;
    }

    if (resetSawDisconnect && connected) {
      setResetAwaitReconnect(false);
      setResetStatusText('Sistem kembali online. Menyelesaikan inisialisasi perangkat...');
      addLog('[RESET] Gate server kembali online setelah restart.', 'ok');
    }
  }, [addLog, connected, resetAwaitReconnect, resetLoadingOpen, resetSawDisconnect]);

  useEffect(() => {
    if (!resetLoadingOpen || resetProgress < 100) return undefined;

    const timer = window.setTimeout(() => {
      setResetLoadingOpen(false);
      setResetProgress(0);
      setResetStatusText('Menyiapkan reset sistem...');
      setResetAwaitReconnect(false);
      setResetSawDisconnect(false);
      toast({
        type: 'success',
        title: 'Reset sistem selesai',
        message: 'ESP32 dan layanan Laptop sudah berhasil dimulai ulang.',
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [resetLoadingOpen, resetProgress, toast]);

  const handleSystemReset = async () => {
    if (!resetUnlocked) {
      toast({
        type: 'destructive',
        title: 'Konfirmasi reset gagal',
        message: 'Ketik RESET dengan benar untuk melanjutkan.',
      });
      return;
    }

    setIsResetSubmitting(true);

    try {
      const response = await fetch(`${GATE_SERVER_URL}/system/reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ keyword: 'RESET' }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.ok === false) {
        throw new Error(payload?.message || payload?.detail || 'Reset sistem gagal dijalankan.');
      }

      addLog('[RESET] Permintaan reset ESP32 dan Laptop dikirim.', 'warn');
      setResetModalOpen(false);
      setResetKeyword('');
      setResetLoadingOpen(true);
      setResetProgress(8);
      setResetStatusText('Mengirim perintah reset ke ESP32...');
      setResetAwaitReconnect(true);
      setResetSawDisconnect(!connected);
    } catch (error) {
      toast({
        type: 'destructive',
        title: 'Reset sistem gagal',
        message: error?.message || 'Terjadi kesalahan saat mengirim perintah reset.',
      });
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleEmergencySubmit = async (e) => {
    e.preventDefault();

    const triggerManualGate = async (gate, plate) => {
      const response = await fetch(`${GATE_SERVER_URL}/manual/open`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ gate, plate }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.ok === false) {
        throw new Error(payload?.detail || payload?.message || 'Gate server gagal membuka servo.');
      }

      return payload;
    };

    if (!emergencyUnlocked) {
      toast({
        type: 'destructive',
        title: 'Akses darurat terkunci',
        message: 'Ketik "darurat" terlebih dahulu untuk membuka input plat nomor.',
      });
      return;
    }

    const normalizedPlate = normalizePlate(emergencyPlate);
    if (!normalizedPlate) {
      toast({
        type: 'destructive',
        title: 'Plat nomor wajib diisi',
        message: 'Masukkan plat nomor kendaraan untuk proses darurat.',
      });
      return;
    }

    setIsEmergencySubmitting(true);

    try {
      const { data: vehicle, error: vehicleError } = await supabase
        .from('vehicles')
        .select('vehicle_id, user_id, plate_number, vehicle_name')
        .eq('plate_number', normalizedPlate)
        .limit(1)
        .maybeSingle();

      if (vehicleError) throw vehicleError;
      if (!vehicle) throw new Error(`Kendaraan ${normalizedPlate} belum terdaftar.`);

      const { data: latestSession, error: latestSessionError } = await supabase
        .from('parking_sessions')
        .select('session_id, status, entry_time, total_price')
        .eq('vehicle_id', vehicle.vehicle_id)
        .order('entry_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestSessionError) throw latestSessionError;

      if (emergencyGate === 'MASUK') {
        if (latestSession?.status === 'aktif') {
          throw new Error(`Kendaraan ${normalizedPlate} masih memiliki sesi parkir aktif.`);
        }

        const { data: createdSession, error: createSessionError } = await supabase
          .from('parking_sessions')
          .insert({
            vehicle_id: vehicle.vehicle_id,
            user_id: vehicle.user_id,
            location_id: PARKING_LOCATION_ID,
            status: 'aktif',
            entry_time: new Date().toISOString(),
            total_price: 0,
          })
          .select('session_id')
          .single();

        if (createSessionError) throw createSessionError;

        const { error: gateLogError } = await supabase
          .from('gate_logs')
          .insert({
            gate_id: GATE_ID_MASUK,
            session_id: createdSession.session_id,
            plate_number: normalizedPlate,
            event_type: 'MASUK',
          });

        if (gateLogError) throw gateLogError;

        try {
          await triggerManualGate('MASUK', normalizedPlate);
        } catch (gateError) {
          await supabase.from('gate_logs').delete().eq('session_id', createdSession.session_id).eq('gate_id', GATE_ID_MASUK).eq('event_type', 'MASUK');
          await supabase.from('parking_sessions').delete().eq('session_id', createdSession.session_id);
          throw gateError;
        }

        addLog(`[DARURAT] Gerbang masuk dibuka manual untuk ${normalizedPlate}.`, 'warn');
      } else {
        if (!latestSession) {
          throw new Error(`Kendaraan ${normalizedPlate} belum memiliki sesi parkir.`);
        }

        if (latestSession.status !== 'selesai') {
          throw new Error(`Kendaraan ${normalizedPlate} belum memenuhi syarat keluar.`);
        }

        const { data: existingExitLog, error: existingExitLogError } = await supabase
          .from('gate_logs')
          .select('log_id')
          .eq('session_id', latestSession.session_id)
          .eq('gate_id', GATE_ID_KELUAR)
          .eq('event_type', 'KELUAR')
          .limit(1)
          .maybeSingle();

        if (existingExitLogError) throw existingExitLogError;
        if (existingExitLog) {
          throw new Error(`Log keluar untuk ${normalizedPlate} sudah pernah dicatat.`);
        }

        const { error: gateLogError } = await supabase
          .from('gate_logs')
          .insert({
            gate_id: GATE_ID_KELUAR,
            session_id: latestSession.session_id,
            plate_number: normalizedPlate,
            event_type: 'KELUAR',
          });

        if (gateLogError) throw gateLogError;

        try {
          await triggerManualGate('KELUAR', normalizedPlate);
        } catch (gateError) {
          await supabase.from('gate_logs').delete().eq('session_id', latestSession.session_id).eq('gate_id', GATE_ID_KELUAR).eq('event_type', 'KELUAR');
          throw gateError;
        }

        addLog(`[DARURAT] Gerbang keluar dibuka manual untuk ${normalizedPlate}.`, 'warn');
      }

      await fetchStats();
      toast({
        type: 'success',
        title: 'Proses darurat berhasil',
        message: `${normalizedPlate} berhasil diproses untuk gerbang ${emergencyGate.toLowerCase()}.`,
      });
      resetEmergencyForm();
      setEmergencyModalOpen(false);
    } catch (error) {
      const message = error?.message || 'Terjadi kesalahan saat memproses fitur darurat.';
      addLog(`[DARURAT] ${message}`, 'error');
      toast({
        type: 'destructive',
        title: 'Proses darurat gagal',
        message,
      });
    } finally {
      setIsEmergencySubmitting(false);
    }
  };

  const sensorList  = Object.values(sensors);
  const anyError    = sensorList.some(s => s.units.some(u => u.status !== 'ok'));

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-4 h-4 text-[#00e5ff] animate-pulse" />
            <h2 className="text-xs font-mono text-[#00e5ff] tracking-widest uppercase">Monitoring Perangkat</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.15)]">
            PERANGKAT
          </h1>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => setResetModalOpen(true)}
            disabled={isResetSubmitting || resetLoadingOpen}
            className="bg-[#ffb703]/10 border border-[#ffb703]/30 text-[#ffb703] hover:bg-[#ffb703]/20 font-mono tracking-widest"
          >
            <RotateCcw className={cn('w-4 h-4 mr-2', resetLoadingOpen && 'animate-spin')} />
            RESET SISTEM
          </Button>

          {/* WebSocket status */}
          <div className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-mono font-bold tracking-widest',
            connected
              ? 'bg-[#39ff14]/5 border-[#39ff14]/30 text-[#39ff14]'
              : 'bg-[#ff073a]/5 border-[#ff073a]/30 text-[#ff073a]'
          )}>
            {connected
              ? <><PlugZap className="w-4 h-4" /> SERVER ONLINE</>
              : <><ServerCrash className="w-4 h-4" /> SERVER OFFLINE</>
            }
          </div>

          {/* System status */}
          <div className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl border',
            anyError ? 'bg-[#ff073a]/5 border-[#ff073a]/30' : 'bg-[#39ff14]/5 border-[#39ff14]/30'
          )}>
            {anyError
              ? <WifiOff className="w-4 h-4 text-[#ff073a]" />
              : <Wifi className="w-4 h-4 text-[#39ff14]" />
            }
            <span className={cn('text-xs font-black font-mono tracking-widest', anyError ? 'text-[#ff073a]' : 'text-[#39ff14]')}>
              {anyError ? 'ADA GANGGUAN' : 'SEMUA NORMAL'}
            </span>
          </div>
        </div>
      </div>

      {/* ── SECTION 1: Sensor Cards ── */}
      <div>
        <p className="text-[10px] font-mono text-[#555] tracking-widest uppercase mb-3 flex items-center gap-2">
          <Zap className="w-3 h-3" /> Status Sensor
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {sensorList.map(s => (
            <SensorCard key={s.id} sensor={s} onClick={(sensor) => setModalSensor(sensor.id)} />
          ))}
        </div>
      </div>

      {/* ── SECTION 2: Kendaraan Harian ── */}
      <div>
        <p className="text-[10px] font-mono text-[#555] tracking-widest uppercase mb-3 flex items-center gap-2">
          <Activity className="w-3 h-3" /> Informasi Kendaraan (Hari Ini)
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative flex items-center gap-4 p-5 rounded-2xl border border-[#39ff14]/20 bg-[#39ff14]/5 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#39ff14]/60 to-transparent" />
            <div className="w-12 h-12 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 flex items-center justify-center shrink-0">
              <CarFront className="w-6 h-6 text-[#39ff14]" />
            </div>
            <div>
              <p className="text-[10px] text-[#888] font-mono tracking-widest uppercase">Kendaraan Masuk</p>
              <p className="text-4xl font-black text-white font-mono mt-0.5">
                {vehicleStats.masuk}
                <span className="text-xs font-normal text-[#555] ml-2">unit</span>
              </p>
            </div>
          </div>
          <div className="relative flex items-center gap-4 p-5 rounded-2xl border border-[#00e5ff]/20 bg-[#00e5ff]/5 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff]/60 to-transparent" />
            <div className="w-12 h-12 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/30 flex items-center justify-center shrink-0">
              <Car className="w-6 h-6 text-[#00e5ff]" />
            </div>
            <div>
              <p className="text-[10px] text-[#888] font-mono tracking-widest uppercase">Kendaraan Keluar</p>
              <p className="text-4xl font-black text-white font-mono mt-0.5">
                {vehicleStats.keluar}
                <span className="text-xs font-normal text-[#555] ml-2">unit</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: Kamera + Jarak ── */}
      <div>
        <p className="text-[10px] font-mono text-[#555] tracking-widest uppercase mb-3 flex items-center gap-2">
          <Camera className="w-3 h-3" /> Kamera Gerbang
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#0b0f14]/80 border border-[#1f2937] rounded-2xl p-4">
            <p className="text-xs font-mono text-[#39ff14] tracking-widest uppercase mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#39ff14] animate-pulse shadow-[0_0_6px_rgba(57,255,20,1)]" />
              Kamera Masuk
            </p>
            <CameraFeed
              title="CAM-01 MASUK"
              streamUrl={streamMasukUrl}
              distance={distanceMasuk}
              connected={connected}
            />
          </div>
          <div className="bg-[#0b0f14]/80 border border-[#1f2937] rounded-2xl p-4">
            <p className="text-xs font-mono text-[#00e5ff] tracking-widest uppercase mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00e5ff] animate-pulse shadow-[0_0_6px_rgba(0,229,255,1)]" />
              Kamera Keluar
            </p>
            <CameraFeed
              title="CAM-02 KELUAR"
              streamUrl={streamKeluarUrl}
              distance={distanceKeluar}
              connected={connected}
            />
          </div>
        </div>
      </div>

      {/* Section 4: Darurat Manual */}
      <div>
        <p className="text-[10px] font-mono text-[#555] tracking-widest uppercase mb-3 flex items-center gap-2">
          <ShieldAlert className="w-3 h-3" /> Akses Darurat Gerbang
        </p>
        <div className="bg-[#0b0f14]/80 border border-[#3b0f19] rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm font-black text-white font-mono tracking-widest uppercase">Mode Darurat</p>
            <p className="text-xs text-[#888] mt-1 max-w-2xl">
              Buka form darurat dalam modal untuk memproses gerbang masuk atau keluar secara manual.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setEmergencyModalOpen(true)}
            className="bg-[#ff073a] text-white hover:bg-[#ff073a]/90 font-mono tracking-widest"
          >
            Buka Modal Darurat
          </Button>
        </div>
      </div>

      {/* ── SECTION 4: Log Aktivitas ── */}
      <div>
        <p className="text-[10px] font-mono text-[#555] tracking-widest uppercase mb-3 flex items-center gap-2">
          <Activity className="w-3 h-3" /> Log Aktivitas &amp; Sensor
          {connected && (
            <span className="ml-auto flex items-center gap-1 text-[#39ff14]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#39ff14] animate-pulse" />
              LIVE
            </span>
          )}
        </p>
        <div className="bg-[#050810] border border-[#1f2937] rounded-2xl overflow-hidden">
          {/* Terminal title bar */}
          <div className="flex items-center gap-2 px-4 py-2 border-b border-[#1f2937] bg-[#0b0f14]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff073a]" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#39ff14]" />
            <span className="ml-3 text-[10px] text-[#555] font-mono tracking-widest">
              SYSTEM LOG — {connected ? 'REAL TIME (WebSocket)' : 'MENUNGGU SERVER...'}
            </span>
          </div>
          <div
            ref={logRef}
            className="h-52 overflow-y-auto px-4 py-3 space-y-0.5 font-mono text-xs"
            style={{ scrollbarWidth: 'thin', scrollbarColor: '#1f2937 transparent' }}
          >
            {logs.map((log, i) => (
              <div key={i} className="flex gap-3 leading-5">
                <span className="text-[#555] shrink-0 select-none">[{log.time}]</span>
                <span className={logLevelStyle(log.level)}>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Sensor Modal ── */}
      <Dialog open={emergencyModalOpen} onOpenChange={handleEmergencyModalChange}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#3b0f19] text-white shadow-[0_0_60px_rgba(255,7,58,0.15)] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-white font-black tracking-widest uppercase font-mono">
              <div className="w-10 h-10 rounded-xl bg-[#ff073a]/10 border border-[#ff073a]/30 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-[#ff073a]" />
              </div>
              Mode Darurat Gerbang
            </DialogTitle>
          </DialogHeader>

          <div className={cn(
            'px-3 py-2 rounded-xl border text-[10px] font-mono font-bold tracking-[0.2em] uppercase w-fit',
            emergencyUnlocked
              ? 'bg-[#39ff14]/5 border-[#39ff14]/30 text-[#39ff14]'
              : 'bg-[#ff073a]/5 border-[#ff073a]/30 text-[#ff073a]'
          )}>
            {emergencyUnlocked ? 'akses terbuka' : 'akses terkunci'}
          </div>

          <p className="text-xs text-[#888]">
            Gunakan hanya ketika kendaraan memenuhi syarat tetapi gagal diproses otomatis. Ketik kata kunci
            <span className="text-[#ffb703] font-bold"> darurat </span>
            untuk membuka input plat nomor.
          </p>

          <form onSubmit={handleEmergencySubmit} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4">
              <div className="space-y-2">
                <label className="text-[10px] text-[#888] font-mono tracking-widest uppercase">Kode Aktivasi</label>
                <Input
                  value={emergencyKeyword}
                  onChange={(e) => setEmergencyKeyword(e.target.value)}
                  placeholder="ketik: darurat"
                  className="bg-black/40 border-white/10 text-white font-mono uppercase"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] text-[#888] font-mono tracking-widest uppercase">Plat Nomor Darurat</label>
                <Input
                  value={emergencyPlate}
                  onChange={(e) => setEmergencyPlate(e.target.value.toUpperCase())}
                  placeholder={emergencyUnlocked ? 'Contoh: B 1234 ABC' : 'Input aktif setelah kode darurat benar'}
                  disabled={!emergencyUnlocked || isEmergencySubmitting}
                  className="bg-black/40 border-white/10 text-white font-mono uppercase disabled:opacity-40"
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  onClick={() => setEmergencyGate('MASUK')}
                  disabled={isEmergencySubmitting}
                  className={cn(
                    'min-w-28 font-mono tracking-widest',
                    emergencyGate === 'MASUK'
                      ? 'bg-[#39ff14] text-black hover:bg-[#39ff14]/90'
                      : 'bg-[#13231c] text-[#39ff14] border border-[#39ff14]/30 hover:bg-[#13231c]/80'
                  )}
                >
                  Gerbang Masuk
                </Button>
                <Button
                  type="button"
                  onClick={() => setEmergencyGate('KELUAR')}
                  disabled={isEmergencySubmitting}
                  className={cn(
                    'min-w-28 font-mono tracking-widest',
                    emergencyGate === 'KELUAR'
                      ? 'bg-[#00e5ff] text-black hover:bg-[#00e5ff]/90'
                      : 'bg-[#071a20] text-[#00e5ff] border border-[#00e5ff]/30 hover:bg-[#071a20]/80'
                  )}
                >
                  Gerbang Keluar
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetEmergencyForm}
                  disabled={isEmergencySubmitting}
                  className="border-white/10 bg-transparent text-white hover:bg-white/5"
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  disabled={!emergencyUnlocked || !emergencyPlate.trim() || isEmergencySubmitting}
                  className="bg-[#ff073a] text-white hover:bg-[#ff073a]/90 font-mono tracking-widest"
                >
                  {isEmergencySubmitting ? 'Memproses...' : `Proses ${emergencyGate}`}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resetModalOpen} onOpenChange={handleResetModalChange}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#5a4300] text-white shadow-[0_0_60px_rgba(255,183,3,0.14)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-white font-black tracking-widest uppercase font-mono">
              <div className="w-10 h-10 rounded-xl bg-[#ffb703]/10 border border-[#ffb703]/30 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-[#ffb703]" />
              </div>
              Reset Sistem ParkEasy
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-xs text-[#888]">
              Tindakan ini akan merestart <span className="text-[#ffb703] font-bold">ESP32</span> dan
              layanan <span className="text-[#ffb703] font-bold">gate server di Laptop</span> secara bersamaan.
              Untuk konfirmasi, ketik:
            </p>

            <div className="inline-flex items-center px-3 py-2 rounded-xl bg-[#ffb703]/10 border border-[#ffb703]/30 text-[#ffb703] font-black font-mono tracking-[0.35em]">
              RESET
            </div>

            <div className="space-y-2">
              <label className="text-[10px] text-[#888] font-mono tracking-widest uppercase">Konfirmasi Reset</label>
              <Input
                value={resetKeyword}
                onChange={(e) => setResetKeyword(e.target.value.toUpperCase())}
                placeholder="Ketik RESET"
                disabled={isResetSubmitting}
                className="bg-black/40 border-white/10 text-white font-mono uppercase"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleResetModalChange(false)}
                disabled={isResetSubmitting}
                className="border-white/10 bg-transparent text-white hover:bg-white/5"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={handleSystemReset}
                disabled={!resetUnlocked || isResetSubmitting}
                className="bg-[#ffb703] text-black hover:bg-[#ffb703]/90 font-mono tracking-widest"
              >
                {isResetSubmitting ? 'Memulai...' : 'Reset Sekarang'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={resetLoadingOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#1f2937] text-white shadow-[0_0_60px_rgba(0,229,255,0.12)] max-w-lg [&>button]:hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-white font-black tracking-widest uppercase font-mono">
              <div className="w-10 h-10 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/30 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-[#00e5ff] animate-spin" />
              </div>
              Reset Sistem Berjalan
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-xs text-[#888]">
              Mohon tunggu. Sistem sedang merestart ESP32 dan layanan Laptop secara otomatis.
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono tracking-widest uppercase">
                <span className="text-[#00e5ff]">{resetStatusText}</span>
                <span className="text-white">{resetProgress}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-[#111827] border border-[#1f2937] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00e5ff] via-[#39ff14] to-[#ffb703] transition-all duration-200"
                  style={{ width: `${resetProgress}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono tracking-widest uppercase">
              <div className={cn('rounded-xl border px-3 py-2 text-center', resetProgress >= 15 ? 'border-[#00e5ff]/40 text-[#00e5ff] bg-[#00e5ff]/5' : 'border-white/10 text-[#666]')}>
                Kirim Reset
              </div>
              <div className={cn('rounded-xl border px-3 py-2 text-center', resetSawDisconnect ? 'border-yellow-400/40 text-yellow-400 bg-yellow-400/5' : 'border-white/10 text-[#666]')}>
                Restart Laptop
              </div>
              <div className={cn('rounded-xl border px-3 py-2 text-center', resetProgress >= 100 ? 'border-[#39ff14]/40 text-[#39ff14] bg-[#39ff14]/5' : 'border-white/10 text-[#666]')}>
                Online Lagi
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <SensorModal
        sensors={sensors}
        modalSensorId={modalSensor}
        open={!!modalSensor}
        onClose={() => setModalSensor(null)}
      />
    </div>
  );
}
