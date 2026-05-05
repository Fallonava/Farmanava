import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect, useRef } from 'react'
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion'
import {
  Home, Package, ShoppingCart, ShoppingBag, Users, Menu, Bell, Settings, LogOut, X,
  Activity, TrendingUp, DollarSign, Pill, AlertCircle, ArchiveRestore, FileText,
  MapPin, Building2, GitBranch, ChevronDown, CheckCheck, ArrowLeftRight, CheckCircle2, AlertTriangle,
  SlidersHorizontal, ClipboardList, Aperture, ChevronRight, ChevronLeft, PackageOpen, ShieldAlert, BookOpen, Wallet, RefreshCcw, Clock, Calendar, Banknote
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland } from '../contexts/DynamicIslandContext'

import { queryClient } from './__root'

const dashboardStatsQueryOptions = (branchId: number | null) => ({
  queryKey: ['dashboard-stats', branchId],
  queryFn: () => api.get(`/dashboard/stats${branchId ? `?branch_id=${branchId}` : ''}`).then(r => r.data),
  staleTime: 60_000,
})

export const Route = createFileRoute('/')({
  loader: async () => {
    if (typeof window !== 'undefined') {
      await queryClient.ensureQueryData(dashboardStatsQueryOptions(null)).catch(() => {})
    }
  },
  pendingComponent: () => (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6 animate-pulse">
      <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />)}
      </div>
    </div>
  ),
  component: Dashboard,
})

// ─── Design Tokens ────────────────────────────────────────────────────────────
// Apple 2026 / HarmonyOS Fluid Physics
const SPRING    = { type: "spring", stiffness: 400, damping: 28, mass: 0.8 }
const SPRING_LG = { type: "spring", stiffness: 350, damping: 25, mass: 0.8 }

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useMagnetic(strength = 0.15) {
  const ref = useRef<HTMLDivElement>(null)
  const x   = useMotionValue(0)
  const y   = useMotionValue(0)
  const sx  = useSpring(x, { stiffness: 300, damping: 20 })
  const sy  = useSpring(y, { stiffness: 300, damping: 20 })
  const handleMove  = (e: React.MouseEvent) => {
    if (!ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top  + r.height / 2)) * strength)
  }
  const handleLeave = () => { x.set(0); y.set(0) }
  return { ref, sx, sy, handleMove, handleLeave }
}

// ─── Micro Components ─────────────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: string }) {
  return (
    <motion.span key={value} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="tabular-nums">
      {value}
    </motion.span>
  )
}

function StatCard({ title, value, icon: Icon, color, bg, trend }: any) {
  const { ref, sx, sy, handleMove, handleLeave } = useMagnetic()
  return (
    <motion.div
      ref={ref} onMouseMove={handleMove} onMouseLeave={handleLeave}
      style={{ x: sx, y: sy }}
      whileHover={{ scale: 1.03, boxShadow: "0 24px 60px -12px rgba(0,0,0,0.13)" }}
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className="bg-white/85 border border-white/70 backdrop-blur-2xl rounded-3xl p-6 cursor-pointer select-none"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2.5 rounded-2xl ${bg}`}><Icon className={`w-5 h-5 ${color}`} /></div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${bg} ${color}`}>{trend}</span>
      </div>
      <div className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
        <AnimatedNumber value={value ?? '–'} />
      </div>
      <p className="text-xs font-medium text-slate-400">{title}</p>
    </motion.div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white/85 border border-white/70 rounded-3xl p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-slate-100 rounded-2xl" />
        <div className="w-16 h-5 bg-slate-100 rounded-full" />
      </div>
      <div className="w-36 h-8 bg-slate-100 rounded-xl mb-2" />
      <div className="w-24 h-3 bg-slate-100 rounded" />
    </div>
  )
}

