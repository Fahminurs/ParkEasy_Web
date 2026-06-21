import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import Silk from '@/components/Silk';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Logo from '@/assets/Logo_parkeasy.png';

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const payload = await res.json();

      if (!res.ok || !payload?.success) {
        toast({
          type: 'destructive',
          title: 'Login gagal',
          message: payload?.message || 'Email atau password salah',
        });
        return;
      }

      const session = payload?.data?.session;
      const user = payload?.data?.user;

      if (session?.access_token) {
        localStorage.setItem('access_token', session.access_token);
      }
      if (session?.refresh_token) {
        localStorage.setItem('refresh_token', session.refresh_token);
      }
      if (user) {
        localStorage.setItem('current_user', JSON.stringify(user));
      }

      toast({
        type: 'success',
        title: 'Login berhasil',
        message: `Selamat datang ${user?.email || ''}`.trim(),
      });

      await refreshUser(); // Fetch the verified user info from backend

      setTimeout(() => {
        // App.jsx will handle redirection to the correct path based on role
        navigate('/dashboard/overview');
      }, 700);
    } catch {
      toast({
        type: 'destructive',
        title: 'Server tidak terhubung',
        message: 'Pastikan Back-End sedang berjalan dan URL API sudah benar',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#050505]">
      {/* Background Silk Animation - Darker and more mysterious */}
      <div className="absolute inset-0 z-0 opacity-80 mix-blend-screen">
        <Silk
          speed={3}
          scale={1.5}
          color="#13231c"
          noiseIntensity={2.5}
          rotation={45}
        />
      </div>

      {/* Decorative Light Orbs */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[#00e5ff]/8 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#b026ff]/8 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#7c3aed]/5 rounded-full blur-[80px] pointer-events-none" />
      
      {/* Grid overlay for texture */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-[420px] p-6 animate-in fade-in slide-in-from-bottom-12 duration-1000 ease-out">
        
        {/* Floating Logo Badge */}
        <div className="flex justify-center mb-8 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-[#00e5ff]/20 to-[#b026ff]/20 blur-xl rounded-full scale-150 animate-pulse" />
          <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-[#0b0f14] border border-white/10 shadow-[0_0_40px_rgba(0,229,255,0.2),0_0_40px_rgba(176,38,255,0.2)] transform rotate-3 hover:rotate-0 transition-transform duration-500 overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-[#00e5ff]/10 to-[#b026ff]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            <img src={Logo} alt="Park Easy" className="w-full h-full object-cover rounded-full relative z-10" />
          </div>
        </div>

        <Card className="bg-[#0a0f14]/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden relative group">
          {/* Neon Top Border */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff] to-[#b026ff] opacity-60" />
          
          <CardContent className="p-8">
            <div className="text-center mb-10">
              <h1 className="text-3xl font-black tracking-tight text-white mb-2">
                PARK<span className="bg-gradient-to-r from-[#00e5ff] to-[#b026ff] bg-clip-text text-transparent drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">EASY</span>
              </h1>
              <p className="text-[#888888] text-sm flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00e5ff]" /> Secure Admin Portal
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              
              <div className="space-y-4">
                <div className="relative group/input">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-[#888888] group-focus-within/input:text-[#00e5ff] transition-colors" />
                  </div>
                  <Input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@parkeasy.com" 
                    className={cn(
                      "w-full bg-black/40 border-white/10 text-white pl-12 h-14 rounded-xl text-md transition-all duration-300",
                      "focus-visible:ring-1 focus-visible:ring-[#00e5ff]/50 focus-visible:border-[#00e5ff]/50 focus-visible:bg-[#00e5ff]/5",
                      // Fix for webkit autofill styling
                      "[&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:text-white [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#0a0f14]"
                    )}
                    required 
                  />
                </div>

                <div className="relative group/input">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-[#888888] group-focus-within/input:text-[#b026ff] transition-colors" />
                  </div>
                  <Input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    className={cn(
                      "w-full bg-black/40 border-white/10 text-white pl-12 h-14 rounded-xl text-md tracking-widest transition-all duration-300",
                      "focus-visible:ring-1 focus-visible:ring-[#b026ff]/50 focus-visible:border-[#b026ff]/50 focus-visible:bg-[#b026ff]/5",
                      // Fix for webkit autofill styling
                      "[&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:text-white [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#0a0f14]"
                    )}
                    required 
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-14 bg-gradient-to-r from-[#00e5ff] to-[#b026ff] text-white font-extrabold text-lg rounded-xl hover:opacity-90 hover:shadow-[0_0_30px_rgba(0,229,255,0.3),0_0_30px_rgba(176,38,255,0.3)] transition-all duration-300 group/btn overflow-hidden relative border-0"
              >
                {/* Shine animation */}
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent group-hover/btn:animate-[shimmer_1.5s_infinite]" />
                
                <span className="relative z-10 flex items-center gap-2">
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </span>
              </Button>
            </form>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
