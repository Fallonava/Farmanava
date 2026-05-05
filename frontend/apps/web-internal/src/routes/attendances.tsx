import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Clock, CheckCircle2, AlertCircle, Play, Square, MapPin } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/attendances')({
  component: AttendancesPage,
})

function AttendancesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const island = useDynamicIsland()
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }

    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const { data: todayData, isLoading } = useQuery({
    queryKey: ['attendance-today'],
    queryFn: () => api.get('/attendances/today').then(r => r.data).catch(e => {
      if (e.response?.status === 404) return null
      throw e
    }),
    enabled: isMounted,
  })

  const clockInMutation = useMutation({
    mutationFn: () => api.post('/attendances/clock-in'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance-today'] })
      island.show('success', 'Berhasil Clock-In!')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal Clock-In')
  })

  const clockOutMutation = useMutation({
    mutationFn: () => api.post('/attendances/clock-out'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance-today'] })
      island.show('success', 'Berhasil Clock-Out! Terima kasih.')
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal Clock-Out')
  })

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  const schedule = todayData?.schedule
  const attendance = todayData?.attendance

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-6">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] rounded-full bg-blue-400/10 dark:bg-blue-900/20 blur-[100px]" />
        <div className="absolute bottom-[20%] right-[20%] w-[30%] h-[30%] rounded-full bg-indigo-400/10 dark:bg-indigo-900/20 blur-[100px]" />
      </div>

      <div className="relative w-full max-w-md bg-white/80 dark:bg-slate-900/60 backdrop-blur-3xl border border-white/60 dark:border-slate-800 rounded-[3rem] p-8 shadow-xl text-center">
        
        <h1 className="text-xl font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Absensi Harian</h1>
        
        {/* Live Clock */}
        <div className="my-8">
          <div className="text-6xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
            {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div className="text-lg font-medium text-slate-500 dark:text-slate-400 mt-2">
            {time.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {isLoading ? (
          <div className="py-10"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
        ) : !schedule ? (
          <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-200 dark:border-slate-700">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 dark:text-slate-300 font-bold">Anda tidak memiliki jadwal shift hari ini.</p>
            <p className="text-sm text-slate-500 mt-1">Silakan hubungi manager jika ini adalah kesalahan.</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="text-left">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Shift Anda</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{schedule.shift.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{schedule.shift.start_time.slice(0,5)} - {schedule.shift.end_time.slice(0,5)}</p>
                <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 mt-1 justify-end font-medium">
                  <MapPin className="w-3 h-3" /> Area Apotek (Geofence OK)
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Waktu Masuk</p>
                <p className={`text-xl font-black ${attendance?.clock_in ? 'text-slate-900 dark:text-white' : 'text-slate-300 dark:text-slate-700'}`}>
                  {attendance?.clock_in ? new Date(attendance.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                </p>
              </div>
              <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Waktu Pulang</p>
                <p className={`text-xl font-black ${attendance?.clock_out ? 'text-slate-900 dark:text-white' : 'text-slate-300 dark:text-slate-700'}`}>
                  {attendance?.clock_out ? new Date(attendance.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                </p>
              </div>
            </div>

            {!attendance?.clock_in ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => clockInMutation.mutate()}
                disabled={clockInMutation.isPending}
                className="w-full flex items-center justify-center gap-3 py-5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xl rounded-2xl shadow-lg shadow-blue-500/30 transition-all disabled:opacity-70"
              >
                {clockInMutation.isPending ? 'Merekam...' : <><Play className="w-6 h-6 fill-current" /> CLOCK IN</>}
              </motion.button>
            ) : !attendance?.clock_out ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => clockOutMutation.mutate()}
                disabled={clockOutMutation.isPending}
                className="w-full flex items-center justify-center gap-3 py-5 bg-amber-500 hover:bg-amber-400 text-white font-black text-xl rounded-2xl shadow-lg shadow-amber-500/30 transition-all disabled:opacity-70"
              >
                {clockOutMutation.isPending ? 'Merekam...' : <><Square className="w-6 h-6 fill-current" /> CLOCK OUT</>}
              </motion.button>
            ) : (
              <div className="w-full flex items-center justify-center gap-3 py-5 bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-black text-xl rounded-2xl">
                <CheckCircle2 className="w-6 h-6" /> SELESAI
              </div>
            )}
            
            {attendance?.status === 'late' && (
              <p className="text-sm font-bold text-red-500 mt-4 flex items-center justify-center gap-1">
                <AlertCircle className="w-4 h-4" /> Anda tercatat terlambat hari ini.
              </p>
            )}

          </div>
        )}

      </div>
    </div>
  )
}
