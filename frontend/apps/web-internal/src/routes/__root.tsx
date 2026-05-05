import { HeadContent, Scripts, createRootRoute, Outlet, useRouter, useRouterState } from '@tanstack/react-router'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { createContext, useContext, useEffect, useState } from 'react'

import { DynamicIslandProvider } from '../contexts/DynamicIslandContext'
import appCss from '../styles.css?url'
import { AppShell } from './index'
import api from '../lib/api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30 seconds
      retry: 1,
    },
  },
})

// ─── Theme Provider ──────────────────────────────────────────────────────────
type Theme = 'dark' | 'light'

const ThemeContext = createContext<{
  theme: Theme
  toggleTheme: () => void
}>({ theme: 'light', toggleTheme: () => {} })

export const useTheme = () => useContext(ThemeContext)

function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    // Check initial
    const isDark = document.documentElement.classList.contains('dark')
    setTheme(isDark ? 'dark' : 'light')
  }, [])

  const toggleTheme = () => {
    const root = document.documentElement
    const newTheme = theme === 'light' ? 'dark' : 'light'
    root.classList.remove('light', 'dark')
    root.classList.add(newTheme)
    localStorage.setItem('theme', newTheme)
    setTheme(newTheme)
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=stored?stored:(prefersDark?'dark':'light');var root=document.documentElement;root.classList.add(resolved);}catch(e){}})();`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Farmanava — Enterprise Pharmacy' },
      { name: 'description', content: 'Platform manajemen apotek multi-cabang Farmanava.' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300..900;1,14..32,300..900&family=Outfit:wght@300;400;500;600;700;800;900&display=swap'
      }
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  errorComponent: ({ error }) => {
    return (
      <div className="p-6 text-center text-red-500">
        <h3>Terjadi Kesalahan</h3>
        <p>{error?.message || 'Unknown Error'}</p>
        <button onClick={() => window.location.href = '/'} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg">
          Muat Ulang
        </button>
      </div>
    )
  }
})

function RootComponent() {
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [user, setUser] = useState<any>(null)
  
  useEffect(() => {
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
  }, [pathname])
  
  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }
  
  if (pathname === '/login') {
    return <Outlet />
  }

  const menuMap: any = {
    '/': 'Dashboard',
    '/kasir': 'Kasir (POS)',
    '/prescriptions': 'E-Resep',
    '/medicines': 'Data Obat',
    '/stock': 'Stok Masuk',
    '/transfers': 'Transfer Stok',
    '/adjustments': 'Penyesuaian Stok',
    '/employees': 'Karyawan',
    '/reports': 'Laporan',
    '/logs': 'Log Aktivitas',
    '/branches': 'Cabang',
    '/suppliers': 'Master PBF',
    '/purchases': 'Pembelian / Faktur',
    '/defecta': 'Buku Defekta',
    '/sipnap': 'Laporan SIPNAP',
    '/stock-ledger': 'Kartu Stok',
    '/cash-ledger': 'Buku Kas',
    '/returns': 'Retur',
  }
  const activeMenu = menuMap[pathname] || 'Dashboard'

  return (
    <AppShell activeMenu={activeMenu} setActiveMenu={() => {}} user={user} onLogout={handleLogout}>
      <Outlet />
    </AppShell>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased text-slate-900 dark:text-slate-100 bg-[#f5f5f7] dark:bg-slate-950 transition-colors duration-300">
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <DynamicIslandProvider>
              {children}
            </DynamicIslandProvider>
          </ThemeProvider>
        </QueryClientProvider>
        <TanStackDevtools config={{ position: 'bottom-right' }} />
        <Scripts />
      </body>
    </html>
  )
}
