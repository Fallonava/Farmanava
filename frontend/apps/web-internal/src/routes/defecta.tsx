import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { PackageOpen, Download, ShoppingBag, ArrowRight, AlertTriangle } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/defecta')({
  component: DefectaPage,
})

function DefectaPage() {
  const router = useRouter()
  const island = useDynamicIsland()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: defects = [], isLoading } = useQuery({
    queryKey: ['reports-defecta'],
    queryFn: () => api.get('/reports/low-stock').then(r => r.data),
    enabled: isMounted,
  })

  const exportCSV = () => {
    if (!defects.length) return;
    const header = ['SKU,Nama Obat,Kategori,Satuan,Stok Saat Ini,Stok Minimum,Defisit (Kekurangan)']
    const rows = defects.map((d: any) => `${d.sku},"${d.name}","${d.category}","${d.unit}",${d.total_stock},${d.min_stock},${d.deficit}`)
    const csvContent = "data:text/csv;charset=utf-8," + [header, ...rows].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `Buku_Defekta_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    island.show('success', 'Buku Defekta berhasil diekspor ke CSV')
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <PackageOpen className="w-8 h-8 text-rose-500" /> Buku Defekta Digital (Auto-PO)
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Daftar obat yang mendekati atau di bawah batas stok minimum.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={exportCSV} disabled={defects.length === 0} className="px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={() => router.navigate({ to: '/purchases' })} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors flex items-center gap-2">
            Kulakan Sekarang <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats/Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-[2rem] shadow-sm">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 rounded-2xl flex items-center justify-center"><AlertTriangle className="w-6 h-6" /></div>
             <div>
               <p className="text-sm font-semibold text-slate-500 uppercase">Item Defekta</p>
               <p className="text-3xl font-black text-slate-900 dark:text-white">{defects.length}</p>
             </div>
          </div>
        </div>
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-[2rem] shadow-sm md:col-span-2 flex items-center">
           <p className="text-slate-600 dark:text-slate-300 font-medium">Buku Defekta cerdas mendeteksi sisa stok di apotek yang membutuhkan kulakan ulang (Restock). Segera buat faktur pembelian sebelum stok benar-benar habis.</p>
        </div>
      </div>

      {/* Main List */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-[2rem] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daftar Kebutuhan Kulakan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/20 text-xs uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-100 dark:border-slate-800">
                <th className="p-4 pl-6">Kode SKU</th>
                <th className="p-4">Nama Item</th>
                <th className="p-4 text-center">Satuan</th>
                <th className="p-4 text-center">Stok Min.</th>
                <th className="p-4 text-center">Stok Aktual</th>
                <th className="p-4 text-right pr-6">Status Defisit</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-slate-50 dark:border-slate-800/50">
                    <td className="p-4 pl-6"><div className="w-16 h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-48 h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4"><div className="w-10 h-4 bg-slate-200 dark:bg-slate-700 mx-auto rounded animate-pulse" /></td>
                    <td className="p-4 pr-6"><div className="w-20 h-6 bg-slate-200 dark:bg-slate-700 ml-auto rounded-full animate-pulse" /></td>
                  </tr>
                ))
              ) : defects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-400">
                    <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-20" />
                    <p className="text-lg">Stok aman. Tidak ada item dalam buku defekta.</p>
                  </td>
                </tr>
              ) : defects.map((d: any) => (
                <motion.tr key={d.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                  <td className="p-4 pl-6 text-sm font-mono text-slate-500">{d.sku}</td>
                  <td className="p-4 text-sm font-bold text-slate-900 dark:text-white">
                    {d.name} <span className="block text-[11px] font-medium text-slate-400 mt-0.5">{d.category}</span>
                  </td>
                  <td className="p-4 text-sm text-slate-500 text-center font-medium">{d.unit}</td>
                  <td className="p-4 text-sm text-slate-500 text-center font-bold">{d.min_stock}</td>
                  <td className="p-4 text-center">
                    <span className={`inline-flex items-center justify-center min-w-[2.5rem] h-8 px-2 rounded-xl text-sm font-bold ${d.total_stock <= 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'}`}>
                      {d.total_stock}
                    </span>
                  </td>
                  <td className="p-4 pr-6 text-right">
                    <span className="px-3 py-1 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold rounded-full">
                      Kurang {d.deficit} {d.unit}
                    </span>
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