// ─── Shared Sidebar Content ────────────────────────────────────────────────────
function SidebarContent({ activeMenu, setActiveMenu, user, onLogout, onClose, isCollapsed, setIsCollapsed, layoutIdPrefix = 'sidebar' }: any) {
  const router = useRouter()
  const isOwner = user?.role === 'owner'
  const isManagement = user?.role === 'owner' || user?.role === 'pj_apoteker'

  const allNavItems = [
    { name: '___DIVIDER___',       icon: Home, section: 'Utama',                management: false },
    { name: 'Dashboard',           icon: Home,              to: '/',             management: false },
    
    { name: '___DIVIDER___',       icon: Home, section: 'Operasional',          management: false },
    { name: 'Kasir (POS)',         icon: ShoppingCart,      to: '/kasir',        management: false },
    { name: 'E-Resep',             icon: ClipboardList,     to: '/prescriptions',management: false },
    
    { name: '___DIVIDER___',       icon: Home, section: 'Inventori & Gudang',   management: true  },
    { name: 'Data Obat',           icon: Package,           to: '/medicines',    management: true  },
    { name: 'Buku Defekta',        icon: PackageOpen,       to: '/defecta',      management: true  },
    { name: 'Kartu Stok (Ledger)', icon: BookOpen,          to: '/stock-ledger', management: true  },
    { name: 'Stok Masuk',          icon: ArchiveRestore,    to: '/stock',        management: true  },
    { name: 'Transfer Stok',       icon: ArrowLeftRight,    to: '/transfers',    management: true  },
    { name: 'Penyesuaian Stok',    icon: SlidersHorizontal, to: '/adjustments',  management: true  },
    
    { name: '___DIVIDER___',       icon: Home, section: 'Pengadaan & Finansial',management: true  },
    { name: 'Master PBF',          icon: Building2,         to: '/suppliers',    management: true  },
    { name: 'Pembelian / Faktur',  icon: ShoppingBag,       to: '/purchases',    management: true  },
    { name: 'Manajemen Retur',     icon: RefreshCcw,        to: '/returns',      management: true  },
    { name: 'Buku Kas (Finansial)',icon: Wallet,            to: '/cash-ledger',  management: true  },
    
    { name: '___DIVIDER___',       icon: Home, section: 'Laporan & Kepatuhan',  management: true  },
    { name: 'Laporan SIPNAP',      icon: ShieldAlert,       to: '/sipnap',       management: true  },
    { name: 'Laporan',             icon: FileText,          to: '/reports',      management: true  },
    { name: 'Log Aktivitas',       icon: Activity,          to: '/logs',         management: true  },
    
    { name: '___DIVIDER___',       icon: Home, section: 'HR & Kepegawaian',     management: false },
    { name: 'Absensi Harian',      icon: Clock,             to: '/attendances',  management: false },
    { name: 'Jadwal & Shift',      icon: Calendar,          to: '/schedules',    management: true  },
    { name: 'Penggajian (Payroll)',icon: Banknote,          to: '/payroll',      management: true  },
    { name: 'Karyawan',            icon: Users,             to: '/employees',    management: true  },

    { name: '___DIVIDER___',       icon: Home, section: 'Keuangan Cabang',      management: true  },
    { name: 'Kas Kecil (Petty)',   icon: Wallet,            to: '/petty-cash',   management: true  },

    { name: '___DIVIDER___',       icon: Home, section: 'Pengaturan',           management: true  },
    { name: 'Cabang',              icon: GitBranch,         to: '/branches',     owner: true       },
  ]

  const navItems = allNavItems.filter(item =>
    (!item.management || isManagement) && (!item.owner || isOwner)
  )

  return (
    <div className="flex flex-col h-full relative">
      {/* Collapse Toggle (Desktop only) */}
      {!onClose && (
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="absolute -right-3 top-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-full p-1 z-50 shadow-sm transition-transform hover:scale-110">
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      )}

      {/* Logo */}
      <div className={`h-20 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-6'} border-b border-slate-100/70 shrink-0 transition-all duration-300`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-black dark:from-white dark:to-slate-200 rounded-2xl flex items-center justify-center shadow-lg shadow-black/10 dark:shadow-white/10 shrink-0">
            <Aperture className="w-5 h-5 text-white dark:text-slate-900" />
          </div>
          {!isCollapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">Farmanava</p>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-0.5">Enterprise</p>
            </motion.div>
          )}
        </div>
        {onClose && (
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            <X className="w-5 h-5" />
          </motion.button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto scrollbar-hide">
        {navItems.map((item, idx) => {
          if (item.name === '___DIVIDER___') {
            return !isCollapsed ? (
              <div key={`div-${idx}`} className="px-3 pt-5 pb-1.5">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{item.section}</p>
              </div>
            ) : <div key={`div-${idx}`} className="h-4" />;
          }

          const isActive = activeMenu === item.name
          const navigateTo = item.to || '#'
          return (
            <div key={item.name} className="relative group">
              <button
                onClick={() => {
                  setActiveMenu(item.name);
                  if (navigateTo !== '#') router.navigate({ to: navigateTo });
                  if (onClose) onClose();
                }}
                onMouseEnter={() => {
                  if (navigateTo !== '#') router.preloadRoute({ to: navigateTo }).catch(() => {});
                }}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-start px-3'} py-3 rounded-2xl text-sm font-medium transition-all relative ${isActive ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
              >
                {isActive && (
                  <motion.div layoutId={`${layoutIdPrefix}-activeTab`} className="absolute inset-0 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/50 dark:border-slate-700/50" transition={SPRING} />
                )}
                <item.icon className={`w-5 h-5 shrink-0 relative z-10 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
                
                {!isCollapsed && (
                  <span className="relative z-10 ml-3 truncate">{item.name}</span>
                )}
              </button>
              
              {/* Tooltip on collapse */}
              {isCollapsed && (
                <div className="absolute left-14 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50 pointer-events-none shadow-xl">
                  {item.name}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* User Info */}
      <div className="p-3 border-t border-slate-100/70 shrink-0">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 px-3'} py-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 transition-all cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800`} onClick={onLogout} title="Klik untuk Keluar">
          <div className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-white flex items-center justify-center text-white dark:text-slate-900 font-bold text-xs shrink-0 shadow-md">
            {(user?.name || 'U').slice(0, 2).toUpperCase()}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">{user?.name || '—'}</p>
              {user?.branch_name ? (
                <p className="text-[11px] text-blue-500 dark:text-blue-400 truncate flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5" /> {user.branch_name}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 truncate">{user?.email || ''}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Notification Bell ─────────────────────────────────────────────────────────
function NotificationBell() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const island = useDynamicIsland()

  const { data, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications').then(r => r.data),
    refetchInterval: 60_000,
  })

  const notifications: any[] = data?.notifications ?? []
  const unreadCount: number = data?.unread_count ?? 0

  const markAllRead = async () => {
    await api.post('/notifications/mark-read')
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    island.show('success', 'Semua notifikasi ditandai terbaca')
  }

  const severityColor = (s: string) => {
    if (s === 'critical') return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
    if (s === 'warning')  return 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
    return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
  }

  const severityIcon = (s: string) => {
    if (s === 'critical') return <AlertTriangle className="w-3.5 h-3.5" />
    if (s === 'warning')  return <AlertCircle className="w-3.5 h-3.5" />
    return <CheckCircle2 className="w-3.5 h-3.5" />
  }

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.08, y: -1 }} whileTap={{ scale: 0.92 }} transition={SPRING}
        onClick={() => { setOpen(o => !o); refetch() }}
        className="relative p-2.5 text-slate-500 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }}
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-slate-800"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </motion.span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="notif-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40" onClick={() => setOpen(false)}
            />
            <motion.div
              key="notif-panel"
              initial={{ opacity: 0, scale: 0.92, y: -8, transformOrigin: 'top right' }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -8 }}
              transition={SPRING}
              className="absolute right-0 top-full mt-2 w-96 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden z-50"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Notifikasi</h3>
                  <p className="text-xs text-slate-400">{unreadCount} belum dibaca</p>
                </div>
                {unreadCount > 0 && (
                  <button onClick={markAllRead}
                    className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Tandai semua
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-12 text-center text-slate-400">
                    <Bell className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">Tidak ada notifikasi</p>
                  </div>
                ) : notifications.map((n: any) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                    className={`flex gap-3 p-4 border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${!n.is_read ? 'bg-blue-50/40 dark:bg-blue-500/5' : ''}`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${severityColor(n.severity)}`}>
                      {severityIcon(n.severity)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">{n.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {new Date(n.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {!n.is_read && <div className="w-2 h-2 bg-blue-500 rounded-full mt-1 shrink-0" />}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Layout Shell ─────────────────────────────────────────────────────────────
import { useTheme } from './__root'
import { Moon, Sun } from 'lucide-react'

export function AppShell({ children, activeMenu, setActiveMenu, user, onLogout }: any) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false
    try { return localStorage.getItem('farmanava_sidebar_collapsed') === 'true' } catch { return false }
  })
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    localStorage.setItem('farmanava_sidebar_collapsed', isCollapsed.toString())
  }, [isCollapsed])

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950 flex" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>

      {/* ── Desktop Sidebar (always visible, dynamic width) ── */}
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? 88 : 288 }}
        transition={SPRING}
        className="hidden lg:block shrink-0 bg-white/70 dark:bg-slate-900/50 backdrop-blur-3xl border-r border-slate-200/50 dark:border-slate-800/50 sticky top-0 h-screen transition-colors duration-300 z-20"
      >
        <SidebarContent activeMenu={activeMenu} setActiveMenu={setActiveMenu} user={user} onLogout={onLogout} isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} layoutIdPrefix="desktop" />
      </motion.aside>

      {/* ── Mobile Drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-black/30 dark:bg-black/50 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              key="drawer"
              initial={{ x: -288 }} animate={{ x: 0 }} exit={{ x: -288 }}
              transition={SPRING_LG}
              className="fixed inset-y-0 left-0 z-50 w-72 bg-white/85 dark:bg-slate-900/85 backdrop-blur-3xl border-r border-slate-200/50 dark:border-slate-800/50 flex flex-col lg:hidden shadow-2xl"
            >
              <SidebarContent activeMenu={activeMenu} setActiveMenu={setActiveMenu} user={user} onLogout={onLogout} onClose={() => setMobileOpen(false)} isCollapsed={false} layoutIdPrefix="mobile" />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Bar */}
        <motion.header
          initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
          className="h-20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-3xl border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between px-6 lg:px-10 shrink-0 z-10 sticky top-0 transition-colors duration-300"
        >
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }}
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <Menu className="w-6 h-6" />
            </motion.button>
            <div className="hidden sm:block">
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white leading-tight">{activeMenu}</h2>
              <p className="text-xs text-slate-400">
                {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
            <div className="flex items-center gap-2">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20 rounded-full">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Live Sync</span>
              </div>
            <motion.button 
              whileHover={{ scale: 1.08, y: -1 }} whileTap={{ scale: 0.92 }} transition={SPRING}
              onClick={toggleTheme}
              className="relative p-2.5 text-slate-500 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 ml-2"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </motion.button>
            
            {/* Notification Bell */}
            <NotificationBell />
            
            <motion.button whileHover={{ scale: 1.08, y: -1 }} whileTap={{ scale: 0.92 }} transition={SPRING}
              className="relative p-2.5 text-slate-500 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <Settings className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  )
}

// ─── Dashboard Page ────────────────────────────────────────────────────────────
function Dashboard() {
  const router = useRouter()
  const [activeMenu, setActiveMenu] = useState('Dashboard')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser]   = useState<any>(null)
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
  const island = useDynamicIsland()

  const isOwner = user?.role === 'owner'

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
  }, [])

  // Branches for the switcher (Owner only)
  const { data: branches } = useQuery({
    queryKey: ['branches-switcher'],
    queryFn: () => api.get('/branches').then(r => r.data),
    enabled: isMounted && isOwner,
  })

  const { data: stats, isLoading } = useQuery({
    ...dashboardStatsQueryOptions(selectedBranchId),
    enabled: isMounted,
    refetchInterval: 15_000, // Sync every 15 seconds for "Real-time" feel
  })

  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show:  { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.05 } }
  }
  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    show:  { opacity: 1, y: 0, scale: 1, transition: SPRING_LG }
  }

  const statCards = stats ? [
    { title: "Laba Bersih Hari Ini",      value: stats.stats.today_profit,    icon: Wallet,       trend: "Real-time",    color: stats.stats.is_profit_positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400", bg: stats.stats.is_profit_positive ? "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/50" : "bg-rose-50 dark:bg-rose-500/10 border border-rose-200/50" },
    { title: "Saldo Kas Aktual",          value: stats.stats.current_cash,    icon: DollarSign,   trend: "Total Kas",    color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-500/10 border border-blue-200/50" },
    { title: "Total Penjualan Hari Ini",  value: stats.stats.total_penjualan, icon: ShoppingBag,  trend: "Hari ini",     color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-500/10" },
    { title: "Transaksi Kasir",           value: stats.stats.total_transaksi, icon: ShoppingCart, trend: "Struk",        color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-100 dark:bg-slate-800" },
    { title: "Stok Menipis",              value: stats.stats.stok_menipis,    icon: Package,      trend: "Restock",      color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-500/10" },
    { title: "Obat Akan Expired",         value: stats.stats.obat_expired,    icon: AlertCircle,  trend: "30 hari ini",  color: "text-red-600 dark:text-red-400",    bg: "bg-red-50 dark:bg-red-500/10" },
  ] : []

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <motion.div
        variants={containerVariants} initial="hidden" animate="show"
        className="max-w-7xl mx-auto px-6 lg:px-10 py-8 lg:py-10 space-y-8"
      >
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight transition-colors">
                Selamat datang, {user?.name?.split(' ')[0] ?? 'Kasir'} 👋
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                {stats?.is_hq_mode ? 'Mode HQ — Data agregasi semua cabang aktif.' : `Cabang: ${user?.branch_name ?? 'Semua Cabang'}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {isOwner && branches?.length > 0 && (
                <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                  <button
                    onClick={() => {
                      setSelectedBranchId(null)
                      island.show('branch_switch', 'Berpindah ke Mode HQ')
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      !selectedBranchId ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >HQ</button>
                  {branches.map((b: any) => (
                    <button key={b.id}
                      onClick={() => {
                        setSelectedBranchId(b.id)
                        island.show('branch_switch', `Berpindah ke ${b.city || b.name}`)
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        selectedBranchId === b.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >{b.city || b.name}</button>
                  ))}
                </div>
              )}
              <motion.button
                whileHover={{ scale: 1.04, boxShadow: "0 12px 40px -8px rgba(37,99,235,0.4)" }}
                whileTap={{ scale: 0.97 }} transition={SPRING}
                onClick={() => router.navigate({ to: '/kasir' })}
                className="flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold rounded-2xl shadow-lg self-start sm:self-auto transition-colors"
              >
                <ShoppingCart className="w-4 h-4" /> Buka Kasir
              </motion.button>
            </div>
          </div>

          {/* HQ Multi-branch summary strip */}
          {stats?.is_hq_mode && branches?.length > 1 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
              className="flex gap-3 overflow-x-auto pb-1"
            >
              {branches.map((b: any) => (
                <button key={b.id}
                  onClick={() => setSelectedBranchId(b.id)}
                  className="flex items-center gap-2.5 px-4 py-2.5 bg-white/80 dark:bg-slate-900/60 backdrop-blur border border-white/60 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.02] transition-all text-left whitespace-nowrap"
                >
                  <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{b.city || b.name}</p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Rp {Number(b.today_revenue).toLocaleString('id-ID') || '0'} · {b.today_transactions} trx
                    </p>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </motion.div>

        {/* Stat Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : statCards.map((c, i) => <StatCard key={i} {...c} />)
          }
        </motion.div>

        {/* Chart + Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Chart */}
          <motion.div variants={itemVariants} className="xl:col-span-2">
            <motion.div
              whileHover={{ boxShadow: "0 24px 60px -12px rgba(0,0,0,0.10)" }}
              transition={{ duration: 0.25 }}
              className="bg-white/85 dark:bg-slate-900/80 border border-white/70 dark:border-slate-800/80 backdrop-blur-2xl rounded-3xl p-6 h-full transition-colors"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-white transition-colors">Pendapatan 7 Hari</h3>
                  <p className="text-xs text-slate-400 mt-0.5 transition-colors">Penjualan kotor harian</p>
                </div>
                <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 rounded-full transition-colors">
                  <TrendingUp className="w-3 h-3" /> Live
                </span>
              </div>
              <div className="h-72">
                {isLoading ? (
                  <div className="h-full flex items-end gap-2 animate-pulse pb-2">
                    {[40, 70, 55, 90, 75, 85, 95].map((h, i) => (
                      <div key={i} className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats?.chart_data ?? []} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="blue-grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#2563eb" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0}    />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:stroke-slate-800" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v: any) => `${(Number(v || 0) / 1e6).toFixed(1)}M`} />
                      <Tooltip
                        contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'var(--tooltip-bg, rgba(255,255,255,0.9))', backdropFilter: 'blur(10px)', padding: '10px 16px', fontSize: '13px' }}
                        formatter={(v: any) => [`Rp ${Number(v || 0).toLocaleString('id-ID')}`, 'Penjualan']}
                      />
                      <Area type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#blue-grad)" dot={false} activeDot={{ r: 5, fill: '#2563eb', strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </motion.div>
          </motion.div>

          {/* Activity Log */}
          <motion.div variants={itemVariants}>
            <motion.div
              whileHover={{ boxShadow: "0 24px 60px -12px rgba(0,0,0,0.10)" }}
              transition={{ duration: 0.25 }}
              className="bg-white/85 dark:bg-slate-900/80 border border-white/70 dark:border-slate-800/80 backdrop-blur-2xl rounded-3xl p-6 h-full transition-colors"
            >
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mb-0.5 transition-colors">Transaksi Terakhir</h3>
              <p className="text-xs text-slate-400 mb-6 transition-colors">Log kasir real-time</p>
              <div className="space-y-4">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-2xl shrink-0" />
                      <div className="flex-1 space-y-1.5"><div className="w-24 h-3 bg-slate-100 dark:bg-slate-800 rounded" /><div className="w-36 h-2.5 bg-slate-100 dark:bg-slate-800 rounded" /></div>
                    </div>
                  ))
                ) : stats?.recent_transactions?.length > 0 ? (
                  stats.recent_transactions.map((trx: any, i: number) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ ...SPRING, delay: i * 0.06 }}
                      whileHover={{ x: 4 }}
                      className="flex items-center gap-3 group cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 group-hover:border-blue-100 dark:group-hover:border-blue-500/30 transition-colors shrink-0">
                        <ShoppingCart className="w-4 h-4 text-slate-300 dark:text-slate-500 group-hover:text-blue-500 transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate transition-colors">{trx.id}</p>
                        <p className="text-xs text-slate-400 truncate transition-colors">{trx.desc}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 transition-colors">{trx.amt}</p>
                        <p className="text-[10px] text-slate-400 transition-colors">{trx.time}</p>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-40 text-slate-300 dark:text-slate-600">
                    <Activity className="w-8 h-8 mb-2" />
                    <p className="text-sm text-slate-400">Belum ada transaksi hari ini</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Fast Moving Items */}
        <motion.div variants={itemVariants}>
          <motion.div
            whileHover={{ boxShadow: "0 24px 60px -12px rgba(0,0,0,0.10)" }}
            transition={{ duration: 0.25 }}
            className="bg-white/85 dark:bg-slate-900/80 border border-white/70 dark:border-slate-800/80 backdrop-blur-2xl rounded-3xl p-6 transition-colors"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-white transition-colors">Obat Terlaris Hari Ini</h3>
                <p className="text-xs text-slate-400 mt-0.5 transition-colors">Fast-moving items (Berdasarkan jumlah terjual)</p>
              </div>
              <div className="p-2 bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400 rounded-xl">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 animate-pulse bg-slate-50 dark:bg-slate-800/50">
                    <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                    <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                    <div className="h-3 w-32 bg-slate-200 dark:bg-slate-700 rounded" />
                  </div>
                ))
              ) : stats?.top_medicines?.length > 0 ? (
                stats.top_medicines.map((med: any, i: number) => (
                  <motion.div 
                    key={med.sku}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING, delay: i * 0.08 }}
                    className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 hover:border-orange-200 dark:hover:border-orange-900/50 hover:shadow-md transition-all relative overflow-hidden group"
                  >
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-orange-500/5 to-transparent rounded-bl-full transition-transform group-hover:scale-110" />
                    <p className="text-xs font-mono text-slate-400 mb-1">{med.sku}</p>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 mb-3" title={med.name}>{med.name}</h4>
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-0.5">Terjual</p>
                        <p className="text-xl font-black text-orange-600 dark:text-orange-400">{med.total_qty}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-0.5">Omzet</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Rp {Number(med.total_revenue).toLocaleString('id-ID')}</p>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="col-span-full py-8 text-center text-slate-400">
                  <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>Belum ada penjualan hari ini.</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>

      </motion.div>
    </div>
  )
}
