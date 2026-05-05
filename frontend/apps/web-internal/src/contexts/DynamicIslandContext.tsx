import React, { createContext, useContext, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertCircle, Loader2, Info, Building2 } from 'lucide-react'

// ─── Apple 2026 / HarmonyOS Spring Physics ────────────────────────────────────
export const HARMONY_SPRING = { type: 'spring', stiffness: 400, damping: 28, mass: 0.8 } as const
const SPRING_FAST           = { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 } as const

// ─── Types ────────────────────────────────────────────────────────────────────
type IslandState = 'idle' | 'loading' | 'success' | 'error' | 'info' | 'branch_switch'

interface DynamicIslandContextType {
  show:    (state: IslandState, message: string, duration?: number) => void
  loading: (message: string) => void
  hide:    () => void
}

const DynamicIslandContext = createContext<DynamicIslandContextType | undefined>(undefined)

export const useDynamicIsland = (): DynamicIslandContextType => {
  const ctx = useContext(DynamicIslandContext)
  if (!ctx) throw new Error('useDynamicIsland must be used within DynamicIslandProvider')
  return ctx
}

// ─── Island shape config ──────────────────────────────────────────────────────
const SHAPES: Record<IslandState, { w: string; h: string; r: string }> = {
  idle:          { w: 'w-[120px]', h: 'h-[36px]',  r: 'rounded-[20px]' },
  loading:       { w: 'w-[180px]', h: 'h-[44px]',  r: 'rounded-[24px]' },
  success:       { w: 'w-auto min-w-[260px] max-w-[420px]', h: 'h-[48px]', r: 'rounded-[24px]' },
  error:         { w: 'w-auto min-w-[260px] max-w-[420px]', h: 'h-[48px]', r: 'rounded-[24px]' },
  info:          { w: 'w-auto min-w-[220px] max-w-[400px]', h: 'h-[44px]', r: 'rounded-[22px]' },
  branch_switch: { w: 'w-auto min-w-[240px] max-w-[400px]', h: 'h-[48px]', r: 'rounded-[24px]' },
}

// ─── Glow color per state ─────────────────────────────────────────────────────
const GLOW: Partial<Record<IslandState, string>> = {
  success:       '0 0 40px -5px rgba(16,185,129,0.5)',
  error:         '0 0 40px -5px rgba(239,68,68,0.5)',
  info:          '0 0 40px -5px rgba(59,130,246,0.5)',
  branch_switch: '0 0 40px -5px rgba(99,102,241,0.5)',
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function DynamicIslandProvider({ children }: { children: React.ReactNode }) {
  const [islandState, setIslandState] = useState<IslandState>('idle')
  const [message,     setMessage]     = useState('')
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }

  const show = (state: IslandState, msg: string, duration = 3200) => {
    clearTimer()
    setIslandState(state)
    setMessage(msg)
    if (state !== 'loading') {
      timeoutRef.current = setTimeout(() => setIslandState('idle'), duration)
    }
  }

  const loading = (msg: string) => show('loading', msg, 0)

  const hide = () => { clearTimer(); setIslandState('idle') }

  const shape = SHAPES[islandState]
  const shadow = GLOW[islandState] ?? '0 16px 40px -8px rgba(0,0,0,0.5)'

  return (
    <DynamicIslandContext.Provider value={{ show, loading, hide }}>
      {children}

      {/* ── Dynamic Island ─────────────────────────────────────────────── */}
      <div className="fixed top-4 inset-x-0 z-[9999] flex justify-center pointer-events-none select-none">
        <motion.div
          layout
          layoutRoot
          transition={HARMONY_SPRING}
          animate={{ boxShadow: shadow }}
          className={[
            'bg-[#0a0a0a] text-white overflow-hidden',
            'flex items-center justify-center pointer-events-auto',
            shape.h, shape.r,
            'transition-all duration-300',
          ].join(' ')}
          style={{ willChange: 'width, height, border-radius, box-shadow' }}
        >
          {/* ── Shimmer ring on active state ── */}
          {islandState !== 'idle' && (
            <motion.div
              className="absolute inset-0 rounded-[inherit] pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.15, 0.05, 0.15] }}
              transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 60%)',
              }}
            />
          )}

          <div className={['flex items-center', shape.w].join(' ')}>
            <AnimatePresence mode="wait">

              {/* IDLE */}
              {islandState === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, scale: 0.75 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.75, transition: { duration: 0.12 } }}
                  transition={SPRING_FAST}
                  className="flex items-center gap-2 justify-center w-full"
                >
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[11px] font-bold tracking-widest text-white/60 uppercase">
                    Farmanava
                  </span>
                </motion.div>
              )}

              {/* LOADING */}
              {islandState === 'loading' && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, filter: 'blur(6px)', scale: 0.85 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{ opacity: 0, filter: 'blur(6px)', scale: 0.85, transition: { duration: 0.12 } }}
                  transition={SPRING_FAST}
                  className="flex items-center gap-2.5 px-5 w-full justify-center"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
                  <span className="text-sm font-semibold text-slate-200 truncate">{message}</span>
                </motion.div>
              )}

              {/* SUCCESS / ERROR / INFO / BRANCH_SWITCH */}
              {(['success', 'error', 'info', 'branch_switch'] as IslandState[]).includes(islandState) && (
                <motion.div
                  key="content"
                  initial={{ opacity: 0, filter: 'blur(6px)', scale: 0.85 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{ opacity: 0, filter: 'blur(6px)', scale: 0.85, transition: { duration: 0.12 } }}
                  transition={SPRING_FAST}
                  className="flex items-center gap-3 px-5 w-full"
                >
                  {/* Icon */}
                  {islandState === 'success' && (
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0 ring-1 ring-emerald-500/30">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                  )}
                  {islandState === 'error' && (
                    <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center shrink-0 ring-1 ring-red-500/30">
                      <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                    </div>
                  )}
                  {islandState === 'info' && (
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0 ring-1 ring-blue-500/30">
                      <Info className="w-3.5 h-3.5 text-blue-400" />
                    </div>
                  )}
                  {islandState === 'branch_switch' && (
                    <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 ring-1 ring-indigo-500/30">
                      <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                    </div>
                  )}

                  <span className="text-sm font-semibold text-white truncate flex-1">{message}</span>

                  {/* Progress bar for auto-dismiss */}
                  <motion.div
                    className="absolute bottom-0 left-0 h-[2px]"
                    style={{
                      background: islandState === 'success' ? '#10b981'
                                : islandState === 'error'   ? '#ef4444'
                                : islandState === 'branch_switch' ? '#6366f1'
                                : '#3b82f6'
                    }}
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 3.2, ease: 'linear' }}
                  />
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </DynamicIslandContext.Provider>
  )
}
