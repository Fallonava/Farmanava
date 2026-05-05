import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeftRight, Plus, X, ChevronRight, Check, Clock, Truck, XCircle } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/transfers')({
  component: TransfersPage,
})

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending:    { label: 'Menunggu',   color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',    icon: Clock },
  approved:   { label: 'Disetujui', color: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',         icon: Check },
  in_transit: { label: 'Dikirim',   color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400', icon: Truck },
  received:   { label: 'Diterima',  color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400', icon: Check },
  rejected:   { label: 'Ditolak',   color: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',             icon: XCircle },
}

function TransfersPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('Transfer Stok')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const island = useDynamicIsland()

  const [formData, setFormData] = useState({
    from_branch_id: '',
    to_branch_id: '',
    medicine_id: '',
    quantity: '',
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

  const { data: transfers, isLoading } = useQuery({
    queryKey: ['stock-transfers', statusFilter],
    queryFn: () => api.get(`/stock-transfers${statusFilter ? `?status=${statusFilter}` : ''}`).then(r => r.data),
    enabled: isMounted,
    refetchInterval: 30_000,
  })

  const { data: branches } = useQuery({
    queryKey: ['branches-list'],
    queryFn: () => api.get('/branches').then(r => r.data),
    enabled: isMounted,
  })

  const { data: medicines } = useQuery({
    queryKey: ['medicines-list'],
    queryFn: () => api.get('/medicines').then(r => r.data),
    enabled: isMounted,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/stock-transfers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] })
      setIsModalOpen(false)
      setFormData({ from_branch_id: '', to_branch_id: '', medicine_id: '', quantity: '', notes: '' })
      island.show('success', 'Permintaan transfer berhasil dibuat')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal membuat transfer'),
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action, notes }: { id: number; action: string; notes?: string }) =>
      api.patch(`/stock-transfers/${id}`, { action, notes }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] })
      const labels: Record<string, string> = { approve: 'Transfer disetujui ✓', reject: 'Transfer ditolak', receive: 'Stok diterima & dicatat ✓' }
      island.show('success', labels[vars.action] || 'Berhasil')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal melakukan aksi'),
  })

  const isOwner = user?.role === 'owner'

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Transfer Stok Antar Cabang</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Kelola perpindahan stok obat antar lokasi apotek.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={HARMONY_SPRING}
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus className="w-5 h-5" /> Buat Transfer
          </motion.button>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex gap-2 p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit flex-wrap">
          {[
            { id: '', label: 'Semua' },
            { id: 'pending', label: 'Menunggu' },
            { id: 'in_transit', label: 'Dikirim' },
            { id: 'received', label: 'Diterima' },
            { id: 'rejected', label: 'Ditolak' },
          ].map(tab => (
            <button key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Transfer List */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 bg-white/60 dark:bg-slate-900/60 rounded-3xl animate-pulse" />
            ))
          ) : transfers?.length === 0 ? (
            <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400">
              <ArrowLeftRight className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="text-sm">Belum ada data transfer.</p>
            </div>
          ) : transfers?.map((t: any) => {
            const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.pending
            const StatusIcon = cfg.icon
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={HARMONY_SPRING}
                className="bg-white/85 dark:bg-slate-900/60 backdrop-blur-xl border border-white/70 dark:border-slate-800 rounded-3xl p-5 shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Route Visualization */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="text-center shrink-0">
                      <p className="text-xs text-slate-400 mb-0.5">Dari</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{t.from_branch?.city || t.from_branch?.name}</p>
                    </div>
                    <div className="flex items-center gap-1 text-slate-300">
                      <div className="w-8 h-px bg-slate-200 dark:bg-slate-700" />
                      <ArrowLeftRight className="w-4 h-4 text-blue-400" />
                      <div className="w-8 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <div className="text-center shrink-0">
                      <p className="text-xs text-slate-400 mb-0.5">Ke</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{t.to_branch?.city || t.to_branch?.name}</p>
                    </div>
                  </div>

                  {/* Medicine + Qty */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{t.medicine?.name}</p>
                    <p className="text-xs text-slate-400">{t.medicine?.sku} · <span className="font-bold text-blue-600 dark:text-blue-400">{t.quantity} unit</span></p>
                  </div>

                  {/* Status + Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${cfg.color}`}>
                      <StatusIcon className="w-3 h-3" />{cfg.label}
                    </span>

                    {/* Owner actions */}
                    {isOwner && t.status === 'pending' && (
                      <>
                        <button
                          onClick={() => actionMutation.mutate({ id: t.id, action: 'approve' })}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors"
                        >Setujui</button>
                        <button
                          onClick={() => actionMutation.mutate({ id: t.id, action: 'reject' })}
                          className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-500/20 dark:text-red-400 text-xs font-bold rounded-xl transition-colors"
                        >Tolak</button>
                      </>
                    )}

                    {t.status === 'in_transit' && (
                      <button
                        onClick={() => actionMutation.mutate({ id: t.id, action: 'receive' })}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors"
                      >Konfirmasi Terima</button>
                    )}
                  </div>
                </div>

                {/* Meta */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-xs text-slate-400">
                  <span>Oleh: <span className="font-medium text-slate-600 dark:text-slate-300">{t.requester?.name}</span></span>
                  {t.approver && <span>Disetujui: <span className="font-medium text-slate-600 dark:text-slate-300">{t.approver.name}</span></span>}
                  <span>{new Date(t.created_at).toLocaleString('id-ID')}</span>
                  {t.notes && <span className="italic">"{t.notes}"</span>}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl" onClick={() => setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 24 }}
              transition={HARMONY_SPRING}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-blue-500" /> Buat Transfer Stok
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={e => { e.preventDefault(); createMutation.mutate(formData) }} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dari Cabang</label>
                    <select required value={formData.from_branch_id} onChange={e => setFormData({...formData, from_branch_id: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none text-sm">
                      <option value="" disabled>-- Pilih --</option>
                      {branches?.map((b: any) => <option key={b.id} value={b.id}>{b.city || b.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ke Cabang</label>
                    <select required value={formData.to_branch_id} onChange={e => setFormData({...formData, to_branch_id: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none text-sm">
                      <option value="" disabled>-- Pilih --</option>
                      {branches?.map((b: any) => <option key={b.id} value={b.id}>{b.city || b.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Obat</label>
                  <select required value={formData.medicine_id} onChange={e => setFormData({...formData, medicine_id: e.target.value})}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none text-sm">
                    <option value="" disabled>-- Pilih obat --</option>
                    {medicines?.map((m: any) => <option key={m.id} value={m.id}>{m.sku} - {m.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Jumlah (unit)</label>
                    <input required type="number" min="1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catatan</label>
                    <input type="text" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})}
                      placeholder="Opsional" className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={createMutation.isPending}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-colors">
                    {createMutation.isPending ? 'Memproses...' : 'Buat Transfer'}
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
