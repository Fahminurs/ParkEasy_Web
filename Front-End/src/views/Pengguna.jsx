import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserCheck, UserX, Wallet, Eye, EyeOff, MoreHorizontal, ShieldAlert, KeyRound, Mail, Phone, Car, Activity, Zap, Database, Loader2 } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils';
import { useApiQuery, apiFetch } from '@/hooks/useApiQuery';
import { useToast } from '@/context/ToastContext';

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount ?? 0);
};

const UserDetailModal = ({ user, trigger }) => {
  const isAktif = user.status === 'AKTIF';
  const isZero = (user.wallet ?? 0) === 0;

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#39ff14]/30 text-white max-w-2xl shadow-[0_0_50px_rgba(57,255,20,0.15)] p-0 overflow-hidden">
        
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#39ff14] to-transparent" />
        
        <DialogHeader className="p-6 border-b border-[#1f2937] bg-[#131c28]/80 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#39ff14]/5 rounded-full blur-3xl" />
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-xl bg-[#13231c] flex items-center justify-center text-[#39ff14] font-black text-2xl border-2 border-[#39ff14]/50 shadow-[0_0_20px_rgba(57,255,20,0.3)] relative group">
                {getInitials(user.name)}
                <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-[#39ff14] border-2 border-[#0b0f14] shadow-[0_0_5px_rgba(57,255,20,1)] animate-pulse" />
              </div>
              <div>
                <DialogTitle className="text-2xl font-black tracking-wide">{user.name}</DialogTitle>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#1f2937] text-[#888888] border border-[#39ff14]/20">
                    {user.email}
                  </span>
                </div>
              </div>
            </div>
            
            <Badge 
              variant="outline" 
              className={cn(
                "border-2 font-black tracking-widest text-lg py-1.5 px-4 shadow-[inset_0_0_15px_rgba(0,0,0,0.5)]",
                isAktif ? "bg-[#39ff14]/10 text-[#39ff14] border-[#39ff14]/50" : "bg-[#ff073a]/10 text-[#ff073a] border-[#ff073a]/50"
              )}
            >
              {user.status}
            </Badge>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6 relative bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:20px_20px]">
          
          <div className="grid grid-cols-2 gap-4 relative z-10">
            <div className="bg-black/60 border border-[#1f2937] rounded-xl p-4 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#00e5ff] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-2 text-[#00e5ff] mb-2 text-xs font-mono tracking-widest uppercase">
                <Mail className="w-4 h-4" /> Alamat Surel
              </div>
              <div className="font-bold text-white text-sm break-all font-mono">{user.email}</div>
            </div>
            <div className="bg-black/60 border border-[#1f2937] rounded-xl p-4 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#b026ff] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-2 text-[#b026ff] mb-2 text-xs font-mono tracking-widest uppercase">
                <Phone className="w-4 h-4" /> Kontak
              </div>
              <div className="font-bold text-white text-sm font-mono tracking-wider">{user.phone || '-'}</div>
            </div>
            <div className="bg-black/60 border border-[#1f2937] rounded-xl p-4 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#39ff14] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-2 text-[#39ff14] mb-2 text-xs font-mono tracking-widest uppercase">
                <Wallet className="w-4 h-4" /> Saldo Dompet Digital
              </div>
              <div className={cn("font-black text-2xl tracking-tight drop-shadow-[0_0_5px_currentColor]", isZero ? "text-[#ff073a]" : "text-[#39ff14]")}>
                {formatCurrency(user.wallet)}
              </div>
            </div>
            <div className="bg-black/60 border border-[#1f2937] rounded-xl p-4 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500 opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-2 text-yellow-500 mb-2 text-xs font-mono tracking-widest uppercase">
                <Activity className="w-4 h-4" /> Total Sesi Parkir
              </div>
              <div className="font-black text-2xl tracking-tight text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">
                {user.sessions} <span className="text-sm font-normal text-[#888888]">Siklus</span>
              </div>
            </div>
          </div>

          {/* Plates Section */}
          {Array.isArray(user.plates) && user.plates.length > 0 && (
            <div className="bg-black/60 border border-[#1f2937] rounded-xl p-5 backdrop-blur-md relative z-10">
              <div className="flex items-center gap-2 text-[#00e5ff] mb-4 text-xs font-mono tracking-widest uppercase border-b border-[#1f2937] pb-2">
                <Car className="w-4 h-4" /> Armada Kendaraan Terdaftar
              </div>
              <div className="flex flex-wrap gap-3">
                {user.plates.map((plate, idx) => (
                  <div key={idx} className="bg-[#131c28] border border-[#00e5ff]/30 rounded-lg overflow-hidden group flex items-stretch">
                    <div className="bg-[#00e5ff]/20 px-2 py-1 flex items-center justify-center border-r border-[#00e5ff]/30">
                      <span className="text-[#00e5ff] text-[10px] font-black">{idx + 1}</span>
                    </div>
                    <div className="px-3 py-1.5 flex items-center justify-center font-mono font-bold text-white tracking-widest text-sm shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]">
                      {plate}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#1f2937] flex justify-between items-center bg-[#131c28]/80 relative z-10">
          <div className="flex items-center gap-2 text-[#888888] font-mono text-xs">
            <Zap className="w-3 h-3 text-yellow-500" /> Registrasi: <span className="text-white font-bold ml-1">{user.joined ? new Date(user.joined).toLocaleDateString('id-ID') : '-'}</span>
          </div>
          <DialogClose asChild>
            <Button variant="outline" className="bg-transparent border-[#ff073a]/50 text-[#ff073a] hover:bg-[#ff073a]/10 hover:text-[#ff073a] font-bold font-mono tracking-widest uppercase transition-all duration-300">
              Tutup Berkas
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const UserActions = ({ user, onRefresh, toast }) => {
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isFrozen = user.status === 'DIBEKUKAN';

  const handleFreeze = async () => {
    setLoading(true);
    try {
      await apiFetch(`/api/users/${user.user_id}/freeze`, {
        method: 'PATCH',
        body: JSON.stringify({ is_frozen: !isFrozen })
      });
      setFreezeOpen(false);
      onRefresh();
      toast({
        type: 'success',
        title: isFrozen ? 'Akun diaktifkan' : 'Akun dibekukan',
        message: `${user.name} berhasil diperbarui.`,
      });
    } catch (e) {
      toast({ type: 'destructive', title: 'Gagal memperbarui status', message: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!password) return;
    if (password.length < 6) {
      toast({ type: 'destructive', title: 'Password terlalu pendek', message: 'Password minimal 6 karakter.' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ type: 'destructive', title: 'Konfirmasi tidak cocok', message: 'Password dan konfirmasi password harus sama.' });
      return;
    }
    setLoading(true);
    try {
      await apiFetch(`/api/users/${user.user_id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ password })
      });
      setResetOpen(false);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      toast({ type: 'success', title: 'Password berhasil direset', message: `Password untuk ${user.name} sudah diperbarui.` });
    } catch (e) {
      toast({ type: 'destructive', title: 'Gagal reset password', message: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-end gap-3 text-[#888888]">
        <UserDetailModal 
          user={user}
          trigger={
            <button className="hover:text-[#00e5ff] hover:drop-shadow-[0_0_5px_rgba(0,229,255,0.8)] transition-all cursor-pointer outline-none p-2 bg-[#1f2937]/50 rounded-lg">
              <Eye className="w-4 h-4" />
            </button>
          }
        />
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="hover:text-white hover:bg-white/10 transition-all outline-none cursor-pointer p-2 bg-[#1f2937]/50 rounded-lg">
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-[#0b0f14]/95 backdrop-blur-xl border-[#1f2937] text-white p-2">
            <DropdownMenuItem onClick={() => setFreezeOpen(true)} className="cursor-pointer hover:bg-[#ff073a]/20 focus:bg-[#ff073a]/20 focus:text-[#ff073a] gap-3 py-3 rounded-lg mb-1 transition-colors">
              <ShieldAlert className="w-4 h-4" />
              <span className="font-mono font-bold tracking-wider text-xs">
                {isFrozen ? 'AKTIFKAN ENTITAS' : 'BEKUKAN ENTITAS'}
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setResetOpen(true)} className="cursor-pointer hover:bg-yellow-500/20 focus:bg-yellow-500/20 focus:text-yellow-500 gap-3 py-3 rounded-lg transition-colors">
              <KeyRound className="w-4 h-4" />
              <span className="font-mono font-bold tracking-wider text-xs">RESET KATA SANDI</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={freezeOpen} onOpenChange={setFreezeOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-xl border border-[#1f2937] text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">
              {isFrozen ? 'AKTIFKAN' : 'BEKUKAN'} {user.name}?
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 text-[#888888] font-mono text-sm">
            {isFrozen 
              ? "Apakah Anda yakin ingin mengembalikan akses pengguna ini? Mereka akan bisa menggunakan layanan Park Easy kembali."
              : "Apakah Anda yakin ingin membekukan pengguna ini? Mereka tidak akan bisa masuk atau menggunakan layanan Park Easy sampai status diaktifkan kembali."}
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" className="bg-transparent border-[#1f2937] text-white" onClick={() => setFreezeOpen(false)} disabled={loading}>Batal</Button>
            <Button onClick={handleFreeze} disabled={loading} className={isFrozen ? "bg-[#39ff14] text-black hover:bg-[#39ff14]/80 font-bold" : "bg-[#ff073a] text-white hover:bg-[#ff073a]/80 font-bold"}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Konfirmasi'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-xl border border-[#1f2937] text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">RESET KATA SANDI</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-xs text-[#00e5ff] font-mono mb-2 block uppercase tracking-widest">Kata Sandi Baru untuk {user.name}</label>
            <div className="relative">
              {/* Hidden username field to prevent password managers from autofilling the table search bar */}
              <input 
                type="text" 
                name="username" 
                autoComplete="username" 
                className="hidden" 
                style={{ display: 'none' }} 
              />
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi baru..."
                className="w-full bg-[#131c28] border border-[#1f2937] text-white rounded-lg p-3 pr-12 outline-none focus:border-yellow-500 transition-colors font-mono"
                autoComplete="new-password"
                name="new-password"
                data-lpignore="true"
                data-1p-ignore="true"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-white transition-colors outline-none"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <label className="text-xs text-[#00e5ff] font-mono mb-2 mt-4 block uppercase tracking-widest">Konfirmasi Kata Sandi</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru..."
                className="w-full bg-[#131c28] border border-[#1f2937] text-white rounded-lg p-3 pr-12 outline-none focus:border-yellow-500 transition-colors font-mono"
                autoComplete="new-password"
                name="confirm-new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-white transition-colors outline-none"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" className="bg-transparent border-[#1f2937] text-white" onClick={() => {
              setResetOpen(false);
              setPassword('');
              setConfirmPassword('');
              setShowPassword(false);
              setShowConfirmPassword(false);
            }} disabled={loading}>Batal</Button>
            <Button onClick={handleReset} disabled={loading || !password || !confirmPassword} className="bg-yellow-500 text-black hover:bg-yellow-500/80 font-bold">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reset Sandi'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export function Pengguna() {
  const { toast } = useToast();
  const { data: apiResult, loading, refetch } = useApiQuery('/api/users/', { pollInterval: 10000 });
  const users = Array.isArray(apiResult?.data) ? apiResult.data : [];

  const aktifCount = users.filter(u => u.status === 'AKTIF').length;
  const bekuCount = users.filter(u => u.status === 'DIBEKUKAN').length;
  const totalWallet = users.reduce((sum, u) => sum + (u.wallet ?? 0), 0);

  const columns = React.useMemo(() => [
    {
      accessorKey: "name",
      header: "Nama",
      cell: ({ row }) => {
        const name = row.getValue("name");
        const email = row.original.email;
        return (
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#13231c] flex items-center justify-center text-[#39ff14] font-black text-sm border-2 border-[#39ff14]/30 shadow-[0_0_10px_rgba(57,255,20,0.1)]">
              {getInitials(name)}
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-white text-[15px] tracking-wide">{name}</span>
              <span className="text-[11px] text-[#00e5ff] font-mono tracking-wider">{email}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "plates",
      header: "Kendaraan",
      cell: ({ row }) => {
        const user = row.original;
        const plates = Array.isArray(user.plates) ? user.plates : [];
        const displayPlates = plates.slice(0, 2);
        const hiddenCount = plates.length - 2;

        return (
          <div className="flex flex-wrap gap-2 items-center">
            {displayPlates.length === 0 ? (
              <span className="text-[#888888] text-xs font-mono">-</span>
            ) : (
              displayPlates.map((plate, idx) => (
                <div key={idx} className="bg-black/80 border border-[#1f2937] rounded flex items-stretch overflow-hidden">
                  <div className="px-2 py-1 text-white font-mono text-[10px] font-bold tracking-widest shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]">
                    {plate}
                  </div>
                </div>
              ))
            )}
            {hiddenCount > 0 && (
              <UserDetailModal 
                user={user} 
                trigger={
                  <Badge variant="outline" className="bg-[#1f2937] border-transparent text-[#00e5ff] text-[10px] py-1 px-2 cursor-pointer hover:bg-[#00e5ff]/20 hover:text-[#00e5ff] hover:border-[#00e5ff]/50 transition-all font-mono font-bold">
                    +{hiddenCount} LAINNYA
                  </Badge>
                } 
              />
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "wallet",
      header: "Saldo",
      cell: ({ row }) => {
        const amount = parseFloat(row.getValue("wallet") ?? 0);
        const isZero = amount === 0;
        return (
          <div className={cn("font-bold font-mono tracking-wider", isZero ? "text-[#ff073a]" : "text-[#39ff14] drop-shadow-[0_0_3px_rgba(57,255,20,0.5)]")}>
            {formatCurrency(amount)}
          </div>
        );
      },
    },
    {
      accessorKey: "sessions",
      header: "Total Sesi",
      cell: ({ row }) => <div className="text-white font-black text-lg tracking-tight">{row.getValue("sessions")}</div>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status");
        const isAktif = status === 'AKTIF';
        return (
          <Badge 
            variant="outline" 
            className={cn(
              "font-mono font-bold tracking-widest text-[10px] uppercase shadow-[0_0_10px_rgba(0,0,0,0.5)]",
              isAktif ? "bg-[#39ff14]/10 text-[#39ff14] border-[#39ff14]/50" : "bg-[#ff073a]/10 text-[#ff073a] border-[#ff073a]/50"
            )}
          >
            {status}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">TINDAKAN</div>,
      cell: ({ row }) => <UserActions user={row.original} onRefresh={refetch} toast={toast} />,
    },
  ], [refetch, toast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database className="w-5 h-5 text-[#b026ff] animate-pulse" />
            <h2 className="text-sm font-mono text-[#b026ff] tracking-widest uppercase">Basis Data Identitas Pengguna</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
            MANAJEMEN PENGGUNA
          </h1>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#39ff14] to-transparent opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#39ff14]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-[#39ff14]/10 border border-[#39ff14]/30 flex items-center justify-center shadow-[inset_0_0_15px_rgba(57,255,20,0.1)] group-hover:scale-110 transition-transform duration-500">
              <UserCheck className="w-6 h-6 text-[#39ff14] drop-shadow-[0_0_8px_rgba(57,255,20,0.8)]" />
            </div>
            <div>
              <p className="text-xs font-mono tracking-widest text-[#888888] uppercase mb-1">Entitas Aktif</p>
              <h3 className="text-4xl font-black text-white font-mono drop-shadow-[0_0_10px_rgba(57,255,20,0.3)]">
                {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : aktifCount} <span className="text-sm text-[#39ff14] font-normal tracking-wide ml-1">KLIEN</span>
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#ff073a] to-transparent opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#ff073a]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-[#ff073a]/10 border border-[#ff073a]/30 flex items-center justify-center shadow-[inset_0_0_15px_rgba(255,7,58,0.1)] group-hover:scale-110 transition-transform duration-500">
              <UserX className="w-6 h-6 text-[#ff073a] drop-shadow-[0_0_8px_rgba(255,7,58,0.8)]" />
            </div>
            <div>
              <p className="text-xs font-mono tracking-widest text-[#888888] uppercase mb-1">Akses Dibekukan</p>
              <h3 className="text-4xl font-black text-white font-mono drop-shadow-[0_0_10px_rgba(255,7,58,0.3)]">
                {loading ? '-' : bekuCount} <span className="text-sm text-[#ff073a] font-normal tracking-wide ml-1">KLIEN</span>
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#00e5ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-[#00e5ff]/10 border border-[#00e5ff]/30 flex items-center justify-center shadow-[inset_0_0_15px_rgba(0,229,255,0.1)] group-hover:scale-110 transition-transform duration-500">
              <Wallet className="w-6 h-6 text-[#00e5ff] drop-shadow-[0_0_8px_rgba(0,229,255,0.8)]" />
            </div>
            <div>
              <p className="text-xs font-mono tracking-widest text-[#888888] uppercase mb-1">Total Saldo Dompet</p>
              <h3 className="text-2xl font-black text-white font-mono drop-shadow-[0_0_10px_rgba(0,229,255,0.3)]">
                {loading ? '-' : new Intl.NumberFormat('id-ID', { notation: 'compact', currency: 'IDR', style: 'currency', maximumFractionDigits: 0 }).format(totalWallet)}
              </h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-[#0b0f14]/80 backdrop-blur-md border border-[#1f2937] rounded-xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.6)] p-2">
        <div className="bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px] rounded-lg overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-[#888888]" />
              <span className="ml-3 text-[#888888] font-mono text-sm">Memuat data pengguna...</span>
            </div>
          ) : (
            <DataTable 
              columns={columns} 
              data={users} 
              searchKey="name" 
              searchPlaceholder="CARI NAMA ATAU EMAIL..." 
              exportFileName="manajemen-pengguna"
            />
          )}
        </div>
      </div>
    </div>
  );
}
