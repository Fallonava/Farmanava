import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, Clock, Plus, Users, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/schedules')({
  component: SchedulesPage,
})

function SchedulesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const island = useDynamicIsland()

  const [currentDate, setCurrentDate] = useState(new Date())
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    user_id: '',
    shift_id: '',
    date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: shifts } = useQuery({
    queryKey: ['shifts-list'],
    queryFn: () => api.get('/shifts').then(r => r.data),
    enabled: isMounted,
  })

  const { data: employees } = useQuery({
    queryKey: ['employees-list'],
    queryFn: () => api.get('/employees').then(r => r.data),
    enabled: isMounted,
  })

  const { data: schedules, isLoading: schedulesLoading } = useQuery({
    queryKey: ['schedules-list', currentDate.getMonth() + 1, currentDate.getFullYear()],
    queryFn: () => api.get('/schedules', { 
      params: { month: currentDate.getMonth() + 1, year: currentDate.getFullYear() } 
    }).then(r => r.data),
    enabled: isMounted,
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.post('/schedules', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules-list'] })
      closeDrawer()
      island.show('success', 'Jadwal shift berhasil disimpan')
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Terjadi kesalahan')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/schedules/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules-list'] })
      island.show('success', 'Jadwal dihapus')
    }
  })

  const openDrawer = (dateStr?: string) => {
    setFormData({
      user_id: '',
      shift_id: '',
      date: dateStr || new Date().toISOString().split('T')[0]
    })
    setIsDrawerOpen(true)
  }

  const closeDrawer = () => setIsDrawerOpen(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  // Calendar Logic
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay()
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]

  return (
    <div className="relative min-h-screen">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[10%] -left-[10%] w-[40%] h-[50%] rounded-full bg-violet-400/10 dark:bg-violet-900/20 blur-[120px]" />
        <div className="absolute bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-full bg-fuchsia-400/10 dark:bg-fuchsia-900/20 blur-[120px]" />
      </div>

      <div className="relative p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-violet-500 to-fuchsia-600 rounded-2xl shadow-lg shadow-violet-500/30">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              Jadwal Shift
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Pengaturan rostering dan shift karyawan harian.</p>
          </div>
          <div className="flex gap-3 items-start">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => openDrawer()}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-2xl shadow-lg transition-colors"
            >
              <Plus className="w-5 h-5" /> Tetapkan Shift
            </motion.button>
          </div>
        </div>

        {/* Calendar Control */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-4 rounded-3xl shadow-sm flex items-center justify-between">
          <button 
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
            className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors text-slate-600 dark:text-slate-300"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button 
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
            className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors text-slate-600 dark:text-slate-300"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden p-6">
          <div className="grid grid-cols-7 gap-4 mb-4">
            {['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(day => (
              <div key={day} className="text-center text-xs font-bold text-slate-500 uppercase tracking-wider">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-4">
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[120px] rounded-2xl bg-slate-50/50 dark:bg-slate-800/10 border border-transparent" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dateNum = i + 1
              const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(dateNum).padStart(2, '0')}`
              const daySchedules = schedules?.filter((s: any) => s.date === dateStr) || []
              
              return (
                <div key={dateNum} className="min-h-[120px] p-3 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-500/50 transition-colors group cursor-pointer" onClick={() => openDrawer(dateStr)}>
                  <div className="flex justify-between items-start mb-2">
                    <span className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold ${new Date().getDate() === dateNum && new Date().getMonth() === currentDate.getMonth() ? 'bg-violet-600 text-white shadow-md shadow-violet-500/30' : 'text-slate-700 dark:text-slate-300 group-hover:bg-violet-100 dark:group-hover:bg-violet-500/20'}`}>
                      {dateNum}
                    </span>
                    <Plus className="w-4 h-4 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="space-y-1.5 mt-2 max-h-[100px] overflow-y-auto scrollbar-hide">
                    {daySchedules.map((schedule: any) => (
                      <div key={schedule.id} onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(schedule.id); }} className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400 flex items-center justify-between group/item hover:border-red-200 dark:hover:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <span className="truncate flex-1">{schedule.user.name}</span>
                        <span className="text-violet-600 dark:text-violet-400 font-bold ml-1">{schedule.shift.name}</span>
                        <X className="w-3 h-3 text-red-500 opacity-0 group-hover/item:opacity-100 transition-opacity ml-1" />
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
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
                    <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2"><Clock className="w-5 h-5 text-violet-500" /> Atur Shift</h2>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Tetapkan karyawan ke shift tertentu.</p>
                  </div>
                  <button onClick={closeDrawer} className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 rounded-xl"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                  <form id="shiftForm" onSubmit={handleSave} className="space-y-5">
                    
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Tanggal</label>
                      <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-violet-500" />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Karyawan</label>
                      <select required value={formData.user_id} onChange={e => setFormData({...formData, user_id: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-violet-500">
                        <option value="" disabled>Pilih Karyawan</option>
                        {employees?.map((emp: any) => (
                          <option key={emp.id} value={emp.id}>{emp.name} ({emp.role})</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Shift</label>
                      <div className="grid gap-3">
                        {shifts?.map((shift: any) => (
                          <label key={shift.id} className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${formData.shift_id == shift.id ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-violet-300'}`}>
                            <input type="radio" name="shift" value={shift.id} checked={formData.shift_id == shift.id} onChange={e => setFormData({...formData, shift_id: e.target.value})} className="text-violet-600 focus:ring-violet-500" required />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{shift.name}</p>
                              <p className="text-xs text-slate-500">{shift.start_time.slice(0,5)} - {shift.end_time.slice(0,5)}</p>
                            </div>
                          </label>
                        ))}
                        {shifts?.length === 0 && (
                          <p className="text-sm text-red-500">Belum ada template shift. Buat via API/Database terlebih dahulu.</p>
                        )}
                      </div>
                    </div>

                  </form>
                </div>
                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-3">
                  <button type="button" onClick={closeDrawer} className="py-3.5 text-slate-600 dark:text-slate-300 font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors">Batal</button>
                  <button form="shiftForm" type="submit" disabled={saveMutation.isPending} className="py-3.5 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl shadow-lg shadow-violet-500/30 transition-colors">
                    {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Jadwal'}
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
