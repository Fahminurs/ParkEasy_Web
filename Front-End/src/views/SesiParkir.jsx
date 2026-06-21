import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Radar, Car, Clock, ShieldCheck, Activity, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApiQuery } from '@/hooks/useApiQuery';

const columns = [
  {
    accessorKey: "plate",
    header: "Plat Nomor",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 border border-[#00e5ff]/30 flex items-center justify-center">
          <Car className="w-4 h-4 text-[#00e5ff]" />
        </div>
        <div className="font-bold text-white font-mono tracking-widest text-[15px]">{row.getValue("plate")}</div>
      </div>
    ),
  },
  {
    accessorKey: "entryTime",
    header: "Waktu Masuk",
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-[#888888] font-mono">
        <Clock className="w-3 h-3 text-[#00e5ff]" />
        {row.getValue("entryTime")}
      </div>
    ),
  },
  {
    accessorKey: "duration",
    header: "Durasi",
    cell: ({ row }) => (
      <div className="font-mono text-white tracking-widest">
        {row.getValue("duration")}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status");
      const isParked = status === 'PARKIR';
      
      return (
        <Badge 
          variant="outline" 
          className={cn(
            "font-mono tracking-widest uppercase border border-transparent shadow-[0_0_10px_rgba(0,0,0,0.5)]",
            isParked 
              ? "bg-[#39ff14]/10 text-[#39ff14] border-[#39ff14]/50 shadow-[0_0_15px_rgba(57,255,20,0.2)]" 
              : status === 'SELESAI'
              ? "bg-[#00e5ff]/10 text-[#00e5ff] border-[#00e5ff]/50"
              : "bg-[#ff073a]/10 text-[#ff073a] border-[#ff073a]/50 shadow-[0_0_15px_rgba(255,7,58,0.2)]"
          )}
        >
          {isParked ? <ShieldCheck className="w-3 h-3 mr-1" /> : <Activity className="w-3 h-3 mr-1" />}
          {status}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "Foto Deteksi",
    cell: ({ row }) => {
      const data = row.original;
      const hasPhoto = data.photoInCrop || data.photoOutCrop;
      
      if (!hasPhoto) return <span className="text-[#888888] text-sm italic">Tidak ada</span>;
      
      return (
        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('open-photo-modal', { detail: data }))}
          className="px-3 py-1 bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 rounded hover:bg-[#00e5ff]/20 transition-colors text-xs font-mono uppercase tracking-widest"
        >
          Lihat Foto
        </button>
      );
    },
  },
];

