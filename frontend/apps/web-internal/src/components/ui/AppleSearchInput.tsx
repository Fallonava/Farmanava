import React, { useState, useEffect, forwardRef } from 'react'
import { Search, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '../../hooks/useDebounce'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export const AppleSearchInput = forwardRef<HTMLInputElement, Props>(({ value, onChange, placeholder = "Cari...", className = "" }, ref) => {
  const [localValue, setLocalValue] = useState(value || '')
  const debouncedValue = useDebounce(localValue, 500)

  // Sync with external value changes (e.g. initial load from URL)
  useEffect(() => {
    if (value !== undefined && value !== debouncedValue) {
      setLocalValue(value)
    }
  }, [value])

  // Fire onChange only when debounced value updates
  useEffect(() => {
    if (debouncedValue !== value) {
      onChange(debouncedValue)
    }
  }, [debouncedValue])

  return (
    <div className={`relative group ${className}`}>
      {/* Background glow on focus */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full blur opacity-0 group-focus-within:opacity-20 transition duration-500 pointer-events-none" />
      
      <div className="relative flex items-center bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/80 rounded-full shadow-sm overflow-hidden transition-all duration-300 group-focus-within:bg-white dark:group-focus-within:bg-slate-900 group-focus-within:border-blue-400/50 group-focus-within:shadow-md">
        <div className="pl-4 pr-2 py-2.5 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none">
          <Search className="w-4 h-4" />
        </div>
        
        <input 
          ref={ref}
          type="text" 
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          placeholder={placeholder}
          className="flex-1 w-full bg-transparent border-none outline-none text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 font-medium py-2.5"
        />

        <AnimatePresence>
          {localValue.length > 0 && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              onClick={() => {
                setLocalValue('')
                onChange('')
              }}
              className="mr-3 p-1 rounded-full bg-slate-200/80 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-500 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
})
