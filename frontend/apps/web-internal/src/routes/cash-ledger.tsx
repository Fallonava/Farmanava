import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Wallet, Plus, TrendingUp, TrendingDown, FileText, ArrowRight, Save, X } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/cash-ledger')({
  component: CashLedgerPage,
})

function CashLedgerPage() {
  const router = useRouter()
  const island = useDynamicIsland()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const [showModal, setShowModal] = useState(false)
  
  // Date Range
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setDate(1) // Start of month
    return d.toISOString().slice(0, 10)
  })
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10))

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: ledgerData, isLoading } = useQuery({
    queryKey: ['cash-ledger', startDate, endDate],
    queryFn: () => api.get(`/cash-ledgers?start=${startDate}&end=${endDate}`).then(r => r.data),
    enabled: isMounted,
  })

  const [form, setForm] = useState({
    type: 'out',
    category: 'operational',
    amount: '',
    description: ''
  })

  const submitMutation = useMutation({
    mutationFn: (data: any) => api.post('/cash-ledgers', data),
    onSuccess: () => {
      island.show('success', 'Jurnal berhasil dicatat!')
      setShowModal(false)
      setForm({ type: 'out', category: 'operational', amount: '', description: '' })
      queryClient.invalidateQueries({ queryKey: ['cash-ledger'] })
    },
    onError: () => island.show('error', 'Gagal mencatat jurnal')
  })

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  const summary = ledgerData?.summary || { total_in: 0, total_out: 0, net_profit: 0 }
  const profitColor = summary.net_profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <Wallet className="w-8 h-8 text-indigo-600" /> Buku Kas (Jurnal Keuangan)
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Lacak semua pendapatan dan pengeluaran operasional apotek.</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" />
          <span className="text-slate-400">-</span>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" />
          <button onClick={() => setShowModal(true)} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 transition-colors flex items-center gap-2">
            <Plus className="w-4 h-4" /> Catat Manual
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-[2rem] shadow-sm">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-12 h-12 bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-2xl flex items-center justify-center"><TrendingUp className="w-6 h-6" /></div>
             <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Total Pemasukan</p>
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">Rp {Number(summary.total_in).toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-[2rem] shadow-sm">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-12 h-12 bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 rounded-2xl flex items-center justify-center"><TrendingDown className="w-6 h-6" /></div>
             <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Total Pengeluaran</p>
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">Rp {Number(summary.total_out).toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-[2rem] shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-bl-full" />
          <div className="flex items-center gap-4 mb-4 relative z-10">
             <div className="w-12 h-12 bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 rounded-2xl flex items-center justify-center"><Wallet className="w-6 h-6" /></div>
             <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Laba Bersih Harian</p>
          </div>
          <p className={`text-3xl font-black relative z-10 ${profitColor}`}>Rp {Number(summary.net_profit).toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* Main List */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-[2rem] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/50 flex items-center gap-3">
           <FileText className="w-5 h-5 text-slate-400" />
           <h2 className="text-lg font-bold text-slate-900 dark:text-white">Riwayat Transaksi</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/20 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800">
                <th className="p-4 pl-6">Tanggal</th>
                <th className="p-4">Deskripsi</th>
                <th className="p-4 text-center">Kategori</th>
                <th className="p-4 text-center">Jenis</th>
                <th className="p-4 text-right pr-6">Nominal (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="p-10 text-center text-slate-500">Memuat jurnal kas...</td></tr>
              ) : ledgerData?.ledgers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-16 text-center text-slate-400">
                    <Wallet className="w-16 h-16 mx-auto mb-4 opacity-20" />
                    <p className="text-lg">Tidak ada transaksi di rentang tanggal ini.</p>
                  </td>
                </tr>
              ) : ledgerData?.ledgers.map((l: any) => (
                <motion.tr key={l.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 pl-6 text-sm text-slate-500 font-medium">
                    {new Date(l.created_at).toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'})}
                    <span className="block text-[11px] mt-0.5">{new Date(l.created_at).toLocaleTimeString('id-ID')}</span>
                  </td>
                  <td className="p-4">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{l.description}</p>
                    {l.user && <p className="text-[11px] text-slate-400 mt-0.5">Oleh: {l.user.name}</p>}
                  </td>
                  <td className="p-4 text-center">
                    <span className="px-2.5 py-1 text-[10px] font-bold uppercase bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 rounded-lg">{l.category}</span>
                  </td>
                  <td className="p-4 text-center">
                    {l.type === 'in' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-xs font-bold rounded-lg"><TrendingUp className="w-3 h-3" /> MASUK</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 text-xs font-bold rounded-lg"><TrendingDown className="w-3 h-3" /> KELUAR</span>
                    )}
                  </td>
                  <td className={`p-4 pr-6 text-right font-black text-lg ${l.type === 'in' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {l.type === 'in' ? '+' : '-'}{Number(l.amount).toLocaleString('id-ID')}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Entry Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Catat Manual</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setForm({...form, type: 'in'})} className={`p-4 rounded-xl border-2 font-bold flex flex-col items-center gap-2 transition-all ${form.type === 'in' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10' : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-slate-800'}`}>
                  <TrendingUp className="w-6 h-6" /> PEMASUKAN
                </button>
                <button onClick={() => setForm({...form, type: 'out'})} className={`p-4 rounded-xl border-2 font-bold flex flex-col items-center gap-2 transition-all ${form.type === 'out' ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-500/10' : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-slate-800'}`}>
                  <TrendingDown className="w-6 h-6" /> PENGELUARAN
                </button>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">Kategori</label>
                <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {form.type === 'in' ? (
                    <>
                      <option value="sales">Penjualan (Luar Sistem)</option>
                      <option value="other">Lain-lain</option>
                    </>
                  ) : (
                    <>
                      <option value="operational">Operasional (Listrik, Air, Internet)</option>
                      <option value="salary">Gaji Karyawan</option>
                      <option value="purchase">Pembelian (Luar Sistem)</option>
                      <option value="other">Lain-lain</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">Nominal (Rp)</label>
                <input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl" placeholder="Contoh: 150000" />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">Keterangan</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl resize-none" rows={3} placeholder="Contoh: Bayar listrik bulan Mei" />
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
              <button 
                onClick={() => submitMutation.mutate(form)} 
                disabled={!form.amount || !form.description || submitMutation.isPending}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition-colors disabled:opacity-50"
              >
                Simpan
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
