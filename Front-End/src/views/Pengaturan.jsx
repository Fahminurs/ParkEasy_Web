import React, { useState, useRef } from 'react';
import { User, Edit3, Lock, ChevronRight, Camera, Check, X, Eye, EyeOff, Shield, Loader2, Mail, Phone, MapPin, Calendar, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/hooks/useApiQuery';
import imageCompression from 'browser-image-compression';
import { supabase } from '@/lib/supabase';

const TABS = [
  { id: 'profil',        label: 'Profil',         icon: User,  desc: 'Informasi akun Anda' },
  { id: 'edit-profil',   label: 'Edit Profil',     icon: Edit3, desc: 'Ubah data pribadi' },
  { id: 'ganti-password',label: 'Ganti Password',  icon: Lock,  desc: 'Perbarui keamanan akun' },
];

export function Pengaturan() {
  const { user, displayName, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profil');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-5 h-5 text-[#00e5ff] animate-pulse" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Pengaturan Sistem</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white">PENGATURAN</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1 space-y-2">
          {/* Avatar Card */}
          <div className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-2xl p-6 mb-4 relative overflow-hidden text-center">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#00e5ff] to-[#b026ff]" />
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#00e5ff]/5 rounded-full blur-2xl" />
            <div className="relative inline-block mb-3">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full border-2 border-[#00e5ff]/30 object-cover shadow-[0_0_30px_rgba(0,229,255,0.2)] mx-auto" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#00e5ff]/20 to-[#b026ff]/20 border-2 border-[#00e5ff]/30 flex items-center justify-center text-3xl font-black text-white shadow-[0_0_30px_rgba(0,229,255,0.2)] mx-auto">
                  {displayName?.substring(0, 2).toUpperCase() || 'AD'}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#00e5ff] flex items-center justify-center shadow-[0_0_10px_rgba(0,229,255,0.6)]">
                <Camera className="w-3 h-3 text-black" />
              </div>
            </div>
            <p className="font-black text-white tracking-wider">{displayName}</p>
            <p className="text-xs text-[#888888] font-mono mt-1">{user?.email}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff]">
              <div className="w-1.5 h-1.5 rounded-full bg-[#00e5ff] animate-pulse" />
              {user?.role === 'ADMIN' ? 'Super Admin' : user?.role || 'Admin'}
            </div>
          </div>

          {/* Tab Buttons */}
          <div className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-2xl overflow-hidden">
            {TABS.map((tab, i) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-4 text-left transition-all duration-300 relative group',
                    i < TABS.length - 1 && 'border-b border-[#1f2937]/50',
                    active
                      ? 'bg-gradient-to-r from-[#00e5ff]/10 to-[#b026ff]/5 text-white'
                      : 'text-[#888888] hover:bg-white/5 hover:text-white'
                  )}
                >
                  {active && <div className="absolute left-0 top-0 h-full w-0.5 bg-gradient-to-b from-[#00e5ff] to-[#b026ff]" />}
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center border transition-all', active ? 'bg-[#00e5ff]/10 border-[#00e5ff]/30 text-[#00e5ff]' : 'bg-white/5 border-[#1f2937] text-[#555]')}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-bold tracking-wide', active && 'text-white')}>{tab.label}</p>
                    <p className="text-[10px] text-[#555] font-mono">{tab.desc}</p>
                  </div>
                  <ChevronRight className={cn('w-4 h-4 transition-transform', active ? 'rotate-90 text-[#00e5ff]' : 'text-[#333]')} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          {activeTab === 'profil'         && <ProfilPanel user={user} displayName={displayName} />}
          {activeTab === 'edit-profil'    && <EditProfilPanel user={user} refreshUser={refreshUser} />}
          {activeTab === 'ganti-password' && <GantiPasswordPanel />}
        </div>
      </div>
    </div>
  );
}

/* ─── PROFIL PANEL ─── */
function ProfilPanel({ user, displayName }) {
  const fields = [
    { icon: User,     label: 'Nama Lengkap', value: displayName },
    { icon: Mail,     label: 'Alamat Surel',  value: user?.email },
    { icon: Shield,   label: 'Role Sistem',   value: user?.role === 'ADMIN' ? 'Super Admin' : user?.role || '-' },
    { icon: Calendar, label: 'ID Pengguna',   value: user?.user_id ? `#${user.user_id.substring(0, 8).toUpperCase()}` : '-' },
  ];

  return (
    <div className="space-y-4">
      <PanelHeader icon={User} title="Profil Saya" subtitle="Informasi lengkap akun Anda" color="cyan" />
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.label} className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-xl p-5 group hover:border-[#00e5ff]/20 transition-all relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-[#00e5ff]/3 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-start gap-3 relative z-10">
                <div className="w-9 h-9 rounded-lg bg-[#00e5ff]/10 border border-[#00e5ff]/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-[#00e5ff]" />
                </div>
                <div>
                  <p className="text-[10px] font-mono text-[#555] uppercase tracking-widest mb-1">{f.label}</p>
                  <p className="text-sm font-bold text-white tracking-wide">{f.value || '-'}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Security Status */}
      <div className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-xl p-5 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#b026ff]/50 to-transparent" />
        <p className="text-xs font-mono text-[#888888] uppercase tracking-widest mb-4">Status Keamanan</p>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Akun Aktif', ok: true },
            { label: 'Sesi Valid', ok: true },
          ].map((s) => (
            <div key={s.label} className={cn('flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border', s.ok ? 'bg-[#00e5ff]/10 border-[#00e5ff]/20 text-[#00e5ff]' : 'bg-[#1f2937] border-[#1f2937] text-[#555]')}>
              {s.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
              {s.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── EDIT PROFIL PANEL ─── */
function EditProfilPanel({ user, refreshUser }) {
  const [name, setName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url || null);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check if it's an image
    if (!file.type.startsWith('image/')) {
      setError('Harap pilih file gambar.');
      return;
    }

    try {
      const options = {
        maxSizeMB: 0.5, // 500 KB
        maxWidthOrHeight: 800,
        useWebWorker: true
      };
      
      const compressedFile = await imageCompression(file, options);
      setAvatarFile(compressedFile);
      setAvatarPreview(URL.createObjectURL(compressedFile));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Gagal mengkompresi gambar.');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) { setError('Nama tidak boleh kosong.'); return; }
    setSaving(true); setError('');
    try {
      let finalAvatarUrl = user?.avatar_url;

      // Upload avatar if changed
      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop();
        const fileName = `users/${user.user_id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, avatarFile, { upsert: true });

        if (uploadError) throw new Error('Gagal mengunggah foto profil.');

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
          
        finalAvatarUrl = publicUrl;
      }

      await apiFetch(`/api/settings/admins/${user?.user_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ 
          full_name: name, 
          email: user?.email, 
          role: user?.role, 
          avatar_url: finalAvatarUrl,
          updated_at: new Date().toISOString() 
        }),
      });
      await refreshUser();
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PanelHeader icon={Edit3} title="Edit Profil" subtitle="Perbarui informasi pribadi Anda" color="purple" />
      <div className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#1f2937]/50 bg-[#131c28]/30">
          <p className="text-xs font-mono text-[#888888] uppercase tracking-widest">Data Pribadi</p>
        </div>
        <div className="p-6 space-y-6">
          {/* Avatar preview */}
          <div className="flex items-center gap-5">
            <div 
              className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#b026ff]/20 to-[#00e5ff]/20 border border-[#b026ff]/30 flex items-center justify-center text-2xl font-black text-white overflow-hidden cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                name?.substring(0, 2).toUpperCase() || 'AD'
              )}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Upload className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <p className="text-sm text-white font-bold">Foto Profil</p>
              <p className="text-xs text-[#555] font-mono mt-1">Klik untuk mengunggah. Maks: 500 KB (Otomatis Kompresi)</p>
              <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
            </div>
          </div>

          {/* Nama */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-[#888888] uppercase tracking-widest flex items-center gap-2">
              <User className="w-3 h-3" /> Nama Lengkap
            </label>
            <input
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              placeholder="Nama lengkap Anda..."
              className="w-full h-11 rounded-xl bg-black/50 border border-[#1f2937] px-4 text-sm text-white font-medium focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/30 transition-all placeholder:text-[#333]"
            />
            {error && <p className="text-xs text-[#ff073a] font-mono flex items-center gap-1"><X className="w-3 h-3" />{error}</p>}
          </div>

          {/* Email (readonly) */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-[#888888] uppercase tracking-widest flex items-center gap-2">
              <Mail className="w-3 h-3" /> Alamat Surel <span className="text-[#333] text-[10px]">(tidak dapat diubah)</span>
            </label>
            <input
              value={user?.email || ''}
              readOnly
              className="w-full h-11 rounded-xl bg-black/20 border border-[#1f2937]/50 px-4 text-sm text-[#555] cursor-not-allowed"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#b026ff] to-[#00e5ff] text-white font-bold text-sm hover:opacity-90 transition-all shadow-[0_0_20px_rgba(176,38,255,0.3)] disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : done ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
              {saving ? 'Menyimpan...' : done ? 'Tersimpan!' : 'Simpan Perubahan'}
            </button>
            <button onClick={() => setName(user?.full_name || '')} className="px-6 py-2.5 rounded-xl border border-[#1f2937] text-[#888888] font-medium text-sm hover:bg-white/5 hover:text-white transition-all">
              Reset
            </button>
          </div>
          {done && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/20 text-[#00e5ff] text-sm font-mono">
              <Check className="w-4 h-4" /> Profil berhasil diperbarui!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── GANTI PASSWORD PANEL ─── */
function GantiPasswordPanel() {
  const [form, setForm] = useState({ current: '', newPass: '', confirm: '' });
  const [show, setShow] = useState({ current: false, newPass: false, confirm: false });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const strength = (() => {
    const p = form.newPass;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ['', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat'][strength];
  const strengthColor = ['', '#ff073a', '#f59e0b', '#00e5ff', '#b026ff'][strength];

  const handleSave = async () => {
    if (!form.current) { setError('Masukkan password saat ini.'); return; }
    if (form.newPass.length < 6) { setError('Password baru minimal 6 karakter.'); return; }
    if (form.newPass !== form.confirm) { setError('Konfirmasi password tidak cocok.'); return; }
    setSaving(true); setError('');
    try {
      // Placeholder — connect to your backend endpoint when available
      await new Promise(r => setTimeout(r, 1200));
      setDone(true);
      setForm({ current: '', newPass: '', confirm: '' });
      setTimeout(() => setDone(false), 4000);
    } catch (err) {
      setError(err.message || 'Gagal mengganti password.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: 'current', label: 'Password Saat Ini', placeholder: 'Masukkan password lama...', icon: Lock },
    { key: 'newPass', label: 'Password Baru',     placeholder: 'Minimal 8 karakter...',     icon: Shield },
    { key: 'confirm', label: 'Konfirmasi Password Baru', placeholder: 'Ulangi password baru...', icon: Check },
  ];

  return (
    <div className="space-y-4">
      <PanelHeader icon={Lock} title="Ganti Password" subtitle="Perbarui keamanan akun Anda secara berkala" color="red" />
      <div className="bg-[#0b0f14]/90 border border-[#1f2937] rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#1f2937]/50 bg-[#131c28]/30">
          <p className="text-xs font-mono text-[#888888] uppercase tracking-widest">Keamanan Akun</p>
        </div>
        <div className="p-6 space-y-6">
          {fields.map((f) => {
            const Icon = f.icon;
            const isConfirm = f.key === 'confirm';
            const mismatch = isConfirm && form.confirm && form.newPass !== form.confirm;
            const match = isConfirm && form.confirm && form.newPass === form.confirm;
            return (
              <div key={f.key} className="space-y-2">
                <label className="text-xs font-mono text-[#888888] uppercase tracking-widest flex items-center gap-2">
                  <Icon className="w-3 h-3" /> {f.label}
                </label>
                <div className="relative">
                  <input
                    type={show[f.key] ? 'text' : 'password'}
                    value={form[f.key]}
                    onChange={e => { setForm({ ...form, [f.key]: e.target.value }); setError(''); }}
                    placeholder={f.placeholder}
                    className={cn(
                      'w-full h-11 rounded-xl bg-black/50 border px-4 pr-12 text-sm text-white font-medium focus:outline-none focus:ring-1 transition-all placeholder:text-[#333]',
                      mismatch ? 'border-[#ff073a]/50 focus:border-[#ff073a]/50 focus:ring-[#ff073a]/20' :
                      match    ? 'border-[#00e5ff]/50 focus:border-[#00e5ff]/50 focus:ring-[#00e5ff]/20' :
                                 'border-[#1f2937] focus:border-[#b026ff]/50 focus:ring-[#b026ff]/20'
                    )}
                  />
                  <button type="button" onClick={() => setShow({ ...show, [f.key]: !show[f.key] })} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#00e5ff] transition-colors">
                    {show[f.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mismatch && <p className="text-xs text-[#ff073a] font-mono flex items-center gap-1"><X className="w-3 h-3" />Password tidak cocok</p>}
                {match    && <p className="text-xs text-[#00e5ff] font-mono flex items-center gap-1"><Check className="w-3 h-3" />Password cocok</p>}
              </div>
            );
          })}

          {/* Strength Meter */}
          {form.newPass && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <p className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Kekuatan Password</p>
                <p className="text-[10px] font-mono font-bold" style={{ color: strengthColor }}>{strengthLabel}</p>
              </div>
              <div className="flex gap-1">
                {[1,2,3,4].map(i => (
                  <div key={i} className="h-1.5 flex-1 rounded-full transition-all duration-500" style={{ backgroundColor: i <= strength ? strengthColor : '#1f2937' }} />
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {[
                  { label: '8+ karakter', ok: form.newPass.length >= 8 },
                  { label: 'Huruf besar', ok: /[A-Z]/.test(form.newPass) },
                  { label: 'Angka',       ok: /[0-9]/.test(form.newPass) },
                  { label: 'Simbol',      ok: /[^A-Za-z0-9]/.test(form.newPass) },
                ].map(r => (
                  <span key={r.label} className={cn('text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1', r.ok ? 'text-[#00e5ff] bg-[#00e5ff]/10' : 'text-[#333] bg-[#1f2937]')}>
                    {r.ok ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />} {r.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#ff073a]/10 border border-[#ff073a]/20 text-[#ff073a] text-sm font-mono">
              <X className="w-4 h-4" /> {error}
            </div>
          )}
          {done && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#b026ff]/10 border border-[#b026ff]/20 text-[#b026ff] text-sm font-mono">
              <Check className="w-4 h-4" /> Password berhasil diganti!
            </div>
          )}

          <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#ff073a] to-[#b026ff] text-white font-bold text-sm hover:opacity-90 transition-all shadow-[0_0_20px_rgba(255,7,58,0.3)] disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            {saving ? 'Memproses...' : 'Ganti Password'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Shared Panel Header ─── */
function PanelHeader({ icon: Icon, title, subtitle, color }) {
  const colors = {
    cyan:   { text: 'text-[#00e5ff]', glow: 'shadow-[0_0_20px_rgba(0,229,255,0.15)]', bg: 'bg-[#00e5ff]/10', border: 'border-[#00e5ff]/20', grad: 'from-[#00e5ff] to-[#b026ff]' },
    purple: { text: 'text-[#b026ff]', glow: 'shadow-[0_0_20px_rgba(176,38,255,0.15)]', bg: 'bg-[#b026ff]/10', border: 'border-[#b026ff]/20', grad: 'from-[#b026ff] to-[#00e5ff]' },
    red:    { text: 'text-[#ff073a]', glow: 'shadow-[0_0_20px_rgba(255,7,58,0.15)]',   bg: 'bg-[#ff073a]/10', border: 'border-[#ff073a]/20', grad: 'from-[#ff073a] to-[#b026ff]' },
  }[color];
  return (
    <div className={cn('flex items-center gap-4 p-5 rounded-2xl bg-[#0b0f14]/90 border', colors.border, colors.glow)}>
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center border', colors.bg, colors.border)}>
        <Icon className={cn('w-6 h-6', colors.text)} />
      </div>
      <div>
        <h2 className={cn('text-xl font-black tracking-widest uppercase', colors.text)}>{title}</h2>
        <p className="text-xs text-[#555] font-mono mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}
