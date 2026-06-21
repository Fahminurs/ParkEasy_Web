import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, Plus, Fingerprint, Trash2, Edit, Loader2, Eye, EyeOff, Users } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useApiQuery, apiFetch } from '@/hooks/useApiQuery';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const roles = ['SUPER ADMIN', 'OPERATOR'];
const accesses = ['Akses Penuh', 'Gerbang, Slot, dan Sesi'];

const getAccessByRole = (role) =>
  role === 'SUPER ADMIN' ? 'Akses Penuh' : 'Gerbang, Slot, dan Sesi';

export function Akun() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: admins, loading, refetch } = useApiQuery('/api/settings/admins', { pollInterval: 5000 });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'OPERATOR' });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleAddEntity = async () => {
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      toast({ type: 'destructive', title: 'Data belum lengkap', message: 'Nama, surel, password, dan konfirmasi password wajib diisi.' });
      return;
    }
    if (formData.password.length < 6) {
      toast({ type: 'destructive', title: 'Password terlalu pendek', message: 'Password minimal 6 karakter.' });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast({ type: 'destructive', title: 'Konfirmasi tidak cocok', message: 'Password dan konfirmasi password harus sama.' });
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/settings/admins', {
        method: 'POST',
        body: JSON.stringify({ full_name: formData.name, email: formData.email, password: formData.password, role: formData.role === 'SUPER ADMIN' ? 'ADMIN' : formData.role }),
      });
      setIsAddModalOpen(false);
      setFormData({ name: '', email: '', password: '', confirmPassword: '', role: 'OPERATOR' });
      setShowPass(false); setShowConfirm(false);
      refetch();
      toast({ type: 'success', title: 'Akun berhasil ditambahkan', message: `${formData.email} sudah bisa digunakan.` });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal menambah akun', message: err.message || 'Unknown error' });
    }
    finally { setSaving(false); }
  };

  const handleEditEntity = async () => {
    if (!selectedEntity) return;
    setSaving(true);
    try {
      await apiFetch(`/api/settings/admins/${selectedEntity.user_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ full_name: selectedEntity.name || selectedEntity.full_name, email: selectedEntity.email, role: selectedEntity.role === 'SUPER ADMIN' ? 'ADMIN' : selectedEntity.role, updated_at: new Date().toISOString() }),
      });
      setIsEditModalOpen(false); refetch();
      toast({ type: 'success', title: 'Perubahan tersimpan', message: 'Data admin berhasil diperbarui.' });
    } catch (err) {
      toast({ type: 'destructive', title: 'Gagal mengubah data', message: err.message || 'Unknown error' });
    }
    finally { setSaving(false); }
  };

  const handleDeleteEntity = async (id) => {
    if (!confirm('Yakin ingin menghapus admin ini?')) return;
    try {
      await apiFetch(`/api/settings/admins/${id}`, { method: 'DELETE' });
      refetch();
      toast({ type: 'success', title: 'Akun dihapus', message: 'Data admin berhasil dihapus.' });
    }
    catch (err) {
      toast({ type: 'destructive', title: 'Gagal menghapus', message: err.message || 'Unknown error' });
    }
  };

  const safeAdmins = Array.isArray(admins) ? admins : [];
  const tableData = safeAdmins.map(admin => ({
    id: admin.user_id, user_id: admin.user_id, name: admin.full_name, email: admin.email,
    avatar_url: admin.avatar_url,
    role: admin.role === 'ADMIN' ? 'SUPER ADMIN' : admin.role,
    access: admin.role === 'ADMIN' ? 'Akses Penuh' : 'Gerbang, Slot, dan Sesi'
  }));

  const columns = [
    {
      accessorKey: "name", header: "Nama",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.avatar_url ? (
            <img src={row.original.avatar_url} alt="Avatar" className="w-8 h-8 rounded-lg object-cover border border-[#00e5ff]/30 shadow-[0_0_10px_rgba(0,229,255,0.15)]" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 flex items-center justify-center text-[#00e5ff] border border-[#00e5ff]/30 shadow-[0_0_10px_rgba(0,229,255,0.15)]">
              <Fingerprint className="w-4 h-4" />
            </div>
          )}
          <div className="font-bold text-white tracking-wider">{row.getValue("name")}</div>
        </div>
      ),
    },
    { accessorKey: "email", header: "ALAMAT SUREL", cell: ({ row }) => <div className="text-[#00e5ff] font-mono text-xs">{row.getValue("email")}</div> },
    {
      accessorKey: "role", header: "ROLE",
      cell: ({ row }) => {
        const role = row.getValue("role");
        return role === 'SUPER ADMIN'
          ? <Badge variant="outline" className="font-mono text-[#00e5ff] bg-[#00e5ff]/10 border-[#00e5ff]/50 shadow-[0_0_10px_rgba(0,229,255,0.3)]">{role}</Badge>
          : <Badge variant="outline" className="font-mono text-yellow-400 bg-yellow-400/10 border-yellow-400/50 shadow-[0_0_10px_rgba(250,204,21,0.3)]">{role}</Badge>;
      },
    },
    { accessorKey: "access", header: "HAK AKSES", cell: ({ row }) => <div className="text-[#888888] font-mono text-[10px] tracking-widest bg-black/50 px-2 py-1 rounded inline-block border border-[#1f2937]">{row.getValue("access")}</div> },
    {
      id: "actions", header: () => <div className="text-right">TINDAKAN</div>,
      cell: ({ row }) => {
        const isCurrentUser = row.original.id === user?.user_id;
        return (
          <div className="text-right flex justify-end gap-2">
            <Button disabled={isCurrentUser} variant="outline" size="icon" className="bg-transparent border-[#00e5ff]/30 text-[#00e5ff] hover:bg-[#00e5ff]/20 transition-all disabled:opacity-20 disabled:cursor-not-allowed" onClick={() => { setSelectedEntity(row.original); setIsEditModalOpen(true); }}>
              <Edit className="w-4 h-4" />
            </Button>
            <Button disabled={isCurrentUser} variant="outline" size="icon" className="bg-transparent border-[#ff073a]/30 text-[#ff073a] hover:bg-[#ff073a]/20 transition-all disabled:opacity-20 disabled:cursor-not-allowed" onClick={() => handleDeleteEntity(row.original.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        );
      }
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-5 h-5 text-[#00e5ff]" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Manajemen Akun</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">AKUN</h1>
        </div>
      </div>

      <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff] to-[#b026ff] opacity-60" />
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1f2937]/50 bg-[#131c28]/50 p-6">
          <div>
            <CardTitle className="text-white flex items-center gap-2 font-black tracking-widest uppercase">
              <Shield className="w-5 h-5 text-[#00e5ff]" /> Akses Staf
            </CardTitle>
            <CardDescription className="font-mono text-xs text-[#888888] mt-2 tracking-wider">
              Kelola akun dan hak akses staf admin.
            </CardDescription>
          </div>
          <Button onClick={() => setIsAddModalOpen(true)} className="bg-gradient-to-r from-[#00e5ff] to-[#b026ff] text-white hover:opacity-90 shadow-[0_0_15px_rgba(0,229,255,0.3)] font-black tracking-widest uppercase transition-all border-0">
            <Plus className="mr-2 h-4 w-4" /> Tambah Akun
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4">
            <div className="bg-black/60 border border-[#1f2937] rounded-xl overflow-hidden backdrop-blur-sm shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-[#888888]" />
                </div>
              ) : (
                <DataTable columns={columns} data={tableData} searchKey="name" searchPlaceholder="CARI NAMA ATAU SUREL..." />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal Tambah */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#00e5ff]/30 text-white shadow-[0_0_50px_rgba(0,229,255,0.15)]">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#00e5ff] to-[#b026ff] rounded-t-lg" />
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-widest uppercase font-mono bg-gradient-to-r from-[#00e5ff] to-[#b026ff] bg-clip-text text-transparent">Tambah Akun</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {[{ label: 'Nama', key: 'name', placeholder: 'Masukkan Nama...' }, { label: 'Alamat Surel', key: 'email', placeholder: 'email@parkeasy.com' }].map(f => (
              <div key={f.key} className="space-y-2">
                <label className="text-xs font-mono text-[#888888] uppercase tracking-widest">{f.label}</label>
                <Input value={formData[f.key]} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} placeholder={f.placeholder} className="bg-black/50 border-[#1f2937] focus-visible:border-[#00e5ff]/50 focus-visible:ring-[#00e5ff]/50 text-white" />
              </div>
            ))}
            <div className="space-y-2">
              <label className="text-xs font-mono text-[#888888] uppercase tracking-widest">Role</label>
              <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full h-10 rounded-md bg-black/50 border border-[#1f2937] px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#00e5ff]/50">
                {roles.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            {[{ label: 'Password', key: 'password', show: showPass, toggle: () => setShowPass(!showPass), placeholder: 'Minimal 6 karakter...' }, { label: 'Konfirmasi Password', key: 'confirmPassword', show: showConfirm, toggle: () => setShowConfirm(!showConfirm), placeholder: 'Ulangi password...' }].map(f => (
              <div key={f.key} className="space-y-2">
                <label className="text-xs font-mono text-[#888888] uppercase tracking-widest">{f.label}</label>
                <div className="relative">
                  <Input type={f.show ? 'text' : 'password'} value={formData[f.key]} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} placeholder={f.placeholder} className="bg-black/50 border-[#1f2937] focus-visible:border-[#00e5ff]/50 focus-visible:ring-[#00e5ff]/50 text-white pr-10" />
                  <button type="button" onClick={f.toggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#00e5ff] transition-colors">
                    {f.show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="bg-transparent border-[#1f2937] hover:bg-white/5 text-white">Batal</Button>
            <Button onClick={handleAddEntity} disabled={saving} className="bg-gradient-to-r from-[#00e5ff] to-[#b026ff] text-white hover:opacity-90 font-bold border-0">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Edit */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="bg-[#0b0f14]/95 backdrop-blur-3xl border border-[#b026ff]/30 text-white shadow-[0_0_50px_rgba(176,38,255,0.15)]">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#b026ff] to-[#00e5ff] rounded-t-lg" />
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-widest uppercase font-mono bg-gradient-to-r from-[#b026ff] to-[#00e5ff] bg-clip-text text-transparent">Ubah Data Admin</DialogTitle>
          </DialogHeader>
          {selectedEntity && (
            <div className="space-y-4 py-4">
              {[{ label: 'Nama', key: 'name', fkey: 'name' }, { label: 'Alamat Surel', key: 'email', fkey: 'email' }].map(f => (
                <div key={f.key} className="space-y-2">
                  <label className="text-xs font-mono text-[#888888] uppercase tracking-widest">{f.label}</label>
                  <Input value={selectedEntity[f.fkey] || selectedEntity.full_name} onChange={e => setSelectedEntity({ ...selectedEntity, [f.fkey]: e.target.value, full_name: f.fkey === 'name' ? e.target.value : selectedEntity.full_name })} className="bg-black/50 border-[#1f2937] focus-visible:border-[#b026ff]/50 focus-visible:ring-[#b026ff]/50 text-white" />
                </div>
              ))}
              <div className="space-y-2">
                <label className="text-xs font-mono text-[#888888] uppercase tracking-widest">Role</label>
                <select value={selectedEntity.role} onChange={e => setSelectedEntity({ ...selectedEntity, role: e.target.value })} className="w-full h-10 rounded-md bg-black/50 border border-[#1f2937] px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50">
                  {roles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)} className="bg-transparent border-[#1f2937] hover:bg-white/5 text-white">Batal</Button>
            <Button onClick={handleEditEntity} disabled={saving} className="bg-gradient-to-r from-[#b026ff] to-[#00e5ff] text-white hover:opacity-90 font-bold border-0">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} Simpan Perubahan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
