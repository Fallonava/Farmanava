import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCcw, ShoppingBag, Receipt, ArrowRight, PackageOpen } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/returns')({
  component: ReturnsPage,
})

function ReturnsPage() {
  const router = useRouter()
  const island = useDynamicIsland()
  const [isMounted, setIsMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<'sales' | 'purchases'>('sales')

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: salesReturns, isLoading: isLoadingSales } = useQuery({
    queryKey: ['sales-returns'],
    queryFn: () => api.get('/returns/sales').then(r => r.data.data),
    enabled: isMounted && activeTab === 'sales',
  })

  const { data: purchaseReturns, isLoading: isLoadingPurchases } = useQuery({
    queryKey: ['purchase-returns'],
    queryFn: () => api.get('/returns/purchases').then(r => r.data.data),
    enabled: isMounted && activeTab === 'purchases',
  })

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <RefreshCcw className="w-8 h-8 text-orange-500" /> Manajemen Retur
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Kelola pengembalian barang dari pelanggan maupun ke supplier.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-max">
        <button 
          onClick={() => setActiveTab('sales')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'sales' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
        >
          <Receipt className="w-4 h-4" /> Retur Penjualan (Dari Pelanggan)
        </button>
        <button 
          onClick={() => setActiveTab('purchases')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'purchases' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
        >
          <ShoppingBag className="w-4 h-4" /> Retur Pembelian (Ke PBF)
        </button>
      </div>

      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-[2rem] shadow-sm overflow-hidden min-h-[400px]">
        {activeTab === 'sales' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-800/20 text-xs uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4 pl-6">Tanggal</th>
                  <th className="p-4">No. Retur</th>
                  <th className="p-4">Transaksi Kasir</th>
                  <th className="p-4 text-right">Nilai Refund (Rp)</th>
                  <th className="p-4 text-center pr-6">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingSales ? (
                  <tr><td colSpan={5} className="p-10 text-center text-slate-500">Memuat data...</td></tr>
                ) : salesReturns?.length === 0 ? (
                  <tr><td colSpan={5} className="p-10 text-center text-slate-400">Belum ada riwayat retur penjualan.</td></tr>
                ) : salesReturns?.map((r: any) => (
                  <tr key={r.id} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="p-4 pl-6 font-medium text-slate-600 dark:text-slate-300">{r.return_date}</td>
                    <td className="p-4 font-bold text-slate-900 dark:text-white">{r.return_number}</td>
                    <td className="p-4 text-sm font-mono text-slate-500">TRX-{r.transaction_id}</td>
                    <td className="p-4 text-right font-black text-rose-600 dark:text-rose-400">{Number(r.total_amount).toLocaleString('id-ID')}</td>
                    <td className="p-4 pr-6 text-center">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-xs font-bold rounded-lg uppercase">Selesai</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-800/20 text-xs uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4 pl-6">Tanggal</th>
                  <th className="p-4">No. Retur</th>
                  <th className="p-4">Faktur Kulakan</th>
                  <th className="p-4 text-right">Nilai Kembali (Rp)</th>
                  <th className="p-4 text-center pr-6">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingPurchases ? (
                  <tr><td colSpan={5} className="p-10 text-center text-slate-500">Memuat data...</td></tr>
                ) : purchaseReturns?.length === 0 ? (
                  <tr><td colSpan={5} className="p-10 text-center text-slate-400">Belum ada riwayat retur pembelian.</td></tr>
                ) : purchaseReturns?.map((r: any) => (
                  <tr key={r.id} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="p-4 pl-6 font-medium text-slate-600 dark:text-slate-300">{r.return_date}</td>
                    <td className="p-4 font-bold text-slate-900 dark:text-white">{r.return_number}</td>
                    <td className="p-4 text-sm font-mono text-slate-500">PO-{r.purchase_id}</td>
                    <td className="p-4 text-right font-black text-emerald-600 dark:text-emerald-400">{Number(r.total_amount).toLocaleString('id-ID')}</td>
                    <td className="p-4 pr-6 text-center">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-xs font-bold rounded-lg uppercase">Selesai</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
