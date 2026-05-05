import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Activity, User, Package, Clock, Search, Building2, Filter, ChevronLeft, ChevronRight, Shield, ArrowLeftRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'
import { HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/logs')({
  component: LogsPage,
})

const EVENT_COLORS: Record<string, string> = {
  created: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20',
  updated: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20',
  deleted: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-500/10 border-red-200 dark:border-red-500/20',
}
const EVENT_LABELS: Record<string, string> = {
  created: '✦ Dibuat',
  updated: '✎ Diubah',
  deleted: '✕ Dihapus',
}
const MODEL_ICONS: Record<string, any> = {
  Medicine:      Package,
  User:          User,
  Branch:        Building2,
  StockTransfer: ArrowLeftRight,
}

function getModelIcon(subjectType: string) {
  const key = Object.keys(MODEL_ICONS).find(k => subjectType?.includes(k))
  return key ? MODEL_ICONS[key] : Activity
}
function getModelLabel(subjectType: string) {
  const parts = subjectType?.split('\\') ?? []
  const name = parts[parts.length - 1] ?? 'Record'
  const labels: Record<string, string> = {
    Medicine: 'Obat', User: 'Karyawan', Branch: 'Cabang',
    MedicineBatch: 'Batch Stok', StockTransfer: 'Transfer Stok',
  }
  return labels[name] ?? name
}

function LogsPage() {
  const router = useRouter()
  const [activeMenu, setActiveMenu] = useState('Log Aktivitas')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [page, setPage] = useState(1)

  const [filters, setFilters] = useState({
    search: '', event: '', causer_id: '', subject_type: '', date_from: '', date_to: '',
  })
  const [appliedFilters, setAppliedFilters] = useState({ ...filters })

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

  const buildParams = () => {
    const p: Record<string, any> = { page }
    if (appliedFilters.event)        p.event        = appliedFilters.event
    if (appliedFilters.causer_id)    p.causer_id    = appliedFilters.causer_id
    if (appliedFilters.subject_type) p.subject_type = appliedFilters.subject_type
    if (appliedFilters.date_from)    p.date_from    = appliedFilters.date_from
    if (appliedFilters.date_to)      p.date_to      = appliedFilters.date_to
    if (appliedFilters.search)       p.search       = appliedFilters.search
    return p
  }

  const { data, isLoading } = useQuery({
    queryKey: ['activity-logs', appliedFilters, page],
    queryFn: () => api.get('/activity-logs', { params: buildParams() }).then(r => r.data),
    enabled: isMounted,
    staleTime: 15_000,
  })

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1) }
  const resetFilters = () => {
    const blank = { search: '', event: '', causer_id: '', subject_type: '', date_from: '', date_to: '' }
    setFilters(blank); setAppliedFilters(blank); setPage(1)
  }
  const hasActiveFilters = Object.values(appliedFilters).some(Boolean)

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-500" /> Log Aktivitas
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Pantau semua perubahan data sistem secara real-time.
              {data?.total ? <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">{data.total.toLocaleString('id-ID')} total entri</span> : null}
            </p>
          </div>
        </div>

        {/* ── Filter Panel ─────────────────────────────────────────── */}
        <div className="bg-white/85 dark:bg-slate-900/60 backdrop-blur-xl border border-white/70 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Filter</span>
            {hasActiveFilters && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 text-xs font-bold rounded-full">
                Aktif
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <AppleSearchInput 
                value={filters.search}
                onChange={(val) => setFilters({ ...filters, search: val })}
                placeholder="Cari log berdasarkan aksi, user, atau entitas..."
              />
            </div>

            {/* Event Type */}
            <select value={filters.event} onChange={e => setFilters({ ...filters, event: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none">
              <option value="">Semua Aksi</option>
              <option value="created">Dibuat</option>
              <option value="updated">Diubah</option>
              <option value="deleted">Dihapus</option>
            </select>

            {/* Model Type */}
            <select value={filters.subject_type} onChange={e => setFilters({ ...filters, subject_type: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none">
              <option value="">Semua Modul</option>
              <option value="Medicine">Obat</option>
              <option value="User">Karyawan</option>
              <option value="Branch">Cabang</option>
              <option value="StockTransfer">Transfer Stok</option>
            </select>

            {/* Causer (User) */}
            <select value={filters.causer_id} onChange={e => setFilters({ ...filters, causer_id: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 appearance-none">
              <option value="">Semua Pengguna</option>
              {data?.causers?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            {/* Date From */}
            <input type="date" value={filters.date_from} onChange={e => setFilters({ ...filters, date_from: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />

            {/* Date To */}
            <input type="date" value={filters.date_to} onChange={e => setFilters({ ...filters, date_to: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="flex gap-2 justify-end pt-1">
            {hasActiveFilters && (
              <button onClick={resetFilters}
                className="px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                Reset
              </button>
            )}
            <motion.button onClick={applyFilters} whileTap={{ scale: 0.96 }} transition={HARMONY_SPRING}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 transition-colors">
              Terapkan Filter
            </motion.button>
          </div>
        </div>

        {/* ── Log List ─────────────────────────────────────────────── */}
        <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400">
              <div className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                Memuat log aktivitas...
              </div>
            </div>
          ) : data?.data?.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Activity className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Tidak ada aktivitas ditemukan.</p>
              {hasActiveFilters && <p className="text-sm mt-1">Coba ubah filter pencarian.</p>}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data?.data?.map((log: any, idx: number) => {
                  const SubjectIcon = getModelIcon(log.subject_type)
                  const eventColor = EVENT_COLORS[log.event] ?? EVENT_COLORS.updated
                  const properties = log.properties?.attributes || {}
                  const old = log.properties?.old || {}

                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...HARMONY_SPRING, delay: idx * 0.015 }}
                      className="p-5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-9 h-9 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                          <SubjectIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${eventColor}`}>
                              {EVENT_LABELS[log.event] ?? log.event}
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {getModelLabel(log.subject_type)}
                            </span>
                            {log.description && (
                              <span className="text-sm text-slate-500 dark:text-slate-400 truncate">{log.description}</span>
                            )}
                          </div>

                          {/* Changed attributes diff */}
                          {Object.keys(properties).length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {Object.entries(properties).map(([key, val]: any) => (
                                <span key={key}
                                  className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md border border-slate-200 dark:border-slate-700">
                                  <span className="font-bold text-slate-500">{key}:</span>
                                  {old[key] !== undefined ? (
                                    <>
                                      <span className="line-through text-red-400 dark:text-red-500">{String(old[key])}</span>
                                      <span className="text-slate-400">→</span>
                                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">{String(val)}</span>
                                    </>
                                  ) : (
                                    <span>{String(val)}</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-2 flex items-center gap-4 text-xs text-slate-400 dark:text-slate-500">
                            <span className="flex items-center gap-1">
                              <Shield className="w-3 h-3" />
                              {log.causer?.name || 'System'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(log.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </AnimatePresence>
          )}

          {/* Pagination */}
          {data?.last_page > 1 && (
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Halaman {data.current_page} dari {data.last_page}
                <span className="ml-2 text-xs">({data.total.toLocaleString('id-ID')} total)</span>
              </p>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button disabled={page >= data.last_page} onClick={() => setPage(p => p + 1)}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
