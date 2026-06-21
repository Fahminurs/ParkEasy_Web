import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Activity, ArrowUpRight, ArrowDownRight, Clock, ShieldCheck, CircleDollarSign, Fingerprint, Loader2, TrendingUp } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { cn } from '@/lib/utils';
import { useApiQuery } from '@/hooks/useApiQuery';

const formatCurrency = (value) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value ?? 0);

const columns = [
  {
    accessorKey: "time",
    header: "Waktu",
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-[#888888] font-mono tracking-widest text-[11px] uppercase">
        <Clock className="w-3 h-3 text-[#00e5ff]" />
        {row.getValue("time")}
      </div>
    ),
  },
  {
    accessorKey: "user",
    header: "Pengguna",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded bg-[#13231c] flex items-center justify-center border border-[#39ff14]/30">
          <Fingerprint className="w-3 h-3 text-[#39ff14]" />
        </div>
        <div className="text-white font-bold tracking-wider text-sm">{row.getValue("user")}</div>
      </div>
    ),
  },
  {
    accessorKey: "type",
    header: "Jenis",
    cell: ({ row }) => {
      const type = row.getValue("type");
      return (
        <span className="font-mono text-xs tracking-widest text-[#888888] bg-[#1f2937] px-2 py-1 rounded border border-[#1f2937]">
          {type}
        </span>
      );
    },
  },
  {
    accessorKey: "amount",
    header: "Nominal",
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"));
      return (
        <div className="text-[#00e5ff] font-black font-mono tracking-widest drop-shadow-[0_0_5px_rgba(0,229,255,0.3)]">
          {formatCurrency(amount)}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status Transaksi",
    cell: ({ row }) => {
      const status = row.getValue("status");
      if (status === 'MENUNGGU VERIFIKASI') {
        return (
          <Badge variant="outline" className="font-mono text-[10px] tracking-widest uppercase bg-yellow-500/10 text-yellow-500 border-yellow-500/50 shadow-[0_0_10px_rgba(234,179,8,0.3)]">
            <Activity className="w-3 h-3 mr-1 animate-pulse" /> {status}
          </Badge>
        );
      }
      if (status === 'GAGAL') {
        return (
          <Badge variant="outline" className="font-mono text-[10px] tracking-widest uppercase bg-[#ff073a]/10 text-[#ff073a] border-[#ff073a]/50 shadow-[0_0_10px_rgba(255,7,58,0.3)]">
            <ArrowDownRight className="w-3 h-3 mr-1" /> {status}
          </Badge>
        );
      }
      return (
        <Badge variant="outline" className="font-mono text-[10px] tracking-widest uppercase bg-[#39ff14]/10 text-[#39ff14] border-[#39ff14]/50 shadow-[0_0_10px_rgba(57,255,20,0.3)]">
          <ShieldCheck className="w-3 h-3 mr-1" /> {status}
        </Badge>
      );
    },
  },
];

export function Keuangan() {
  const { data: apiResult, loading } = useApiQuery('/api/finance/transactions', { pollInterval: 10000 });
  const transactions = Array.isArray(apiResult?.data) ? apiResult.data : [];
  const totalSaldo = apiResult?.total_saldo ?? 0;
  const totalTopUp = apiResult?.total_top_up ?? 0;
  const totalPayment = apiResult?.total_payment ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CircleDollarSign className="w-5 h-5 text-[#00e5ff] animate-pulse" />
            <h2 className="text-sm font-mono text-[#00e5ff] tracking-widest uppercase">Transaksi dan Laporan</h2>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
            SISTEM KEUANGAN
          </h1>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Total Saldo */}
        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#00e5ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10 border-b border-[#1f2937]/50 bg-[#131c28]/50">
            <CardTitle className="text-sm font-mono tracking-widest text-[#888888] uppercase">Total Transaksi Berhasil</CardTitle>
            <div className="p-2 rounded-lg bg-[#00e5ff]/10 border border-[#00e5ff]/30 shadow-[inset_0_0_10px_rgba(0,229,255,0.2)]">
              <CreditCard className="h-4 w-4 text-[#00e5ff]" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10 pt-6">
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#888888]" />
            ) : (
              <>
                <div className="text-3xl font-black text-white font-mono drop-shadow-[0_0_10px_rgba(0,229,255,0.3)] tracking-tighter">
                  {formatCurrency(totalSaldo)}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#39ff14]/10 text-[#39ff14] border border-[#39ff14]/30 flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" /> LIVE
                  </span>
                  <span className="text-[10px] text-[#888888] font-mono uppercase tracking-widest">Semua waktu</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Top Up */}
        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#b026ff] to-transparent opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#b026ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10 border-b border-[#1f2937]/50 bg-[#131c28]/50">
            <CardTitle className="text-sm font-mono tracking-widest text-[#888888] uppercase">Total Top-Up</CardTitle>
            <div className="p-2 rounded-lg bg-[#b026ff]/10 border border-[#b026ff]/30">
              <TrendingUp className="h-4 w-4 text-[#b026ff]" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10 pt-6">
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#888888]" />
            ) : (
              <div className="text-3xl font-black text-white font-mono tracking-tighter">
                {formatCurrency(totalTopUp)}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment */}
        <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#39ff14] to-transparent opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#39ff14]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10 border-b border-[#1f2937]/50 bg-[#131c28]/50">
            <CardTitle className="text-sm font-mono tracking-widest text-[#888888] uppercase">Pendapatan Parkir</CardTitle>
            <div className="p-2 rounded-lg bg-[#39ff14]/10 border border-[#39ff14]/30">
              <CircleDollarSign className="h-4 w-4 text-[#39ff14]" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10 pt-6">
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#888888]" />
            ) : (
              <div className="text-3xl font-black text-white font-mono tracking-tighter">
                {formatCurrency(totalPayment)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transaction Table */}
      <Card className="bg-[#0b0f14]/90 backdrop-blur-xl border-[#1f2937] shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#b026ff] to-transparent opacity-50" />
        
        <CardHeader className="border-b border-[#1f2937]/50 bg-[#131c28]/50 p-4">
          <CardTitle className="text-white flex items-center gap-2 font-mono text-sm tracking-widest uppercase">
            <Activity className="w-4 h-4 text-[#b026ff]" />
            Riwayat Transaksi (LIVE)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4 bg-[linear-gradient(rgba(176,38,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(176,38,255,0.02)_1px,transparent_1px)] bg-[size:20px_20px]">
            <div className="bg-black/60 border border-[#1f2937] rounded-xl overflow-hidden backdrop-blur-sm shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#888888]" />
                  <span className="ml-3 text-[#888888] font-mono text-sm">Memuat data transaksi...</span>
                </div>
              ) : (
                <DataTable 
                  columns={columns} 
                  data={transactions} 
                  searchKey="user" 
                  searchPlaceholder="Cari nama pengguna atau status..." 
                  exportFileName="laporan-keuangan"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
