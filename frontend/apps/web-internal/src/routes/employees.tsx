import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit2, Trash2, Users, X, Shield, Check } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/employees')({
  component: EmployeesPage,
})

function EmployeesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('Karyawan')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any>(null)
  const island = useDynamicIsland()

  // Form State
  const [formData, setFormData] = useState<{
    name: string
    email: string
    password?: string
    role: string
    is_active: boolean
  }>({
    name: '',
    email: '',
    password: '',
    role: 'apoteker_pelaksana',
    is_active: true
  })

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
  }, [])

  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees-list'],
    queryFn: () => api.get('/users').then(r => r.data),
    enabled: isMounted,
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => editingEmployee 
      ? api.put(`/users/${editingEmployee.id}`, data)
      : api.post('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees-list'] })
      closeModal()
      island.show('success', 'Data karyawan berhasil disimpan')
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Terjadi kesalahan')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees-list'] })
      island.show('success', 'Akun berhasil dinonaktifkan')
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Gagal menonaktifkan akun')
    }
  })

  const openModal = (employee = null) => {
    setEditingEmployee(employee)
    if (employee) {
      setFormData({
        name: employee.name,
        email: employee.email,
        password: '', // Leave blank on edit unless changing
        role: employee.role,
        is_active: employee.is_active
      })
    } else {
      setFormData({ name: '', email: '', password: '', role: 'apoteker_pelaksana', is_active: true })
    }
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingEmployee(null)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    // Avoid sending empty password on edit
    const payload = { ...formData }
    if (editingEmployee && !payload.password) {
      delete payload.password
    }
    saveMutation.mutate(payload)
  }

  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }

  const filteredEmployees = employees?.filter((e: any) => 
    e.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    e.email.toLowerCase().includes(searchQuery.toLowerCase())
  ) || []

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        {/* Filter Bar */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <AppleSearchInput 
              value={searchQuery}
              onChange={(val) => setSearchQuery(val)}
              placeholder="Cari karyawan (Nama / Username / Jabatan)..."
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => openModal()}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold rounded-2xl shadow-lg transition-colors"
          >
            <Plus className="w-5 h-5" /> Tambah Karyawan
          </motion.button>
        </div>

        {/* Data Table Container */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <th className="p-4 pl-6 text-sm font-semibold text-slate-500 dark:text-slate-400">Nama</th>
                  <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Email</th>
                  <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Role</th>
                  <th className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Status</th>
                  <th className="p-4 pr-6 text-sm font-semibold text-slate-500 dark:text-slate-400 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                        Memuat data...
                      </div>
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400">
                      <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      Belum ada data karyawan.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp: any) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={emp.id} 
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <td className="p-4 pl-6 text-sm font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        {emp.name}
                      </td>
                      <td className="p-4 text-sm text-slate-600 dark:text-slate-400">{emp.email}</td>
                      <td className="p-4 text-sm">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-100 dark:border-blue-800/50">
                          <Shield className="w-3 h-3" /> {emp.role.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4 text-sm">
                        {emp.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                            <Check className="w-3 h-3" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400">
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="p-4 pr-6 text-right space-x-2">
                        <button onClick={() => openModal(emp)} className="p-2 text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors opacity-0 group-hover:opacity-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => { if(confirm('Nonaktifkan akun ini?')) deleteMutation.mutate(emp.id) }} className="p-2 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Center Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl"
              onClick={closeModal}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={HARMONY_SPRING}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-500" />
                  {editingEmployee ? 'Edit Data Karyawan' : 'Tambah Karyawan'}
                </h3>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Nama Lengkap</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email (Login)</label>
                  <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Password {editingEmployee && '(Kosongkan jika tidak diubah)'}</label>
                  <input type="password" required={!editingEmployee} minLength={8} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Role / Hak Akses</label>
                  <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none">
                    <option value="owner">Owner / Pemilik</option>
                    <option value="pj_apoteker">Penanggung Jawab Apoteker</option>
                    <option value="apoteker_pelaksana">Apoteker Pelaksana / Kasir</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                  <button type="button" onClick={closeModal} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={saveMutation.isPending} className="px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold rounded-xl shadow-lg transition-colors">
                    {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Karyawan'}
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