function PhotoModal({ data, onClose }) {
  if (!data) return null;
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8080";
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#0b0f14] border border-[#1f2937] rounded-xl overflow-hidden shadow-[0_0_50px_rgba(0,229,255,0.15)] max-w-4xl w-full">
        <div className="p-4 border-b border-[#1f2937] flex justify-between items-center bg-[#131c28]">
          <h3 className="text-white font-mono uppercase tracking-widest flex items-center gap-2">
            <Car className="w-5 h-5 text-[#00e5ff]" />
            Data Visual: {data.plate}
          </h3>
          <button onClick={onClose} className="text-[#888888] hover:text-white">&times;</button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[80vh] space-y-8">
          {/* FOTO MASUK */}
          <div>
            <h4 className="text-[#00e5ff] font-mono text-sm tracking-widest mb-4 border-b border-[#1f2937] pb-2">GERBANG MASUK</h4>
            {data.photoInCrop ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#888888] uppercase tracking-widest">Crop Plat</p>
                  <img src={`${baseUrl}/Foto_Parkir_Deteksi/${data.photoInCrop}`} alt="Masuk Crop" className="w-full rounded border border-[#1f2937] object-contain bg-black h-48" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-[#888888] uppercase tracking-widest">Processing (Threshold)</p>
                  <img src={`${baseUrl}/Foto_Parkir_Deteksi/${data.photoInProcessed}`} alt="Masuk Processed" className="w-full rounded border border-[#1f2937] object-contain bg-black h-48" />
                </div>
              </div>
            ) : <p className="text-[#888888] text-sm italic">Tidak ada rekaman visual masuk.</p>}
          </div>

          {/* FOTO KELUAR */}
          <div>
            <h4 className="text-[#39ff14] font-mono text-sm tracking-widest mb-4 border-b border-[#1f2937] pb-2">GERBANG KELUAR</h4>
            {data.photoOutCrop ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#888888] uppercase tracking-widest">Crop Plat</p>
                  <img src={`${baseUrl}/Foto_Parkir_Deteksi/${data.photoOutCrop}`} alt="Keluar Crop" className="w-full rounded border border-[#1f2937] object-contain bg-black h-48" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-[#888888] uppercase tracking-widest">Processing (Threshold)</p>
                  <img src={`${baseUrl}/Foto_Parkir_Deteksi/${data.photoOutProcessed}`} alt="Keluar Processed" className="w-full rounded border border-[#1f2937] object-contain bg-black h-48" />
                </div>
              </div>
            ) : <p className="text-[#888888] text-sm italic">Tidak ada rekaman visual keluar.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SesiParkir() {
  const { data: apiResult, loading } = useApiQuery('/api/sessions/', { pollInterval: 5000 });
  const sessions = Array.isArray(apiResult?.data) ? apiResult.data : [];
  const [selectedPhoto, setSelectedPhoto] = React.useState(null);

  React.useEffect(() => {
    const handleOpen = (e) => setSelectedPhoto(e.detail);
    window.addEventListener('open-photo-modal', handleOpen);
    return () => window.removeEventListener('open-photo-modal', handleOpen);
  }, []);

  const aktifCount = sessions.filter(s => s.status === 'PARKIR').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Radar className="w-5 h-5 text-[#00e5ff] animate-[spin_3s_linear_infinite]" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Pemantauan Lalu Lintas Kendaraan</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
            SESI PARKIR
          </h1>
        </div>
        
        {/* Radar Telemetry */}
        <div className="flex gap-4 font-mono text-xs border border-[#1f2937] bg-[#0b0f14]/80 p-3 rounded-lg backdrop-blur-md">
          <div className="flex flex-col items-center px-4 border-r border-[#1f2937]">
            <span className="text-[#888888]">KENDARAAN AKTIF</span>
            <span className="text-[#00e5ff] font-bold text-lg">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : aktifCount}
            </span>
          </div>
          <div className="flex flex-col items-center px-4">
            <span className="text-[#888888]">TOTAL SESI</span>
            <span className="text-[#39ff14] font-bold text-lg">
              {loading ? '-' : sessions.length}
            </span>
          </div>
          <div className="flex flex-col items-center px-4">
            <span className="text-[#888888]">STATUS RADAR</span>
            <span className="text-[#39ff14] font-bold text-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#39ff14] animate-pulse shadow-[0_0_8px_rgba(57,255,20,1)]" /> ONLINE
            </span>
          </div>
        </div>
      </div>

      <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent opacity-50" />
        
        <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
          <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest uppercase">
            <Activity className="w-4 h-4 text-[#00e5ff]" />
            DATA SESI PARKIR (LIVE)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4 bg-[linear-gradient(rgba(0,229,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,229,255,0.02)_1px,transparent_1px)] bg-[size:20px_20px]">
            <div className="bg-black/60 border border-[#1f2937] rounded-xl overflow-hidden backdrop-blur-sm">
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#888888]" />
                  <span className="ml-3 text-[#888888] font-mono text-sm">Memuat data sesi...</span>
                </div>
              ) : (
                <DataTable 
                  columns={columns} 
                  data={sessions} 
                  searchKey="plate" 
                  searchPlaceholder="Cari plat nomor..." 
                  exportFileName="sesi-parkir"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      <PhotoModal data={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
    </div>
  );
}
