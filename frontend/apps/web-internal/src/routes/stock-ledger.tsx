import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Search, ArrowRight, ArrowLeftRight, TrendingUp, TrendingDown, Calendar } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'

export const Route = createFileRoute('/stock-ledger')({
  component: StockLedgerPage,
})

function StockLedgerPage() {
  const router = useRouter()
  const [isMounted, setIsMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null)
  
  // Date Range
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setDate(1) // Start of month
    return d.toISOString().slice(0, 10)
  })
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10))

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const [debouncedSearch, setDebouncedSearch] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['medicines-search-ledger', debouncedSearch],
    queryFn: () => api.get(`/medicines/search?q=${debouncedSearch}`).then(r => r.data),
    enabled: isMounted && debouncedSearch.length > 0 && !selectedMedicine,
  })

  const { data: ledgerData, isLoading: isLoadingLedger } = useQuery({
    queryKey: ['stock-ledger', selectedMedicine?.id, startDate, endDate],
    queryFn: () => api.get(`/reports/stock-ledger?medicine_id=${selectedMedicine.id}&start=${startDate}&end=${endDate}`).then(r => r.data),
    enabled: isMounted && !!selectedMedicine,
  })

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-6 flex flex-col h-[calc(100vh-80px)] lg:h-screen">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-blue-600" /> Kartu Stok (Ledger)
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Riwayat mutasi keluar/masuk per item obat sesuai standar BPOM.</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
        
        {/* Left Panel: Search & Selection */}
        <div className={`flex flex-col gap-4 w-full lg:w-[380px] shrink-0 ${selectedMedicine ? 'hidden lg:flex' : 'flex'}`}>
          <AppleSearchInput 
            value={searchQuery}
            onChange={(val) => { setSearchQuery(val); setSelectedMedicine(null); }}
            placeholder="Cari obat (SKU / Nama)..."
          />

          {!selectedMedicine && (
            <div className="flex-1 bg-white/60 dark:bg-slate-900/40 backdrop-blur-xl border border-white/60 dark:border-slate-800/60 rounded-3xl p-2 overflow-y-auto shadow-sm">
              {searchQuery === '' ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                  <Search className="w-12 h-12 mb-4 opacity-20" />
                  <p>Ketik untuk mencari obat yang ingin dilihat kartu stoknya.</p>
                </div>
              ) : isSearching ? (
                <div className="p-4 space-y-3">
                   {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl animate-pulse" />)}
                </div>
              ) : searchResults?.length > 0 ? (
                <div className="space-y-2">
                  {searchResults.map((med: any) => (
                    <motion.div 
                      key={med.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      onClick={() => setSelectedMedicine(med)}
                      className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors shadow-sm flex items-center justify-between group"
                    >
                      <div>
                        <p className="text-xs font-mono text-slate-400 mb-0.5">{med.sku}</p>
                        <p className="font-bold text-slate-900 dark:text-white">{med.name}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center text-slate-500">Obat tidak ditemukan.</div>
              )}
            </div>
          )}

          {selectedMedicine && (
            <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-blue-200 dark:border-blue-900/50 p-6 rounded-3xl shadow-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-500 mb-2">Terpilih</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-4">{selectedMedicine.name}</h3>
              
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Dari Tanggal</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Sampai Tanggal</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" />
                </div>
              </div>
              
              <button onClick={() => setSelectedMedicine(null)} className="mt-6 w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                Ganti Obat
              </button>
            </div>
          )}
        </div>

        {/* Right Panel: Ledger Table */}
        <div className="flex-1 bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-0">
          {!selectedMedicine ? (
             <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
               <BookOpen className="w-20 h-20 mb-6 opacity-20" />
               <p className="text-xl font-semibold mb-2">Belum ada obat dipilih</p>
               <p className="text-slate-500">Silakan cari dan pilih obat di panel samping untuk melihat kartu stoknya.</p>
             </div>
          ) : (
            <>
              {/* Table Header Info */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30 shrink-0">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-slate-400" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{new Date(startDate).toLocaleDateString('id-ID')} - {new Date(endDate).toLocaleDateString('id-ID')}</span>
                </div>
                {ledgerData && (
                  <div className="flex gap-6">
                    <div className="text-right">
                      <p className="text-[11px] font-bold uppercase text-slate-400">Stok Awal</p>
                      <p className="font-black text-slate-900 dark:text-white text-lg">{ledgerData.start_balance}</p>
                    </div>
                    <div className="w-px bg-slate-200 dark:bg-slate-700" />
                    <div className="text-right">
                      <p className="text-[11px] font-bold uppercase text-blue-500">Stok Akhir</p>
                      <p className="font-black text-blue-600 dark:text-blue-400 text-xl">{ledgerData.ledgers.length > 0 ? ledgerData.ledgers[ledgerData.ledgers.length - 1].balance : ledgerData.start_balance}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Table Content */}
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 shadow-sm z-10">
                    <tr className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                      <th className="p-4 pl-6">Tanggal & Waktu</th>
                      <th className="p-4">No. Referensi</th>
                      <th className="p-4">Jenis Mutasi</th>
                      <th className="p-4 text-center text-emerald-600 dark:text-emerald-400">Masuk</th>
                      <th className="p-4 text-center text-rose-600 dark:text-rose-400">Keluar</th>
                      <th className="p-4 text-right pr-6 text-blue-600 dark:text-blue-400">Saldo Akhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingLedger ? (
                      <tr><td colSpan={6} className="p-10 text-center text-slate-500">Memuat riwayat stok...</td></tr>
                    ) : ledgerData?.ledgers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-16 text-center text-slate-400">
                          <ArrowLeftRight className="w-16 h-16 mx-auto mb-4 opacity-20" />
                          <p className="text-lg">Tidak ada pergerakan stok pada periode ini.</p>
                        </td>
                      </tr>
                    ) : (
                      <>
                        <tr className="bg-slate-50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                          <td colSpan={5} className="p-4 pl-6 text-right font-semibold text-slate-500 text-sm">Saldo Awal (Sebelum {new Date(startDate).toLocaleDateString('id-ID')})</td>
                          <td className="p-4 pr-6 text-right font-black text-slate-900 dark:text-white">{ledgerData?.start_balance}</td>
                        </tr>
                        {ledgerData?.ledgers.map((l: any) => (
                          <motion.tr key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="p-4 pl-6 text-sm font-medium text-slate-700 dark:text-slate-300">{l.date}</td>
                            <td className="p-4">
                              <span className="font-mono text-sm text-slate-900 dark:text-white font-bold block">{l.reference_number || '-'}</span>
                              <span className="text-[10px] text-slate-400 uppercase tracking-widest">{l.source_type}</span>
                            </td>
                            <td className="p-4">
                              {l.type === 'in' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-xs font-bold rounded-lg"><TrendingUp className="w-3 h-3" /> MASUK</span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 text-xs font-bold rounded-lg"><TrendingDown className="w-3 h-3" /> KELUAR</span>
                              )}
                            </td>
                            <td className="p-4 text-center text-sm font-bold text-emerald-600 dark:text-emerald-400">{l.type === 'in' ? `+${l.qty_change}` : '-'}</td>
                            <td className="p-4 text-center text-sm font-bold text-rose-600 dark:text-rose-400">{l.type === 'out' ? `-${l.qty_change}` : '-'}</td>
                            <td className="p-4 pr-6 text-right font-black text-blue-600 dark:text-blue-400 text-lg">{l.balance}</td>
                          </motion.tr>
                        ))}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
