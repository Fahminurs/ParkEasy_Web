import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { 
  LayoutDashboard, 
  CarFront, 
  MapPin, 
  Users, 
  CreditCard, 
  BoomBox,
  Settings,
  ChevronLeft,
  ShieldCheck,
  LogOut,
  BarChart3,
  UserCog
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import Logo from '@/assets/Logo_parkeasy.png';

export function Sidebar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isOperator, displayName: contextDisplayName } = useAuth();

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch { /* ignore */ }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
    window.location.href = '/login'; // Use window.location to force full reload
  };
  const allNavItems = [
    { id: 'overview',  label: 'Dasbor Utama',    icon: LayoutDashboard, path: '/dashboard/overview',  operatorAllowed: false },
    { id: 'sessions',  label: 'Sesi Parkir',      icon: CarFront,        path: '/dashboard/sessions',  operatorAllowed: true  },
    { id: 'slots',     label: 'Manajemen Slot',   icon: MapPin,          path: '/dashboard/slots',     operatorAllowed: true  },
    { id: 'users',     label: 'Pengguna',         icon: Users,           path: '/dashboard/users',     operatorAllowed: false },
    { id: 'finance',   label: 'Keuangan',         icon: CreditCard,      path: '/dashboard/finance',   operatorAllowed: false },
    { id: 'laporan',   label: 'Laporan',          icon: BarChart3,       path: '/dashboard/laporan',   operatorAllowed: false },
    { id: 'gate',      label: 'Perangkat',         icon: BoomBox,         path: '/dashboard/gate',      operatorAllowed: true  },
    { id: 'akun',      label: 'Akun',             icon: UserCog,         path: '/dashboard/akun',      operatorAllowed: false },
    { id: 'settings',  label: 'Pengaturan',       icon: Settings,        path: '/dashboard/settings',  operatorAllowed: false },
  ];

  const navItems = isOperator
    ? allNavItems.filter((item) => item.operatorAllowed)
    : allNavItems;

  const displayName = contextDisplayName || 'Admin';
  const initials = displayName.substring(0, 2).toUpperCase();

  return (
    <aside 
      className={cn(
        "h-screen bg-[#0b0f14]/80 backdrop-blur-2xl border-r border-[#1f2937]/50 transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] flex flex-col z-50 relative",
        isExpanded ? "w-[280px]" : "w-20"
      )}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div className="absolute top-0 right-0 w-[1px] h-full bg-gradient-to-b from-transparent via-[#00e5ff]/20 to-[#b026ff]/20 opacity-0 group-hover:opacity-100 transition-opacity" />

      <div
        className={cn(
          "absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#131c28] border border-[#00e5ff]/20 flex items-center justify-center text-[#00e5ff] pointer-events-none z-50 transition-all duration-300 shadow-[0_0_10px_rgba(0,229,255,0.15)]",
          isExpanded ? "rotate-0" : "rotate-180"
        )}
      >
        <ChevronLeft className="w-4 h-4" />
      </div>

      <div className="p-5 flex items-center justify-center h-24 border-b border-[#1f2937]/50 relative overflow-hidden">
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-[#00e5ff]/5 rounded-full blur-[20px]" />
        
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00e5ff]/10 to-[#b026ff]/10 flex items-center justify-center border border-white/10 shadow-[0_0_20px_rgba(0,229,255,0.15)] min-w-[48px] relative z-10 group overflow-hidden">
          <img src={Logo} alt="Park Easy" className="w-full h-full object-cover rounded-full relative z-10" />
        </div>
        
        <div className={cn(
          "ml-3 flex flex-col transition-all duration-300 overflow-hidden relative z-10",
          isExpanded ? "w-40 opacity-100 translate-x-0" : "w-0 opacity-0 -translate-x-4"
        )}>
          <span className="font-black text-xl tracking-widest text-white whitespace-nowrap">
            PARK<span className="bg-gradient-to-r from-[#00e5ff] to-[#b026ff] bg-clip-text text-transparent drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">EASY</span>
          </span>
          <span className="text-[9px] text-[#00e5ff] font-mono tracking-widest flex items-center gap-1 uppercase">
            <ShieldCheck className="w-3 h-3" />
            {isOperator ? 'Operator' : 'Admin Panel'}
          </span>
        </div>
      </div>

      <nav className="flex-1 py-6 px-3 flex flex-col gap-2 overflow-x-hidden relative">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex items-center p-3 rounded-xl transition-all duration-300 group relative outline-none border",
                isActive 
                  ? "bg-[#00e5ff]/10 border-[#00e5ff]/20 text-[#00e5ff] shadow-[inset_0_0_20px_rgba(0,229,255,0.05)]" 
                  : "bg-transparent border-transparent text-[#888888] hover:bg-white/5 hover:border-white/10 hover:text-white"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-gradient-to-b from-[#00e5ff] to-[#b026ff] rounded-r-full shadow-[0_0_15px_rgba(0,229,255,0.6)]" />
              )}
              
              <div className="relative">
                <Icon className={cn(
                  "w-5 h-5 min-w-[20px] transition-transform duration-300 group-hover:scale-110", 
                  isActive ? "text-[#00e5ff] drop-shadow-[0_0_8px_rgba(0,229,255,0.5)]" : ""
                )} />
              </div>
              
              <span className={cn(
                "ml-4 whitespace-nowrap font-medium transition-all duration-300 text-sm tracking-wide",
                isExpanded ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4 hidden"
              )}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1f2937]/50 bg-black/20">
        <div className={cn(
          "flex items-center transition-all duration-300", 
          isExpanded ? "justify-start" : "justify-center"
        )}>
          <div className="w-9 h-9 min-w-[36px] rounded-lg bg-gradient-to-br from-[#1f2937] to-black flex items-center justify-center border border-[#1f2937] shadow-lg">
            <span className="text-xs font-black text-white">{initials}</span>
          </div>
          
          <div className={cn(
            "ml-3 flex flex-col items-start whitespace-nowrap transition-all duration-300 overflow-hidden",
            isExpanded ? "w-32 opacity-100" : "w-0 opacity-0"
          )}>
            <span className="text-sm font-bold text-white tracking-wide">{displayName}</span>
            <button 
              onClick={handleLogout}
              className="text-[10px] text-[#ff073a] font-mono hover:underline hover:text-[#ff073a]/80 transition-colors uppercase flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              Keluar Sistem
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
