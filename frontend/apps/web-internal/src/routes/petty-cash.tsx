import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wallet, Plus, ArrowUpRight, ArrowDownRight, X, ChevronLeft, ChevronRight, FileText } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/petty-cash')({
  component: PettyCashPage,
})

function PettyCashPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const island = useDynamicIsland()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [currentDate, setCurrentDate] = useState(new Date())

  const [formData, setFormData] = useState({
    type: 'out',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const month = currentDate.getMonth() + 1
  const year = currentDate.getFullYear()
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]

  const { data: cashes, isLoading } = useQuery({
    queryKey: ['petty-cash-list', month, year],
    queryFn: () => api.get('/petty-cashes', { params: { month, year } }).then(r => r.data),
    enabled: isMounted,
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.post('/petty-cashes', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-list'] })
      closeDrawer()
      island.show('success', 'Catatan kas berhasil disimpan')
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Terjadi kesalahan')
    }
  })

  const openDrawer = () => {
    setFormData({ type: 'out', amount: '', description: '', date: new Date().toISOString().split('T')[0] })
    setIsDrawerOpen(true)
  }
  const closeDrawer = () => setIsDrawerOpen(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  const totalIn = cashes?.filter((c: any) => c.type === 'in').reduce((sum: number, c: any) => sum + Number(c.amount), 0) || 0
  const totalOut = cashes?.filter((c: any) => c.type === 'out').reduce((sum: number, c: any) => sum + Number(c.amount), 0) || 0
  const balance = totalIn - totalOut

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[30%] -right-[10%] w-[60%] h-[60%] rounded-full bg-yellow-400/10 dark:bg-yellow-900/20 blur-[120px]" />
      </div>

      <div className="relative p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-2xl shadow-lg shadow-yellow-500/30">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              Kas Kecil Cabang
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Catat operasional harian cabang (listrik, kebersihan, dll).</p>
          </div>
          <div className="flex gap-3 items-start">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={openDrawer}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-2xl shadow-lg transition-colors"
            >
              <Plus className="w-5 h-5" /> Catat Transaksi
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex items-center justify-between col-span-1 md:col-span-3">
            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Periode {monthNames[month - 1]} {year}</h2>
            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors">
              <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
            <p className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2"><ArrowUpRight className="w-4 h-4 text-emerald-500" /> Pemasukan (Top Up)</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">Rp {totalIn.toLocaleString('id-ID')}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
            <p className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2"><ArrowDownRight className="w-4 h-4 text-red-500" /> Pengeluaran</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">Rp {totalOut.toLocaleString('id-ID')}</p>
          </div>
          <div className="bg-gradient-to-br from-yellow-500 to-amber-600 p-6 rounded-3xl shadow-lg shadow-yellow-500/30 text-white">
            <p className="text-sm font-bold text-yellow-100 uppercase">Sisa Saldo Kas</p>
            <p className="text-4xl font-black mt-2">Rp {balance.toLocaleString('id-ID')}</p>
          </div>
        </div>

        {/* Data List */}
        <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[400px]">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 backdrop-blur-sm">
                  <th className="p-4 pl-6 text-xs font-bold text-slate-500 uppercase">Tanggal & Dibuat Oleh</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase">Tipe</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase">Deskripsi</th>
                  <th className="p-4 pr-6 text-xs font-bold text-slate-500 uppercase text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={4} className="p-12 text-center text-slate-400"><div className="w-8 h-8 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                ) : cashes?.length === 0 ? (
                  <tr><td colSpan={4} className="p-16 text-center text-slate-400"><FileText className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-semibold text-lg">Belum ada transaksi kas bulan ini.</p></td></tr>
                ) : (
                  cashes?.map((c: any) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={c.id} 
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="p-4 pl-6">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{c.date}</p>
                        <p className="text-[11px] font-mono text-slate-400 mt-1">{c.user?.name}</p>
                      </td>
                      <td className="p-4">
                        {c.type === 'in' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><ArrowUpRight className="w-3.5 h-3.5" /> Top Up (In)</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400"><ArrowDownRight className="w-3.5 h-3.5" /> Keluar (Out)</span>
                        )}
                      </td>
                      <td className="p-4 text-sm font-medium text-slate-600 dark:text-slate-400">{c.description}</td>
                      <td className="p-4 pr-6 text-lg font-black text-slate-900 dark:text-white text-right">Rp {Number(c.amount).toLocaleString('id-ID')}</td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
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
                    <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2"><Wallet className="w-5 h-5 text-yellow-500" /> Catat Kas</h2>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Catat uang masuk/keluar kas operasional cabang.</p>
                  </div>
                  <button onClick={closeDrawer} className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 rounded-xl"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                  <form id="cashForm" onSubmit={handleSave} className="space-y-5">
                    
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Tanggal</label>
                      <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-yellow-500" />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Jenis</label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={`flex flex-col items-center justify-center p-4 border rounded-xl cursor-pointer transition-colors ${formData.type === 'in' ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                          <input type="radio" name="type" value="in" checked={formData.type === 'in'} onChange={e => setFormData({...formData, type: e.target.value})} className="hidden" />
                          <ArrowUpRight className="w-6 h-6 mb-1" />
                          <span className="font-bold">Kas Masuk</span>
                        </label>
                        <label className={`flex flex-col items-center justify-center p-4 border rounded-xl cursor-pointer transition-colors ${formData.type === 'out' ? 'bg-red-50 dark:bg-red-500/10 border-red-500 text-red-700 dark:text-red-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                          <input type="radio" name="type" value="out" checked={formData.type === 'out'} onChange={e => setFormData({...formData, type: e.target.value})} className="hidden" />
                          <ArrowDownRight className="w-6 h-6 mb-1" />
                          <span className="font-bold">Kas Keluar</span>
                        </label>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Nominal (Rp)</label>
                      <input type="number" min="0" required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xl font-black outline-none focus:ring-2 focus:ring-yellow-500" />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Deskripsi Kegiatan/Pembelian</label>
                      <textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-yellow-500 placeholder-slate-400" placeholder="Misal: Bayar iuran sampah bulan Juni, Beli token listrik..."></textarea>
                    </div>

                  </form>
                </div>
                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-3">
                  <button type="button" onClick={closeDrawer} className="py-3.5 text-slate-600 dark:text-slate-300 font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors">Batal</button>
                  <button form="cashForm" type="submit" disabled={saveMutation.isPending} className="py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl shadow-lg transition-colors">
                    {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Kas'}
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
