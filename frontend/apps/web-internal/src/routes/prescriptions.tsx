import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ClipboardList, Plus, X, Search, FileImage, Camera, User, UserCheck, CheckCircle2, MoreVertical, Shield } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/prescriptions')({
  component: PrescriptionsPage,
})

const STATUSES = [
  { id: 'pending', label: 'Menunggu', color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400' },
  { id: 'processing', label: 'Diproses', color: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400' },
  { id: 'ready', label: 'Disiapkan', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' },
  { id: 'completed', label: 'Diserahkan', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400' },
]

function PrescriptionsPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('E-Resep')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('active') // active, completed
  const island = useDynamicIsland()

  const [formData, setFormData] = useState({
    patient_name: '',
    patient_phone: '',
    doctor_name: '',
    notes: '',
  })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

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

  const { data: prescriptions, isLoading } = useQuery({
    queryKey: ['prescriptions'],
    queryFn: () => api.get('/prescriptions').then(r => r.data),
    enabled: isMounted,
    refetchInterval: 10000, // auto-refresh every 10s for new prescriptions
  })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => api.post('/prescriptions', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prescriptions'] })
      setIsModalOpen(false)
      setFormData({ patient_name: '', patient_phone: '', doctor_name: '', notes: '' })
      setImageFile(null)
      setImagePreview(null)
      island.show('success', 'Resep berhasil ditambahkan')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal menyimpan resep'),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => api.patch(`/prescriptions/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['prescriptions'] }),
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal mengubah status'),
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setImageFile(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('patient_name', formData.patient_name)
    fd.append('doctor_name', formData.doctor_name)
    if (formData.patient_phone) fd.append('patient_phone', formData.patient_phone)
    if (formData.notes) fd.append('notes', formData.notes)
    if (imageFile) fd.append('image', imageFile)
    createMutation.mutate(fd)
  }

  const activePrescriptions = prescriptions?.filter((p: any) => p.status !== 'completed') || []
  const completedPrescriptions = prescriptions?.filter((p: any) => p.status === 'completed') || []
  const displayList = activeTab === 'active' ? activePrescriptions : completedPrescriptions

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-blue-500" /> Manajemen E-Resep
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Alur peracikan obat dari penerimaan resep hingga diserahkan.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={HARMONY_SPRING}
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus className="w-5 h-5" /> Input Resep Baru
          </motion.button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit">
          <button onClick={() => setActiveTab('active')}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'active' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
            Sedang Berjalan ({activePrescriptions.length})
          </button>
          <button onClick={() => setActiveTab('completed')}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'completed' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
            Selesai ({completedPrescriptions.length})
          </button>
        </div>

        {/* Grid/Kanban View for Active */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-64 bg-white/60 dark:bg-slate-900/60 rounded-3xl animate-pulse" />)
          ) : displayList.length === 0 ? (
            <div className="col-span-full bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400">
              <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="text-sm">Belum ada resep {activeTab === 'active' ? 'yang sedang berjalan' : 'yang selesai'}.</p>
            </div>
          ) : (
            displayList.map((p: any) => {
              const statusInfo = STATUSES.find(s => s.id === p.status)
              return (
                <motion.div key={p.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={HARMONY_SPRING}
                  className="bg-white/85 dark:bg-slate-900/60 backdrop-blur-xl border border-white/70 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm flex flex-col h-full hover:shadow-md transition-shadow">
                  
                  {/* Photo Thumbnail */}
                  <div className="h-32 bg-slate-100 dark:bg-slate-800 relative group overflow-hidden">
                    {p.image_path ? (
                      <img src={`http://localhost:8000/storage/${p.image_path}`} alt="Resep" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
                        <FileImage className="w-8 h-8" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-md text-white text-[10px] font-mono rounded-lg">
                      {p.prescription_number}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="mb-2 flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white line-clamp-1">{p.patient_name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5"><UserCheck className="w-3 h-3" /> dr. {p.doctor_name}</p>
                      </div>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${statusInfo?.color}`}>
                        {statusInfo?.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 mt-auto pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                      <span>{new Date(p.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>{p.creator?.name}</span>
                    </p>
                  </div>

                  {/* Actions */}
                  {activeTab === 'active' && (
                    <div className="p-2 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                      {p.status === 'pending' && (
                        <button onClick={() => statusMutation.mutate({ id: p.id, status: 'processing' })} className="flex-1 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 dark:text-blue-400 text-xs font-bold rounded-xl transition-colors">
                          Mulai Proses
                        </button>
                      )}
                      {p.status === 'processing' && (
                        <button onClick={() => statusMutation.mutate({ id: p.id, status: 'ready' })} className="flex-1 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 dark:text-emerald-400 text-xs font-bold rounded-xl transition-colors">
                          Siap Diserahkan
                        </button>
                      )}
                      {p.status === 'ready' && (
                        <div className="flex-1 py-2 px-3 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          Menunggu dibayar di Kasir
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )
            })
          )}
        </div>
      </div>

      {/* Input Modal */}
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
                  <ClipboardList className="w-5 h-5 text-blue-500" /> Input Resep Baru
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nama Pasien</label>
                    <input required type="text" value={formData.patient_name} onChange={e => setFormData({...formData, patient_name: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nama Dokter</label>
                    <input required type="text" value={formData.doctor_name} onChange={e => setFormData({...formData, doctor_name: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Foto Resep Fisik</label>
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors relative overflow-hidden">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6 text-slate-500">
                        <Camera className="w-8 h-8 mb-2 opacity-50" />
                        <p className="text-sm font-medium">Klik untuk upload foto</p>
                      </div>
                    )}
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catatan Apoteker (Opsional)</label>
                  <input type="text" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} placeholder="Alergi, instruksi khusus..."
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={createMutation.isPending} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-colors">
                    {createMutation.isPending ? 'Menyimpan...' : 'Simpan Resep'}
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
