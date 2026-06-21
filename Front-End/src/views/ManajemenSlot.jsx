import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Car, Wrench, ShieldAlert, Zap, Activity, ScanLine, Info, Loader2, Plus, MapPin, Layers, CheckSquare, Square, Trash2, Edit, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApiQuery, apiFetch } from '@/hooks/useApiQuery';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';

export function ManajemenSlot() {
  const { isOperator } = useAuth();
  const { toast } = useToast();
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [saving, setSaving] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newSlotData, setNewSlotData] = useState({ slot_code: '' });
  const [addingSlot, setAddingSlot] = useState(false);
  const [selectedSlotIds, setSelectedSlotIds] = useState([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editSlotData, setEditSlotData] = useState({ slot_code: '' });
  const [deleting, setDeleting] = useState(false);
  const [editingSlot, setEditingSlot] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [operatorSlots, setOperatorSlots] = useState([]);
  const [operatorLoading, setOperatorLoading] = useState(false);

  const { data: apiResult, loading, error, refetch } = useApiQuery('/api/slots/', { pollInterval: 5000 });
  const { data: zonesResult } = useApiQuery('/api/slots/zones');
  const apiSlots = Array.isArray(apiResult?.data) ? apiResult.data : [];
  const zones = Array.isArray(zonesResult?.data) ? zonesResult.data : [];

  const fetchOperatorSlots = useCallback(async () => {
    if (!isOperator) return;

    setOperatorLoading(true);
    try {
      const accessToken = localStorage.getItem('access_token');
      const refreshToken = localStorage.getItem('refresh_token');

      if (accessToken && refreshToken) {
        await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
      }

      const { data, error: slotsError } = await supabase
        .from('parking_slots')
        .select('slot_id, slot_code, status, updated_at')
        .order('slot_code', { ascending: true });

      if (slotsError) throw slotsError;
      setOperatorSlots(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Gagal mengambil data slot operator:', err);
      toast({
        type: 'destructive',
        title: 'Gagal memuat data slot',
        message: err?.message || 'Data slot dari database tidak dapat dimuat untuk operator.',
      });
    } finally {
      setOperatorLoading(false);
    }
  }, [isOperator, toast]);

  useEffect(() => {
    if (!isOperator) return;

    fetchOperatorSlots();
    const interval = setInterval(fetchOperatorSlots, 5000);
    return () => clearInterval(interval);
  }, [fetchOperatorSlots, isOperator]);

  const slots = isOperator && operatorSlots.length > 0 ? operatorSlots : apiSlots;
  const effectiveLoading = isOperator ? (loading && operatorLoading) : loading;


  const handleSelectSlot = (e, id) => {
    e.stopPropagation();
    setSelectedSlotIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedSlotIds.length === normalizedSlots.length) {
      setSelectedSlotIds([]);
    } else {
      setSelectedSlotIds(normalizedSlots.map(s => s.slot_id));
    }
  };

  const triggerDeleteDialog = () => {
    const occupiedSelected = normalizedSlots.filter(s => selectedSlotIds.includes(s.slot_id) && s.status === 'DITEMPATI');
    if (occupiedSelected.length > 0) {
      toast({
        type: 'destructive',
        title: 'Gagal menghapus slot',
        message: 'Tidak bisa menghapus slot yang sedang DITEMPATI.',
      });
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteSelected = async () => {
    setDeleting(true);
    try {
      await apiFetch('/api/slots/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ slot_ids: selectedSlotIds })
      });
      setSelectedSlotIds([]);
      setIsDeleteDialogOpen(false);
      refetch();
      toast({
        type: 'success',
        title: 'Slot berhasil dihapus',
        message: 'Data slot terpilih sudah dihapus.',
      });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal menghapus slot', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const openEditDialog = () => {
    if (selectedSlotIds.length !== 1) return;
    const slotToEdit = normalizedSlots.find(s => s.slot_id === selectedSlotIds[0]);
    if (slotToEdit) {
      setEditSlotData({ slot_code: slotToEdit.id });
      setIsEditDialogOpen(true);
    }
  };

  const submitEditSlot = async (e) => {
    e.preventDefault();
    if (!editSlotData.slot_code) return;
    setEditingSlot(true);
    try {
      await apiFetch(`/api/slots/${selectedSlotIds[0]}`, {
        method: 'PATCH',
        body: JSON.stringify({ slot_code: editSlotData.slot_code })
      });
      setIsEditDialogOpen(false);
      setSelectedSlotIds([]);
      refetch();
      toast({
        type: 'success',
        title: 'Slot berhasil diperbarui',
        message: 'Kode slot berhasil diubah.',
      });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal mengedit slot', message: err.message });
    } finally {
      setEditingSlot(false);
    }
  };

  const toggleMaintenance = useCallback(async (slot) => {
    if (slot.status === 'DITEMPATI') return; // Can't change occupied slots
    const newStatus = slot.status === 'PERBAIKAN' ? 'TERSEDIA' : 'PERBAIKAN';
    setSaving(true);
    try {
      await apiFetch(`/api/slots/${slot.slot_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      refetch();
      // Update selectedSlot immediately for UX
      if (selectedSlot?.slot_id === slot.slot_id) {
        setSelectedSlot(prev => ({ ...prev, status: newStatus }));
      }
      toast({
        type: 'success',
        title: 'Status slot diperbarui',
        message: `Slot ${slot.id} sekarang ${newStatus}.`,
      });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal mengubah status slot', message: err.message });
    } finally {
      setSaving(false);
    }
  }, [selectedSlot, refetch, toast]);

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    if (!newSlotData.slot_code) {
      toast({ type: 'destructive', title: 'Data belum lengkap', message: 'Mohon isi semua field.' });
      return;
    }
    setAddingSlot(true);
    try {
      await apiFetch('/api/slots/', {
        method: 'POST',
        body: JSON.stringify(newSlotData),
      });
      setIsAddDialogOpen(false);
      setNewSlotData({ slot_code: '' });
      refetch();
      toast({
        type: 'success',
        title: 'Slot berhasil ditambahkan',
        message: `Slot ${newSlotData.slot_code} sudah masuk ke sistem.`,
      });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal menambah slot', message: err.message });
    } finally {
      setAddingSlot(false);
    }
  };

  // Normalize slot data from API
  const normalizedSlots = slots.map(s => ({
    slot_id: s.slot_id,
    id: s.slot_code,
    status: s.status, // TERSEDIA | DITEMPATI | PERBAIKAN
    plate: s.plate || '-',
    zone: s.parking_zones?.zone_name ?? '-',
  }));

  const occupiedCount = normalizedSlots.filter(s => s.status === 'DITEMPATI').length;
  const maintenanceCount = normalizedSlots.filter(s => s.status === 'PERBAIKAN').length;
  const emptyCount = normalizedSlots.length - occupiedCount - maintenanceCount;

  const isAddDuplicate = normalizedSlots.some(s => s.id.toLowerCase() === newSlotData.slot_code.toLowerCase().trim() && newSlotData.slot_code.trim() !== '');
  const isEditDuplicate = normalizedSlots.some(s => s.id.toLowerCase() === editSlotData.slot_code.toLowerCase().trim() && s.slot_id !== selectedSlotIds[0] && editSlotData.slot_code.trim() !== '');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ScanLine className="w-5 h-5 text-[#39ff14] animate-pulse" />
            <h2 className="text-sm font-mono text-[#39ff14] tracking-widest uppercase">Tampilan Slot Parkir</h2>
          </div>
          <div className="flex items-center gap-4">
            <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
              MANAJEMEN SLOT
            </h1>
            {!isOperator && (
              <>
                <Button 
                  onClick={handleSelectAll}
                  variant="outline"
                  className="border-[#1f2937] text-white hover:bg-white/5 flex items-center gap-2 font-mono text-xs tracking-tighter"
                >
                  {selectedSlotIds.length === normalizedSlots.length && normalizedSlots.length > 0 ? (
                    <><CheckSquare className="w-4 h-4 text-[#00e5ff]" /> BATAL PILIH</>
                  ) : (
                    <><Square className="w-4 h-4 text-[#888888]" /> PILIH SEMUA</>
                  )}
                </Button>
                <Button 
                  onClick={() => setIsAddDialogOpen(true)}
                  className="bg-[#39ff14]/10 hover:bg-[#39ff14]/20 text-[#39ff14] border border-[#39ff14]/50 rounded-lg flex items-center gap-2 font-mono text-xs tracking-tighter"
                >
                  <Plus className="w-4 h-4" /> TAMBAH SLOT
                </Button>
              </>
            )}
          </div>
        </div>
        
        {/* Telemetry Data */}
        <div className="flex gap-4 font-mono text-xs border border-[#1f2937] bg-[#0b0f14]/80 p-3 rounded-lg backdrop-blur-md">
          <div className="flex flex-col items-center px-4 border-r border-[#1f2937]">
            <span className="text-[#888888]">KAPASITAS</span>
            <span className="text-[#39ff14] font-bold text-lg">
              {effectiveLoading ? '-' : `${emptyCount}/${normalizedSlots.length}`}
            </span>
          </div>
          <div className="flex flex-col items-center px-4 border-r border-[#1f2937]">
            <span className="text-[#888888]">TERISI</span>
            <span className="text-[#ff073a] font-bold text-lg">{effectiveLoading ? '-' : occupiedCount}</span>
          </div>
          <div className="flex flex-col items-center px-4">
            <span className="text-[#888888]">PERBAIKAN</span>
            <span className="text-yellow-400 font-bold text-lg">{effectiveLoading ? '-' : maintenanceCount}</span>
          </div>
        </div>
      </div>

      <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#00e5ff]/50 to-transparent opacity-50" />
        
        <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest">
              <Activity className="w-4 h-4 text-[#00e5ff]" />
              PETA SLOT LANGSUNG (LIVE)
            </CardTitle>
            <div className="flex gap-6 text-xs font-mono font-semibold tracking-wider">
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm bg-[#39ff14]/20 border border-[#39ff14] shadow-[0_0_8px_rgba(57,255,20,0.8)] animate-pulse" /> TERSEDIA</div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm bg-[#ff073a]/20 border border-[#ff073a] shadow-[0_0_8px_rgba(255,7,58,0.8)]" /> DITEMPATI</div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm bg-yellow-500/20 border border-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.8)]" /> PERBAIKAN</div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-6 relative bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px]">

          {effectiveLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#888888]" />
              <span className="ml-3 text-[#888888] font-mono">Memuat data slot...</span>
            </div>
          ) : error && !isOperator ? (
            <div className="flex items-center justify-center py-20 px-6 text-center">
              <div>
                <p className="text-[#ff073a] font-mono text-sm">Gagal memuat data slot dari server.</p>
                <p className="text-[#888888] font-mono text-xs mt-2">{error.message}</p>
              </div>
            </div>
          ) : normalizedSlots.length === 0 ? (
            <div className="flex items-center justify-center py-20 px-6 text-center">
              <div>
                <p className="text-[#00e5ff] font-mono text-sm">Belum ada data slot yang tampil.</p>
                <p className="text-[#888888] font-mono text-xs mt-2">
                  {isOperator
                    ? 'Operator sedang membaca langsung data slot dari database.'
                    : 'Periksa data tabel parking_slots atau koneksi backend.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 relative z-20">
              {normalizedSlots.map((slot) => (
                <div 
                  key={slot.slot_id} 
                  onClick={() => setSelectedSlot(slot)}
                  className={cn(
                    "aspect-[3/4] rounded-lg border-2 flex flex-col items-center justify-center p-2 relative overflow-hidden group cursor-pointer transition-all duration-300",
                    "hover:scale-110 hover:z-30 hover:shadow-[0_0_30px_rgba(0,0,0,0.8)]",
                    slot.status === 'DITEMPATI' ? "border-[#ff073a]/40 bg-[#ff073a]/10 hover:border-[#ff073a] hover:bg-[#ff073a]/20" :
                    slot.status === 'PERBAIKAN' ? "border-yellow-500/40 bg-yellow-500/10 hover:border-yellow-500 hover:bg-yellow-500/20" :
                    "border-[#39ff14]/30 bg-[#39ff14]/5 hover:border-[#39ff14] hover:bg-[#39ff14]/10"
                  )}
                >
                  {/* ID Label */}
                  <span className={cn(
                    "absolute top-2 left-2 text-[10px] font-mono font-bold tracking-wider",
                    slot.status === 'DITEMPATI' ? "text-[#ff073a]" :
                    slot.status === 'PERBAIKAN' ? "text-yellow-500" :
                    "text-[#39ff14]"
                  )}>
                    [{slot.id}]
                  </span>

                  {/* Checkbox — hidden for OPERATOR */}
                  {!isOperator && (
                    <div 
                      className="absolute top-2 right-2 z-40"
                      onClick={(e) => handleSelectSlot(e, slot.slot_id)}
                    >
                      {selectedSlotIds.includes(slot.slot_id) ? (
                        <CheckSquare className="w-4 h-4 text-[#00e5ff] drop-shadow-[0_0_5px_rgba(0,229,255,0.8)]" />
                      ) : (
                        <Square className="w-4 h-4 text-[#888888]/50 hover:text-[#00e5ff] transition-colors" />
                      )}
                    </div>
                  )}

                  {/* Maintenance stripes background */}
                  {slot.status === 'PERBAIKAN' && (
                    <div className="absolute inset-0 opacity-10 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,#eab308_10px,#eab308_20px)]" />
                  )}

                  {/* Icon */}
                  {slot.status === 'DITEMPATI' ? (
                    <div className="relative">
                      <Car className="w-10 h-10 text-[#ff073a] drop-shadow-[0_0_8px_rgba(255,7,58,0.8)] transition-transform duration-500 group-hover:scale-110" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#ff073a] rounded-full blur-[10px] opacity-50 animate-pulse" />
                    </div>
                  ) : slot.status === 'PERBAIKAN' ? (
                    <Wrench className="w-8 h-8 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]" />
                  ) : (
                    <div className="w-8 h-8 border border-[#39ff14]/30 rounded-full flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-[#39ff14] rounded-full shadow-[0_0_10px_rgba(57,255,20,1)] animate-pulse" />
                    </div>
                  )}
                  
                  {/* Plate label if occupied */}
                  {slot.status === 'DITEMPATI' && slot.plate !== '-' && (
                    <div className="absolute bottom-2 left-0 w-full text-center">
                      <span className="text-[9px] font-mono font-bold text-white bg-black/60 px-1.5 py-0.5 rounded border border-[#ff073a]/30 inline-block truncate max-w-[90%]">
                        {slot.plate}
                      </span>
                    </div>
                  )}
                  
                  {/* Empty decorative corners */}
                  {slot.status === 'TERSEDIA' && (
                    <>
                      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#39ff14]/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#39ff14]/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Slot detail modal */}
      <Dialog open={!!selectedSlot} onOpenChange={(open) => !open && setSelectedSlot(null)}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#00e5ff]/30 text-white sm:max-w-[500px] shadow-[0_0_50px_rgba(0,229,255,0.2)] p-0 overflow-hidden">
          {selectedSlot && (
            <>
              {/* Modal Header */}
              <div className={cn(
                "p-4 border-b flex items-center gap-4",
                selectedSlot.status === 'TERSEDIA' ? "bg-[#39ff14]/10 border-[#39ff14]/30" : 
                selectedSlot.status === 'DITEMPATI' ? "bg-[#ff073a]/10 border-[#ff073a]/30" : 
                "bg-yellow-500/10 border-yellow-500/30"
              )}>
                <div className={cn(
                  "w-12 h-12 rounded-lg flex items-center justify-center border-2 shadow-[inset_0_0_15px_rgba(0,0,0,0.5)]",
                  selectedSlot.status === 'TERSEDIA' ? "border-[#39ff14] text-[#39ff14] shadow-[0_0_15px_rgba(57,255,20,0.4)]" : 
                  selectedSlot.status === 'DITEMPATI' ? "border-[#ff073a] text-[#ff073a] shadow-[0_0_15px_rgba(255,7,58,0.4)]" : 
                  "border-yellow-500 text-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.4)]"
                )}>
                  {selectedSlot.status === 'TERSEDIA' ? <Info className="w-6 h-6" /> : 
                   selectedSlot.status === 'DITEMPATI' ? <Car className="w-6 h-6" /> : 
                   <ShieldAlert className="w-6 h-6" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black font-mono tracking-widest uppercase">
                    SLOT {selectedSlot.id}
                  </DialogTitle>
                  <p className="text-xs text-[#888888] font-mono mt-1">Detail status dan kontrol slot</p>
                </div>
              </div>

              {/* Data Grid */}
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/50 rounded-xl p-4 border border-[#1f2937] relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#1f2937]" />
                    <div className="text-xs text-[#888888] mb-2 font-mono flex items-center gap-2">
                      <Zap className="w-3 h-3" /> Status
                    </div>
                    <div className={cn(
                      "font-black tracking-wider text-lg uppercase",
                      selectedSlot.status === 'TERSEDIA' ? "text-[#39ff14] drop-shadow-[0_0_5px_rgba(57,255,20,0.8)]" : 
                      selectedSlot.status === 'DITEMPATI' ? "text-[#ff073a] drop-shadow-[0_0_5px_rgba(255,7,58,0.8)]" : 
                      "text-yellow-500 drop-shadow-[0_0_5px_rgba(234,179,8,0.8)]"
                    )}>
                      {selectedSlot.status}
                    </div>
                  </div>
                  
                  <div className="bg-black/50 rounded-xl p-4 border border-[#1f2937] relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#1f2937]" />
                    <div className="text-xs text-[#888888] mb-2 font-mono flex items-center gap-2">
                      <ScanLine className="w-3 h-3" /> Plat Nomor
                    </div>
                    <div className="font-bold text-lg text-white font-mono">
                      {selectedSlot.status === 'DITEMPATI' ? selectedSlot.plate : '-'}
                    </div>
                  </div>

                  <div className="bg-black/50 rounded-xl p-4 border border-[#1f2937] relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#1f2937]" />
                    <div className="text-xs text-[#888888] mb-2 font-mono flex items-center gap-2">
                      <Info className="w-3 h-3" /> Kode Slot
                    </div>
                    <div className="font-bold text-lg text-white font-mono">
                      {selectedSlot.id}
                    </div>
                  </div>

                  <div className="bg-black/50 rounded-xl p-4 border border-[#1f2937] relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#1f2937]" />
                    <div className="text-xs text-[#888888] mb-2 font-mono flex items-center gap-2">
                      <Activity className="w-3 h-3" /> Zona
                    </div>
                    <div className="font-bold text-lg text-[#00e5ff] font-mono">
                      {selectedSlot.zone}
                    </div>
                  </div>
                </div>

                {/* Control Button */}
                {selectedSlot.status !== 'DITEMPATI' && (
                  <div className="mt-6">
                    <Button 
                      className={cn(
                        "w-full rounded-xl py-6 flex items-center justify-center gap-3 font-black tracking-widest text-lg transition-all duration-300 relative overflow-hidden group/btn border-2",
                        selectedSlot.status === 'TERSEDIA' 
                          ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 hover:bg-yellow-500/20 hover:border-yellow-500 hover:shadow-[0_0_20px_rgba(234,179,8,0.4)]"
                          : "bg-[#39ff14]/10 border-[#39ff14]/50 text-[#39ff14] hover:bg-[#39ff14]/20 hover:border-[#39ff14] hover:shadow-[0_0_20px_rgba(57,255,20,0.4)]"
                      )}
                      disabled={saving}
                      onClick={() => toggleMaintenance(selectedSlot)}
                    >
                      {saving ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Wrench className="w-5 h-5 relative z-10" />
                      )}
                      <span className="relative z-10 uppercase">
                        {saving ? 'Menyimpan...' : selectedSlot.status === 'TERSEDIA' ? 'Set ke Perbaikan' : 'Set ke Tersedia'}
                      </span>
                    </Button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-[#1f2937] flex justify-between items-center bg-[#131c28]/80">
                <span className="text-[10px] text-[#888888] font-mono">Waktu: {new Date().toLocaleTimeString('id-ID')}</span>
                <DialogClose asChild>
                  <Button variant="outline" className="bg-transparent border-[#1f2937] hover:bg-[#ff073a]/20 hover:text-[#ff073a] hover:border-[#ff073a]/50 text-white font-mono transition-colors">
                    TUTUP
                  </Button>
                </DialogClose>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Slot Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#39ff14]/30 text-white sm:max-w-[450px] shadow-[0_0_50px_rgba(57,255,20,0.1)] p-0 overflow-hidden">
          <div className="p-4 bg-[#39ff14]/10 border-b border-[#39ff14]/30 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center border-2 border-[#39ff14] text-[#39ff14] shadow-[0_0_15px_rgba(57,255,20,0.4)]">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-black font-mono tracking-widest uppercase">
                TAMBAH SLOT
              </DialogTitle>
              <p className="text-xs text-[#888888] font-mono mt-1">Daftarkan slot parkir baru ke sistem</p>
            </div>
          </div>

          <form onSubmit={handleCreateSlot} className="p-6 space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-mono text-[#888888] uppercase tracking-widest flex items-center gap-2">
                <Layers className="w-3 h-3 text-[#39ff14]" /> Kode Slot
              </label>
              <input 
                type="text" 
                placeholder="Contoh: A-05"
                required
                className={cn("w-full bg-black/50 border rounded-xl px-4 py-3 font-mono text-white focus:outline-none transition-colors", 
                  isAddDuplicate ? "border-[#ff073a] focus:border-[#ff073a]" : "border-[#1f2937] focus:border-[#39ff14]"
                )}
                value={newSlotData.slot_code}
                onChange={(e) => setNewSlotData({ ...newSlotData, slot_code: e.target.value })}
              />
              {isAddDuplicate && (
                <p className="text-[#ff073a] text-xs font-mono mt-1 flex items-center gap-1 animate-pulse">
                  <ShieldAlert className="w-3 h-3" /> Kode Slot Telah Terdaftar
                </p>
              )}
            </div>


            <div className="pt-4 flex gap-3">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="flex-1 bg-transparent border-[#1f2937] hover:bg-white/5 text-white font-mono uppercase tracking-widest text-xs py-6">
                  BATAL
                </Button>
              </DialogClose>
              <Button 
                type="submit" 
                disabled={addingSlot || isAddDuplicate}
                className="flex-2 bg-[#39ff14]/10 border border-[#39ff14]/50 hover:bg-[#39ff14]/20 text-[#39ff14] font-black tracking-widest uppercase text-xs py-6 shadow-[0_0_20px_rgba(57,255,20,0.1)] hover:shadow-[0_0_25px_rgba(57,255,20,0.2)] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
              >
                {addingSlot ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                SIMPAN SLOT
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Slot Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-yellow-500/30 text-white sm:max-w-[450px] shadow-[0_0_50px_rgba(234,179,8,0.1)] p-0 overflow-hidden">
          <div className="p-4 bg-yellow-500/10 border-b border-yellow-500/30 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center border-2 border-yellow-500 text-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.4)]">
              <Edit className="w-6 h-6" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-black font-mono tracking-widest uppercase text-yellow-500">
                EDIT SLOT
              </DialogTitle>
              <p className="text-xs text-[#888888] font-mono mt-1">Ubah kode slot yang dipilih</p>
            </div>
          </div>

          <form onSubmit={submitEditSlot} className="p-6 space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-mono text-[#888888] uppercase tracking-widest flex items-center gap-2">
                <Layers className="w-3 h-3 text-yellow-500" /> Kode Slot
              </label>
              <input 
                type="text" 
                placeholder="Contoh: A-05"
                required
                className={cn("w-full bg-black/50 border rounded-xl px-4 py-3 font-mono text-white focus:outline-none transition-colors",
                  isEditDuplicate ? "border-[#ff073a] focus:border-[#ff073a]" : "border-[#1f2937] focus:border-yellow-500"
                )}
                value={editSlotData.slot_code}
                onChange={(e) => setEditSlotData({ ...editSlotData, slot_code: e.target.value })}
              />
              {isEditDuplicate && (
                <p className="text-[#ff073a] text-xs font-mono mt-1 flex items-center gap-1 animate-pulse">
                  <ShieldAlert className="w-3 h-3" /> Kode Slot Telah Terdaftar
                </p>
              )}
            </div>

            <div className="pt-4 flex gap-3">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="flex-1 bg-transparent border-[#1f2937] hover:bg-white/5 text-white font-mono uppercase tracking-widest text-xs py-6">
                  BATAL
                </Button>
              </DialogClose>
              <Button 
                type="submit" 
                disabled={editingSlot || isEditDuplicate}
                className="flex-2 bg-yellow-500/10 border border-yellow-500/50 hover:bg-yellow-500/20 text-yellow-500 font-black tracking-widest uppercase text-xs py-6 shadow-[0_0_20px_rgba(234,179,8,0.1)] hover:shadow-[0_0_25px_rgba(234,179,8,0.2)] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
              >
                {editingSlot ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                SIMPAN PERUBAHAN
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#ff073a]/30 text-white sm:max-w-[450px] shadow-[0_0_50px_rgba(255,7,58,0.15)] p-0 overflow-hidden">
          <div className="p-4 bg-[#ff073a]/10 border-b border-[#ff073a]/30 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center border-2 border-[#ff073a] text-[#ff073a] shadow-[0_0_15px_rgba(255,7,58,0.4)]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-black font-mono tracking-widest uppercase text-[#ff073a]">
                KONFIRMASI HAPUS
              </DialogTitle>
              <p className="text-xs text-[#888888] font-mono mt-1">Tindakan ini tidak dapat dibatalkan</p>
            </div>
          </div>

          <div className="p-6 space-y-6 text-center font-mono">
            <Trash2 className="w-16 h-16 text-[#ff073a]/50 mx-auto animate-pulse" />
            <p className="text-[#888888]">
              Anda yakin ingin menghapus secara permanen <span className="text-white font-bold text-lg">{selectedSlotIds.length}</span> slot yang dipilih?
            </p>
            
            <div className="pt-2 flex gap-3">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="flex-1 bg-transparent border-[#1f2937] hover:bg-white/5 text-white font-mono uppercase tracking-widest text-xs py-6">
                  BATAL
                </Button>
              </DialogClose>
              <Button 
                onClick={confirmDeleteSelected}
                disabled={deleting}
                className="flex-1 bg-[#ff073a]/10 border border-[#ff073a]/50 hover:bg-[#ff073a]/20 text-[#ff073a] font-black tracking-widest uppercase text-xs py-6 shadow-[0_0_20px_rgba(255,7,58,0.1)] hover:shadow-[0_0_25px_rgba(255,7,58,0.2)] transition-all"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                YA, HAPUS
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Action Bar — hidden for OPERATOR */}
      {!isOperator && selectedSlotIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#0b0f14]/95 backdrop-blur-md border border-[#00e5ff]/30 p-3 rounded-2xl shadow-[0_0_30px_rgba(0,229,255,0.2)] flex items-center gap-4 z-50">
          <div className="text-white font-mono text-sm px-3 border-r border-[#1f2937]">
            <span className="text-[#00e5ff] font-bold">{selectedSlotIds.length}</span> terpilih
          </div>
          
          {selectedSlotIds.length === 1 && (
            <Button 
              onClick={openEditDialog}
              className="bg-transparent border border-yellow-500/50 text-yellow-500 hover:bg-yellow-500/10 gap-2 font-mono text-xs"
            >
              <Edit className="w-4 h-4" /> EDIT
            </Button>
          )}

          <Button 
            onClick={triggerDeleteDialog}
            disabled={deleting}
            className="bg-transparent border border-[#ff073a]/50 text-[#ff073a] hover:bg-[#ff073a]/10 gap-2 font-mono text-xs"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            HAPUS
          </Button>
        </div>
      )}
    </div>
  );
}
