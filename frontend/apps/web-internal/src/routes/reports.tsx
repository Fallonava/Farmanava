import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, FileText, AlertTriangle, Clock, TrendingUp, Calendar as CalendarIcon, PieChart, BarChart3, PackageMinus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { HARMONY_SPRING } from '../contexts/DynamicIslandContext'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export const Route = createFileRoute('/reports')({
  component: ReportsPage,
})

const SPRING = HARMONY_SPRING

function ReportsPage() {
  const router = useRouter()
  const [activeMenu, setActiveMenu] = useState('Laporan')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'advanced' | 'sales' | 'low_stock' | 'expiry'>('advanced')
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)

  const isOwner = user?.role === 'owner'

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
  }, [])

  const { data: branches } = useQuery({
    queryKey: ['branches-switcher'],
    queryFn: () => api.get('/branches').then(r => r.data),
    enabled: isMounted && isOwner,
  })

  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Laporan & Analitik</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Pantau performa apotek dan kondisi inventaris Anda.</p>
          </div>
          {isOwner && branches?.length > 0 && (
            <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
              <button
                onClick={() => setSelectedBranchId(null)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  !selectedBranchId ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                }`}
              >Semua Cabang (HQ)</button>
              {branches.map((b: any) => (
                <button key={b.id}
                  onClick={() => setSelectedBranchId(b.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedBranchId === b.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >{b.city || b.name}</button>
              ))}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit">
          {[
            { id: 'advanced', label: 'Analitik Lanjutan', icon: PieChart },
            { id: 'sales', label: 'Penjualan', icon: TrendingUp },
            { id: 'low_stock', label: 'Stok Kritis', icon: AlertTriangle },
            { id: 'expiry', label: 'Kadaluarsa', icon: Clock },
          ].map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.div layoutId="reportTab" className="absolute inset-0 bg-white dark:bg-slate-700 rounded-xl shadow-sm border border-slate-200/50 dark:border-slate-600/50" transition={SPRING} />
                )}
                <tab.icon className={`w-4 h-4 relative z-10 ${isActive ? 'text-blue-500' : ''}`} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING}
        >
          {activeTab === 'advanced' && <AdvancedTab branchId={selectedBranchId} />}
          {activeTab === 'sales' && <SalesTab branchId={selectedBranchId} />}
          {activeTab === 'low_stock' && <LowStockTab branchId={selectedBranchId} />}
          {activeTab === 'expiry' && <ExpiryTab branchId={selectedBranchId} />}
        </motion.div>

      </div>
    </div>
  )
}

function SalesTab({ branchId }: { branchId: number | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-sales', branchId],
    queryFn: () => api.get(`/reports/sales${branchId ? `?branch_id=${branchId}` : ''}`).then(r => r.data)
  })

  if (isLoading) return <div className="h-64 flex items-center justify-center text-slate-400">Memuat laporan penjualan...</div>

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-3xl shadow-lg">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Omzet Bulan Ini</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">Rp {Number(data?.totals?.revenue || 0).toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-3xl shadow-lg">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Transaksi</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{data?.totals?.count || 0}</p>
        </div>
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-3xl shadow-lg">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Rata-rata Order</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">Rp {Number(data?.totals?.avg_order || 0).toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-3xl shadow-lg h-80">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-6">Grafik Omzet Harian</h3>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data?.daily_summary || []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-slate-200)" opacity={0.2} />
            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={v => `Rp${v/1000}k`} />
            <Tooltip 
              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
            />
            <Area type="monotone" dataKey="total_revenue" name="Omzet" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Transactions Table */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-lg overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-semibold text-slate-900 dark:text-white">Riwayat Transaksi</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                <th className="p-4 pl-6 text-sm font-semibold text-slate-500 dark:text-slate-400">Tanggal</th>
                <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">No. Invoice</th>
                <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400 text-center">Item</th>
                <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Metode Bayar</th>
                <th className="p-4 pr-6 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.transactions?.map((t: any) => (
                <tr key={t.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="p-4 pl-6 text-sm text-slate-500 dark:text-slate-400">{t.date}</td>
                  <td className="p-4 text-sm font-mono font-medium text-slate-900 dark:text-white">{t.invoice_number}</td>
                  <td className="p-4 text-sm text-center text-slate-600 dark:text-slate-400">{t.items_count}</td>
                  <td className="p-4 text-sm"><span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-md text-slate-700 dark:text-slate-300 uppercase text-xs font-bold">{t.payment_method}</span></td>
                  <td className="p-4 pr-6 text-sm font-bold text-slate-900 dark:text-white text-right">Rp {Number(t.total_amount).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function LowStockTab({ branchId }: { branchId: number | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-low-stock', branchId],
    queryFn: () => api.get(`/reports/low-stock${branchId ? `?branch_id=${branchId}` : ''}`).then(r => r.data)
  })

  if (isLoading) return <div className="h-64 flex items-center justify-center text-slate-400">Memuat data...</div>

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-lg overflow-hidden">
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Obat Stok Kritis</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Stok obat yang berada di bawah batas minimum.</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
              <th className="p-4 pl-6 text-sm font-semibold text-slate-500 dark:text-slate-400">SKU</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Nama Obat</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Min. Stok</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Stok Aktual</th>
              <th className="p-4 pr-6 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Defisit</th>
            </tr>
          </thead>
          <tbody>
            {data?.length === 0 ? (
              <tr><td colSpan={5} className="p-10 text-center text-slate-400">Semua stok obat aman.</td></tr>
            ) : (
              data?.map((m: any) => (
                <tr key={m.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="p-4 pl-6 text-sm font-mono text-slate-500 dark:text-slate-400">{m.sku}</td>
                  <td className="p-4 text-sm font-bold text-slate-900 dark:text-white">{m.name}</td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-400 text-right">{m.min_stock}</td>
                  <td className="p-4 text-sm font-bold text-red-600 dark:text-red-400 text-right">{m.total_stock}</td>
                  <td className="p-4 pr-6 text-sm font-bold text-orange-600 dark:text-orange-400 text-right">-{m.deficit}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ExpiryTab({ branchId }: { branchId: number | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-expiry', branchId],
    queryFn: () => api.get(`/reports/expiry${branchId ? `?branch_id=${branchId}` : ''}`).then(r => r.data)
  })

  if (isLoading) return <div className="h-64 flex items-center justify-center text-slate-400">Memuat data...</div>

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-lg overflow-hidden">
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-xl flex items-center justify-center">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Peringatan Kadaluarsa</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Batch obat yang kadaluarsa dalam 30 hari ke depan.</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
              <th className="p-4 pl-6 text-sm font-semibold text-slate-500 dark:text-slate-400">No. Batch</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Nama Obat</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Sisa Stok</th>
              <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Tgl Expired</th>
              <th className="p-4 pr-6 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {data?.length === 0 ? (
              <tr><td colSpan={5} className="p-10 text-center text-slate-400">Tidak ada obat yang hampir kadaluarsa.</td></tr>
            ) : (
              data?.map((b: any) => (
                <tr key={b.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="p-4 pl-6 text-sm font-mono font-medium text-slate-900 dark:text-white">{b.batch_number}</td>
                  <td className="p-4 text-sm font-bold text-slate-900 dark:text-white">{b.medicine_name}</td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-400 text-right">{b.stock}</td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-400">{b.expired_at}</td>
                  <td className="p-4 pr-6 text-sm text-right">
                    {b.is_expired ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400">Telah Expired</span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400">{b.days_left} Hari Lagi</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AdvancedTab({ branchId }: { branchId: number | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-advanced', branchId],
    queryFn: () => api.get(`/reports/advanced${branchId ? `?branch_id=${branchId}` : ''}`).then(r => r.data)
  })

  if (isLoading) return <div className="h-64 flex items-center justify-center text-slate-400">Memuat analitik lanjutan...</div>

  return (
    <div className="space-y-6">
      
      {/* Top Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Terlaris */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-6 shadow-lg">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-emerald-500" /> Top 10 Obat Terlaris
          </h3>
          <div className="space-y-3">
            {data?.top_medicines?.map((med: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center text-xs">#{i+1}</div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{med.name}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{med.sku}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{med.total_sold} unit</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Rp {(med.total_revenue/1000000).toFixed(1)}M</p>
                </div>
              </div>
            ))}
            {data?.top_medicines?.length === 0 && <p className="text-sm text-slate-400 text-center py-4">Belum ada data penjualan.</p>}
          </div>
        </div>

        {/* Slow Moving */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-6 shadow-lg">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <PackageMinus className="w-5 h-5 text-amber-500" /> Obat Kurang Laku (Slow Moving)
          </h3>
          <p className="text-xs text-slate-500 mb-4">Stok tersedia tapi terjual &lt; 5 dalam 30 hari terakhir.</p>
          <div className="space-y-3">
            {data?.slow_moving?.map((med: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{med.name}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{med.sku}</p>
                </div>
                <div className="flex gap-4 text-right shrink-0">
                  <div>
                    <p className="text-[10px] text-slate-400 mb-0.5">Sisa Stok</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{med.stock}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 mb-0.5">Terjual</p>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-500">{med.recent_sales}</p>
                  </div>
                </div>
              </div>
            ))}
            {data?.slow_moving?.length === 0 && <p className="text-sm text-slate-400 text-center py-4">Semua stok obat bergerak cepat! 🎉</p>}
          </div>
        </div>
      </div>

      {/* Heatmap (BarChart placeholder for hours) */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-6 shadow-lg h-80">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
          <Clock className="w-5 h-5 text-blue-500" /> Heatmap Jam Paling Ramai
        </h3>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data?.hourly_sales || []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorHour" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-slate-200)" opacity={0.2} />
            <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} tickFormatter={v => `${v}:00`} />
            <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
            <Area yAxisId="left" type="monotone" dataKey="total_trx" name="Jumlah Transaksi" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorHour)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Branch Revenue Comparison */}
      {data?.branch_revenue && data.branch_revenue.length > 0 && (
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-6 shadow-lg">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
            <BarChart3 className="w-5 h-5 text-indigo-500" /> Perbandingan Omzet Antar Cabang
          </h3>
          <div className="grid gap-4">
            {data.branch_revenue.map((br: any, i: number) => {
              const maxRev = data.branch_revenue[0].total_revenue;
              const percent = (br.total_revenue / maxRev) * 100;
              return (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-32 shrink-0 text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">{br.branch_name}</div>
                  <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={HARMONY_SPRING} className="h-full bg-indigo-500 rounded-full" />
                  </div>
                  <div className="w-24 shrink-0 text-right text-sm font-bold text-slate-900 dark:text-white">Rp {(br.total_revenue/1000000).toFixed(1)}M</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

    </div>
  )
}
