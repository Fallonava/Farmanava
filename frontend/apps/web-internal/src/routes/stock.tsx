import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, ArchiveRestore, X, Package, Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'

export const Route = createFileRoute('/stock')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      q: typeof search.q === 'string' ? search.q : '',
      page: typeof search.page === 'number' ? search.page : 1,
    }
  },
  component: StockPage,
})

function StockPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  
  const searchParams = Route.useSearch()
  const setFilter = (key: string, value: string | number) => {
    router.navigate({
      search: (prev: any) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }),
      replace: true
    })
  }

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const island = useDynamicIsland()

  // Form State
  const [formData, setFormData] = useState({
    medicine_id: '',
    batch_number: '',
    purchase_price: '',
    stock: '',
    expired_at: ''
  })

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: paginationData, isLoading: batchesLoading } = useQuery({
    queryKey: ['batches-list-paginated', searchParams.q, searchParams.page],
    queryFn: () => api.get('/batches', { 
      params: { search: searchParams.q, page: searchParams.page, per_page: 15 } 
    }).then(r => r.data),
    enabled: isMounted,
    staleTime: 10_000,
  })

  const { data: medicines } = useQuery({
    queryKey: ['medicines-list'], // Required for the dropdown
    queryFn: () => api.get('/medicines', { params: { per_page: 500 } }).then(r => r.data.data || r.data), // Get a large list or use a searchable dropdown
    enabled: isMounted,
    staleTime: 60_000,
  })

  const batches = paginationData?.data || []
  const meta = paginationData || { current_page: 1, last_page: 1, total: 0 }

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.post('/batches', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches-list-paginated'] })
      queryClient.invalidateQueries({ queryKey: ['medicines-list'] }) 
      closeDrawer()
      island.show('success', 'Stok berhasil ditambahkan')
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Terjadi kesalahan')
    }
  })

  const openDrawer = () => {
    const randomBatch = `BCH-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`
    setFormData({ medicine_id: '', batch_number: randomBatch, purchase_price: '', stock: '', expired_at: '' })
    setIsDrawerOpen(true)
  }

  const closeDrawer = () => setIsDrawerOpen(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="relative min-h-screen">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-900/20 blur-[120px]" />
        <div className="absolute top-[30%] -left-[10%] w-[40%] h-[60%] rounded-full bg-teal-400/10 dark:bg-teal-900/20 blur-[120px]" />
      </div>

      <div className="relative p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl shadow-lg shadow-emerald-500/30">
                <ArchiveRestore className="w-6 h-6 text-white" />
              </div>
              Stok Masuk
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Catat penerimaan barang (batch) untuk perbaruan stok langsung.</p>
          </div>
          <div className="flex gap-3 items-start">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={openDrawer}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/30 transition-colors"
            >
              <Plus className="w-5 h-5" /> Terima Barang
            </motion.button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <AppleSearchInput 
              value={searchParams.q}
              onChange={(val) => setFilter('q', val)}
              placeholder="Cari histori masuk (Nama Obat, SKU, No. Batch)..."
            />
          </div>
        </div>

        {/* Data Table Container */}
        <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[500px]">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 backdrop-blur-sm sticky top-0 z-10">
                  <th className="p-4 pl-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Tgl Terima</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">No. Batch</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">SKU & Nama Obat</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Qty</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">HPP / Unit</th>
                  <th className="p-4 pr-6 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Tgl Expired</th>
                </tr>
              </thead>
              <tbody>
                {batchesLoading ? (
                  <tr><td colSpan={6} className="p-12 text-center text-slate-400"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                ) : batches.length === 0 ? (
                  <tr><td colSpan={6} className="p-16 text-center text-slate-400"><ArchiveRestore className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-semibold text-lg">Belum ada histori penerimaan barang.</p></td></tr>
                ) : (
                  batches.map((batch: any) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={batch.id} 
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="p-4 pl-6 text-sm text-slate-500 dark:text-slate-400 font-medium">{batch.received_at}</td>
                      <td className="p-4 text-sm font-mono font-bold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/20">{batch.batch_number}</td>
                      <td className="p-4">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{batch.medicine_name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{batch.medicine_sku}</p>
                      </td>
                      <td className="p-4 text-sm font-black text-emerald-600 dark:text-emerald-400 text-right text-lg">+{batch.stock}</td>
                      <td className="p-4 text-sm font-bold text-slate-600 dark:text-slate-400 text-right">Rp {Number(batch.purchase_price).toLocaleString('id-ID')}</td>
                      <td className="p-4 pr-6 text-sm text-right">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">
                          <Calendar className="w-3.5 h-3.5 text-rose-500" /> {batch.expired_at}
                        </span>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
            <p className="text-xs font-semibold text-slate-500">Menampilkan {batches.length} dari {meta.total} histori masuk</p>
            <div className="flex items-center gap-2">
              <button disabled={meta.current_page === 1} onClick={() => setFilter('page', meta.current_page - 1)} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-50 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300 px-4">Halaman {meta.current_page} dari {meta.last_page}</span>
              <button disabled={meta.current_page === meta.last_page || meta.last_page === 0} onClick={() => setFilter('page', meta.current_page + 1)} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-50 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>

        {/* Side Drawer */}
        <AnimatePresence>
          {isDrawerOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={closeDrawer} />
              <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={HARMONY_SPRING} className="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col border-l border-slate-200 dark:border-slate-800">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2"><ArchiveRestore className="w-5 h-5 text-emerald-500" /> Terima Barang</h2>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Form input batch masuk baru.</p>
                  </div>
                  <button onClick={closeDrawer} className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 rounded-xl"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                  <form id="stockForm" onSubmit={handleSave} className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Pilih Obat *</label>
                      <select required value={formData.medicine_id} onChange={e => setFormData({...formData, medicine_id: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500">
                        <option value="" disabled>-- Cari & Pilih Obat --</option>
                        {medicines?.map((m: any) => (
                          <option key={m.id} value={m.id}>{m.sku} - {m.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">No. Batch *</label>
                        <input required type="text" value={formData.batch_number} onChange={e => setFormData({...formData, batch_number: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-emerald-500" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Tgl Expired *</label>
                        <input required type="date" value={formData.expired_at} onChange={e => setFormData({...formData, expired_at: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Harga Beli (HPP) *</label>
                        <input required type="number" value={formData.purchase_price} onChange={e => setFormData({...formData, purchase_price: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Qty Tambahan *</label>
                        <input required type="number" min="1" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="w-full p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-xl font-black text-emerald-700 dark:text-emerald-400 outline-none focus:ring-2 focus:ring-emerald-500" />
                      </div>
                    </div>
                  </form>
                </div>
                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-3">
                  <button type="button" onClick={closeDrawer} className="py-3.5 text-slate-600 dark:text-slate-300 font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors">Batal</button>
                  <button form="stockForm" type="submit" disabled={saveMutation.isPending} className="py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-colors">
                    {saveMutation.isPending ? 'Memproses...' : 'Simpan Stok'}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </div>
  )
}
