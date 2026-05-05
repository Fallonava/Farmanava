import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Building2, Plus, X, MapPin, Users, TrendingUp, ShoppingCart, AlertTriangle, CheckCircle2, Edit3, Trash2, Phone } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/branches')({
  component: BranchesPage,
})

const emptyForm = { name: '', address: '', phone: '', city: '', license_number: '', is_active: true }

function BranchesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('Cabang')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState<any>(null)
  const [formData, setFormData] = useState({ ...emptyForm })
  const island = useDynamicIsland()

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

  const { data: branches, isLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: () => api.get('/branches').then(r => r.data),
    enabled: isMounted,
  })

  const { data: hqStats } = useQuery({
    queryKey: ['hq-stats'],
    queryFn: () => api.get('/hq/stats').then(r => r.data),
    enabled: isMounted,
    refetchInterval: 60000,
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => editingBranch
      ? api.put(`/branches/${editingBranch.id}`, data)
      : api.post('/branches', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
      queryClient.invalidateQueries({ queryKey: ['hq-stats'] })
      closeModal()
      island.show('success', 'Data cabang berhasil disimpan')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Terjadi kesalahan')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/branches/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
      queryClient.invalidateQueries({ queryKey: ['hq-stats'] })
      island.show('success', 'Cabang berhasil dihapus')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Cabang tidak dapat dihapus')
  })

  const openModal = (branch?: any) => {
    setEditingBranch(branch || null)
    setFormData(branch ? {
      name: branch.name, address: branch.address || '', phone: branch.phone || '',
      city: branch.city || '', license_number: branch.license_number || '', is_active: branch.is_active
    } : { ...emptyForm })
    setIsModalOpen(true)
  }

  const closeModal = () => { setIsModalOpen(false); setEditingBranch(null) }

  const handleSave = (e: React.FormEvent) => { e.preventDefault(); saveMutation.mutate(formData) }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manajemen Cabang</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Kelola semua cabang apotek dalam jaringan Farmanava.</p>
          </div>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => openModal()}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus className="w-5 h-5" /> Tambah Cabang
          </motion.button>
        </div>

        {/* HQ Summary Cards */}
        {hqStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Cabang', value: hqStats.total_branches, icon: Building2, color: 'blue' },
              { label: 'Omzet Hari Ini', value: `Rp ${Number(hqStats.total_today_revenue).toLocaleString('id-ID')}`, icon: TrendingUp, color: 'emerald' },
              { label: 'Transaksi Hari Ini', value: hqStats.total_today_transactions, icon: ShoppingCart, color: 'violet' },
              { label: 'Total Karyawan', value: branches?.reduce((s: number, b: any) => s + b.users_count, 0) || 0, icon: Users, color: 'amber' },
            ].map((stat) => (
              <motion.div key={stat.label} whileHover={{ scale: 1.02 }} transition={HARMONY_SPRING}
                className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-5 rounded-3xl shadow-lg"
              >
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">{stat.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{stat.value}</p>
              </motion.div>
            ))}
          </div>
        )}

        {/* Branches Grid */}
        {isLoading ? (
          <div className="h-48 flex items-center justify-center text-slate-400">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3" />
            Memuat data cabang...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {branches?.map((branch: any) => (
              <motion.div key={branch.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={HARMONY_SPRING}
                className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-lg overflow-hidden group"
              >
                {/* Card Header */}
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-tight">{branch.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {branch.city || '—'}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${branch.is_active
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                    : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                  }`}>
                    {branch.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>

                {/* KPI */}
                <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800">
                  <div className="p-4 text-center">
                    <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                      {Number(branch.today_revenue) > 0 ? `${(branch.today_revenue / 1000).toFixed(0)}k` : '—'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Omzet Hari Ini</p>
                  </div>
                  <div className="p-4 text-center">
                    <p className="text-lg font-extrabold text-blue-600 dark:text-blue-400">{branch.today_transactions}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Transaksi</p>
                  </div>
                  <div className="p-4 text-center">
                    <p className={`text-lg font-extrabold ${branch.low_stock_count > 0 ? 'text-red-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {branch.low_stock_count}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Stok Kritis</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Users className="w-3.5 h-3.5" />
                    <span>{branch.users_count} Karyawan</span>
                    {branch.phone && (
                      <><span className="mx-1">·</span><Phone className="w-3.5 h-3.5" /><span>{branch.phone}</span></>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openModal(branch)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { if (confirm('Hapus cabang ini?')) deleteMutation.mutate(branch.id) }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl"
              onClick={closeModal}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={HARMONY_SPRING}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-500" />
                  {editingBranch ? 'Edit Cabang' : 'Tambah Cabang Baru'}
                </h3>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                {[
                  { key: 'name', label: 'Nama Cabang', placeholder: 'Farmanava Purwokerto', required: true },
                  { key: 'city', label: 'Kota', placeholder: 'Purwokerto', required: false },
                  { key: 'address', label: 'Alamat Lengkap', placeholder: 'Jl. Kesehatan No. 1...', required: false },
                  { key: 'phone', label: 'No. Telepon', placeholder: '0281-555001', required: false },
                  { key: 'license_number', label: 'No. Izin Apotek (SIA)', placeholder: 'SIA/2024/001', required: false },
                ].map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{field.label}</label>
                    <input
                      required={field.required}
                      type="text"
                      placeholder={field.placeholder}
                      value={(formData as any)[field.key]}
                      onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Status Aktif</label>
                  <motion.button type="button"
                    onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                  >
                    <motion.div animate={{ x: formData.is_active ? 24 : 4 }} transition={HARMONY_SPRING}
                      className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-md"
                    />
                  </motion.button>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                  <button type="button" onClick={closeModal} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={saveMutation.isPending}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-colors"
                  >
                    {saveMutation.isPending ? 'Menyimpan...' : editingBranch ? 'Simpan Perubahan' : 'Tambah Cabang'}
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
