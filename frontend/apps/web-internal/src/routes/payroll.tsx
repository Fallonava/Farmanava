import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Banknote, Users, CheckCircle2, ChevronLeft, ChevronRight, Calculator, FileText } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/payroll')({
  component: PayrollPage,
})

function PayrollPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const island = useDynamicIsland()
  
  const [currentDate, setCurrentDate] = useState(new Date())

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const month = currentDate.getMonth() + 1
  const year = currentDate.getFullYear()
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]

  const { data: payrolls, isLoading } = useQuery({
    queryKey: ['payrolls-list', month, year],
    queryFn: () => api.get('/payrolls', { params: { month, year } }).then(r => r.data),
    enabled: isMounted,
  })

  const generateMutation = useMutation({
    mutationFn: () => api.post('/payrolls/generate', { month, year }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payrolls-list'] })
      island.show('success', 'Payroll berhasil di-generate berdasarkan absensi!')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal generate payroll')
  })

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] -right-[10%] w-[50%] h-[50%] rounded-full bg-orange-400/10 dark:bg-orange-900/20 blur-[120px]" />
        <div className="absolute bottom-[10%] -left-[10%] w-[40%] h-[50%] rounded-full bg-amber-400/10 dark:bg-amber-900/20 blur-[120px]" />
      </div>

      <div className="relative p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl shadow-lg shadow-orange-500/30">
                <Banknote className="w-6 h-6 text-white" />
              </div>
              Penggajian (Payroll)
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Hitung dan kelola gaji karyawan otomatis dari absensi.</p>
          </div>
          <div className="flex gap-3 items-start">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-2xl shadow-lg shadow-orange-500/30 transition-colors disabled:opacity-70"
            >
              <Calculator className="w-5 h-5" /> {generateMutation.isPending ? 'Menghitung...' : 'Generate Payroll'}
            </motion.button>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-4 rounded-3xl shadow-sm flex items-center justify-between max-w-md mx-auto">
          <button 
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
            className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            Periode {monthNames[month - 1]} {year}
          </h2>
          <button 
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
            className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
        </div>

        {/* Data Grid */}
        <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[400px]">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 backdrop-blur-sm">
                  <th className="p-4 pl-6 text-xs font-bold text-slate-500 uppercase">Karyawan</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Gaji Pokok</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Tunjangan Hadir</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Potongan</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Total Bersih</th>
                  <th className="p-4 pr-6 text-xs font-bold text-slate-500 uppercase text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={6} className="p-12 text-center text-slate-400"><div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                ) : payrolls?.length === 0 ? (
                  <tr><td colSpan={6} className="p-16 text-center text-slate-400"><FileText className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-semibold text-lg">Belum ada data payroll bulan ini. Silakan klik Generate.</p></td></tr>
                ) : (
                  payrolls?.map((p: any) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={p.id} 
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="p-4 pl-6">
                        <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" /> {p.user?.name}</p>
                        <p className="text-[11px] font-mono text-slate-400 mt-1 uppercase">{p.user?.role?.replace('_', ' ')}</p>
                      </td>
                      <td className="p-4 text-sm font-medium text-slate-600 dark:text-slate-400 text-right">Rp {Number(p.basic_salary).toLocaleString('id-ID')}</td>
                      <td className="p-4 text-sm font-bold text-emerald-600 dark:text-emerald-400 text-right">+ Rp {Number(p.attendance_allowance).toLocaleString('id-ID')}</td>
                      <td className="p-4 text-sm font-bold text-red-500 dark:text-red-400 text-right">- Rp {Number(p.deductions).toLocaleString('id-ID')}</td>
                      <td className="p-4 text-lg font-black text-slate-900 dark:text-white text-right">Rp {Number(p.net_salary).toLocaleString('id-ID')}</td>
                      <td className="p-4 pr-6 text-center">
                        {p.status === 'paid' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5" /> Lunas</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Draft</span>
                        )}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  )
}
