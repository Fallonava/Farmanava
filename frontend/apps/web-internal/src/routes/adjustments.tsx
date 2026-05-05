import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SlidersHorizontal, Plus, X, ArrowUpRight, ArrowDownRight, Equal, Shield, AlertTriangle } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/adjustments')({
  component: AdjustmentsPage,
})

const REASON_LABELS: Record<string, string> = {
  damaged: 'Rusak / Tidak Layak Jual',
  expired: 'Kadaluarsa Fisik',
  lost: 'Hilang / Selisih Kurang',
  found: 'Ditemukan / Selisih Lebih',
  correction: 'Koreksi Data',
  return_supplier: 'Retur ke Supplier',
  other: 'Lainnya',
}

function AdjustmentsPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('Penyesuaian Stok')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const island = useDynamicIsland()

  const [formData, setFormData] = useState({
    medicine_batch_id: '',
    type: 'subtract',
    quantity: '',
    reason: 'lost',
    notes: '',
  })

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
  }, [])

  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }

  const { data: adjustments, isLoading } = useQuery({
    queryKey: ['stock-adjustments', statusFilter],
    queryFn: () => api.get(`/stock-adjustments${statusFilter ? `?status=${statusFilter}` : ''}`).then(r => r.data),
    enabled: isMounted,
  })

  const { data: batches } = useQuery({
    queryKey: ['available-batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
    enabled: isMounted,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/stock-adjustments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] })
      setIsModalOpen(false)
      setFormData({ medicine_batch_id: '', type: 'subtract', quantity: '', reason: 'lost', notes: '' })
      island.show('success', 'Penyesuaian stok berhasil disimpan')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal menyimpan penyesuaian'),
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action, notes }: { id: number; action: string; notes?: string }) =>
      api.patch(`/stock-adjustments/${id}`, { action, notes }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] })
      island.show('success', vars.action === 'approve' ? 'Penyesuaian disetujui' : 'Penyesuaian ditolak')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal melakukan aksi'),
  })

  const isOwner = user?.role === 'owner'

  const TypeIcon = (type: string) => {
    if (type === 'add') return <ArrowUpRight className="w-4 h-4 text-emerald-500" />
    if (type === 'subtract') return <ArrowDownRight className="w-4 h-4 text-red-500" />
    return <Equal className="w-4 h-4 text-blue-500" />
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-6 h-6 text-blue-500" /> Penyesuaian Stok
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Koreksi stok karena rusak, kadaluarsa, atau selisih opname.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={HARMONY_SPRING}
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus className="w-5 h-5" /> Buat Penyesuaian
          </motion.button>
        </div>

        {/* Status Filter */}
        <div className="flex gap-2 p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit flex-wrap">
          {[{ id: '', label: 'Semua' }, { id: 'pending', label: 'Menunggu Approval' }, { id: 'approved', label: 'Disetujui' }, { id: 'rejected', label: 'Ditolak' }].map(tab => (
            <button key={tab.id} onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${statusFilter === tab.id ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 bg-white/60 dark:bg-slate-900/60 rounded-3xl animate-pulse" />)
          ) : adjustments?.length === 0 ? (
            <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400">
              <SlidersHorizontal className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="text-sm">Belum ada data penyesuaian stok.</p>
            </div>
          ) : adjustments?.map((adj: any) => (
            <motion.div
              key={adj.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={HARMONY_SPRING}
              className="bg-white/85 dark:bg-slate-900/60 backdrop-blur-xl border border-white/70 dark:border-slate-800 rounded-3xl p-5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                
                {/* Branch Info */}
                <div className="w-32 shrink-0">
                  <p className="text-xs text-slate-400 mb-0.5">Cabang</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{adj.branch?.city || adj.branch?.name}</p>
                </div>

                {/* Medicine & Batch */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{adj.medicine?.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Batch: <span className="font-mono">{adj.batch?.batch_number || '-'}</span></p>
                  <p className="text-[11px] text-slate-400 mt-1 inline-flex items-center gap-1">Alasan: <span className="font-medium text-slate-600 dark:text-slate-300">{REASON_LABELS[adj.reason] || adj.reason}</span></p>
                </div>

                {/* Qty Change */}
                <div className="flex items-center gap-4 shrink-0 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400">Sebelum</p>
                    <p className="text-sm font-bold">{adj.quantity_before}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    {TypeIcon(adj.type)}
                    <span className={`text-xs font-black ${adj.quantity_change > 0 ? 'text-emerald-500' : adj.quantity_change < 0 ? 'text-red-500' : 'text-blue-500'}`}>
                      {adj.quantity_change > 0 ? '+' : ''}{adj.quantity_change}
                    </span>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400">Sesudah</p>
                    <p className="text-sm font-bold">{adj.quantity_after}</p>
                  </div>
                </div>

                {/* Status & Actions */}
                <div className="w-36 shrink-0 flex flex-col items-end gap-2">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    adj.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                    adj.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400' :
                    'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                  }`}>
                    {adj.status === 'approved' ? 'Disetujui' : adj.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                  </span>

                  {isOwner && adj.status === 'pending' && (
                    <div className="flex gap-1.5 mt-1">
                      <button onClick={() => actionMutation.mutate({ id: adj.id, action: 'approve' })}
                        className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-500 transition-colors">Setuju</button>
                      <button onClick={() => actionMutation.mutate({ id: adj.id, action: 'reject' })}
                        className="px-3 py-1.5 bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 text-xs font-bold rounded-xl hover:bg-red-200 dark:hover:bg-red-500/30 transition-colors">Tolak</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Meta */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-xs text-slate-400">
                <span>Dibuat: <span className="font-medium text-slate-600 dark:text-slate-300">{adj.creator?.name}</span></span>
                {adj.approver && <span>Disetujui: <span className="font-medium text-slate-600 dark:text-slate-300">{adj.approver.name}</span></span>}
                <span>{new Date(adj.created_at).toLocaleString('id-ID')}</span>
                {adj.notes && <span className="italic">"{adj.notes}"</span>}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl" onClick={() => setIsModalOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 24 }}
              transition={HARMONY_SPRING}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-blue-500" /> Buat Penyesuaian
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={e => { e.preventDefault(); createMutation.mutate(formData) }} className="p-6 space-y-4">
                {!isOwner && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl flex gap-3 text-amber-800 dark:text-amber-400 mb-2">
                    <Shield className="w-5 h-5 shrink-0" />
                    <p className="text-xs leading-relaxed">Penyesuaian stok oleh staf akan berstatus <strong>Pending</strong> dan membutuhkan persetujuan Owner sebelum stok berubah.</p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pilih Batch (Berdasarkan Stok Terkini)</label>
                  <select required value={formData.medicine_batch_id} onChange={e => setFormData({...formData, medicine_batch_id: e.target.value})}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm">
                    <option value="" disabled>-- Pilih Batch Obat --</option>
                    {batches?.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.medicine?.name} | Batch: {b.batch_number} | Sisa Stok: {b.stock}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tipe Penyesuaian</label>
                    <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm">
                      <option value="subtract">Kurangi Stok</option>
                      <option value="add">Tambah Stok</option>
                      <option value="set">Set Jadi Nilai Baru</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Jumlah (Unit)</label>
                    <input required type="number" min="0" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Alasan Penyesuaian</label>
                  <select value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm">
                    {Object.entries(REASON_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catatan Detail (Opsional)</label>
                  <input type="text" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} placeholder="Penjelasan tambahan..."
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={createMutation.isPending} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-colors">
                    {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
