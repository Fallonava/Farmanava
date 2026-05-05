import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ShieldAlert, Download, FileText, FileSpreadsheet } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/sipnap')({
  component: SipnapPage,
})

function SipnapPage() {
  const router = useRouter()
  const island = useDynamicIsland()
  const [isMounted, setIsMounted] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7))

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: sipnapData = [], isLoading } = useQuery({
    queryKey: ['reports-sipnap', selectedMonth],
    queryFn: () => api.get(`/reports/sipnap?month=${selectedMonth}`).then(r => r.data),
    enabled: isMounted,
  })

  const exportCSV = () => {
    if (!sipnapData.length) return;
    const header = ['Kode SKU,Nama Obat,Golongan,Satuan,Stok Awal,Pemasukan,Pengeluaran,Stok Akhir']
    const rows = sipnapData.map((d: any) => `"${d.sku}","${d.name}","${d.classification}","${d.unit}",${d.start_balance},${d.total_in},${d.total_out},${d.end_balance}`)
    const csvContent = "data:text/csv;charset=utf-8," + [header, ...rows].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `Laporan_SIPNAP_${selectedMonth}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    island.show('success', 'Laporan SIPNAP berhasil diunduh.')
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-rose-600" /> Pelaporan SIPNAP
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Laporan khusus mutasi Narkotika, Psikotropika, dan Prekursor.</p>
        </div>
        <div className="flex items-center gap-3">
          <input 
            type="month" 
            value={selectedMonth} 
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
          />
          <button onClick={exportCSV} disabled={sipnapData.length === 0} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/30 transition-colors flex items-center gap-2 disabled:opacity-50">
            <FileSpreadsheet className="w-4 h-4" /> Export Excel/CSV
          </button>
        </div>
      </div>

      {/* Main List */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-[2rem] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/50 flex items-center gap-3">
           <FileText className="w-5 h-5 text-slate-400" />
           <h2 className="text-lg font-bold text-slate-900 dark:text-white">Buku Mutasi SIPNAP — {new Date(selectedMonth + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/20 text-xs uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-100 dark:border-slate-800">
                <th className="p-4 pl-6">Obat</th>
                <th className="p-4">Golongan</th>
                <th className="p-4 text-center">Satuan</th>
                <th className="p-4 text-center text-slate-400">Stok Awal</th>
                <th className="p-4 text-center text-emerald-600 dark:text-emerald-400">Pemasukan</th>
                <th className="p-4 text-center text-rose-600 dark:text-rose-400">Pengeluaran</th>
                <th className="p-4 text-right pr-6 font-bold text-blue-600 dark:text-blue-400">Stok Akhir</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-slate-50 dark:border-slate-800/50">
                    <td className="p-4 pl-6"><div className="w-48 h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-20 h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4 pr-6"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 ml-auto rounded animate-pulse" /></td>
                  </tr>
                ))
              ) : sipnapData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-400">
                    <ShieldAlert className="w-16 h-16 mx-auto mb-4 opacity-20" />
                    <p className="text-lg">Tidak ada data mutasi Narkotika/Psikotropika di bulan ini.</p>
                  </td>
                </tr>
              ) : sipnapData.map((d: any) => (
                <motion.tr key={d.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 pl-6 text-sm font-bold text-slate-900 dark:text-white">
                    {d.name} <span className="block text-[11px] font-mono font-medium text-slate-400 mt-0.5">{d.sku}</span>
                  </td>
                  <td className="p-4 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    {d.classification}
                  </td>
                  <td className="p-4 text-sm text-slate-500 text-center font-medium">{d.unit}</td>
                  <td className="p-4 text-sm text-slate-500 text-center">{d.start_balance}</td>
                  <td className="p-4 text-sm text-emerald-600 dark:text-emerald-400 text-center font-bold">+{d.total_in}</td>
                  <td className="p-4 text-sm text-rose-600 dark:text-rose-400 text-center font-bold">-{d.total_out}</td>
                  <td className="p-4 pr-6 text-right font-black text-blue-600 dark:text-blue-400 text-lg">
                    {d.end_balance}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
