import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, ShoppingBag, X, Trash2, ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'

export const Route = createFileRoute('/purchases')({
  component: PurchasesPage,
})

const EMPTY_ITEM = { medicine_id: '', batch_number: '', expired_date: '', qty_packaged: 1, hna_packaged: 0, conversion_factor: 1 }

function PurchasesPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const island = useDynamicIsland()
  const [isMounted, setIsMounted] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  // Form state
  const [form, setForm] = useState({
    supplier_id: '',
    invoice_number: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    due_date: '',
    discount_amount: 0,
  })
  const [items, setItems] = useState<any[]>([{ ...EMPTY_ITEM }])

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: purchases, isLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: () => api.get('/purchases').then(r => r.data),
    enabled: isMounted,
  })

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/suppliers').then(r => r.data),
    enabled: isMounted,
  })

  const { data: medicines = [] } = useQuery({
    queryKey: ['medicines-list'],
    queryFn: () => api.get('/medicines').then(r => r.data),
    enabled: isMounted,
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.post('/purchases', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchases'] })
      qc.invalidateQueries({ queryKey: ['medicines-list'] })
      island.show('success', 'Faktur berhasil disimpan & stok diperbarui!')
      closeModal()
    },
    onError: (e: any) => island.show('error', e.response?.data?.message || 'Gagal menyimpan faktur.'),
  })

  const paidMutation = useMutation({
    mutationFn: (id: number) => api.patch(`/purchases/${id}/paid`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchases'] }); island.show('success', 'Faktur ditandai Lunas.') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/purchases/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchases'] }); island.show('success', 'Faktur dihapus.') },
  })

  const closeModal = () => {
    setIsModalOpen(false)
    setForm({ supplier_id: '', invoice_number: '', invoice_date: new Date().toISOString().slice(0, 10), due_date: '', discount_amount: 0 })
    setItems([{ ...EMPTY_ITEM }])
  }

  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }])
  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx))
  const updateItem = (idx: number, key: string, val: any) => setItems(prev => prev.map((it, i) => i === idx ? { ...it, [key]: val } : it))

  // Live subtotal calculation
  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty_packaged) * Number(it.hna_packaged)), 0)
  const afterDiscount = subtotal - Number(form.discount_amount)
  const vat = Math.round(afterDiscount * 0.11)
  const grandTotal = afterDiscount + vat

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate({ ...form, items: items.map(it => ({ ...it, medicine_id: Number(it.medicine_id), qty_packaged: Number(it.qty_packaged), hna_packaged: Number(it.hna_packaged), conversion_factor: Number(it.conversion_factor) })) })
  }

  const purchaseList = purchases?.data || purchases || []

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pembelian / Faktur Kulakan</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Catat faktur pembelian dari PBF, stok masuk otomatis.</p>
        </div>
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/30 transition-colors">
          <Plus className="w-5 h-5" /> Input Faktur
        </motion.button>
      </div>

      {/* Purchase List */}
      <div className="space-y-3">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />)
        ) : purchaseList.length === 0 ? (
          <div className="text-center py-20 text-slate-400"><ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-20" /><p>Belum ada faktur. Input faktur pertama!</p></div>
        ) : purchaseList.map((p: any) => (
          <motion.div key={p.id} layout className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
            <div className="p-5 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${p.status === 'paid' ? 'bg-emerald-100 dark:bg-emerald-500/20' : 'bg-amber-100 dark:bg-amber-500/20'}`}>
                {p.status === 'paid' ? <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="font-bold text-slate-900 dark:text-white">{p.invoice_number}</p>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${p.status === 'paid' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'}`}>
                    {p.status === 'paid' ? 'Lunas' : 'Belum Lunas'}
                  </span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{p.supplier?.name || '-'} · {p.invoice_date}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-black text-slate-900 dark:text-white">Rp {Number(p.grand_total).toLocaleString('id-ID')}</p>
                {p.due_date && <p className="text-xs text-slate-400">Jatuh Tempo: {p.due_date}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {p.status === 'pending' && (
                  <button onClick={() => { if (confirm('Tandai lunas?')) paidMutation.mutate(p.id) }} className="px-3 py-1.5 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-xl hover:bg-emerald-200 transition-colors">Lunas</button>
                )}
                {p.status === 'pending' && (
                  <button onClick={() => { if (confirm('Hapus faktur?')) deleteMutation.mutate(p.id) }} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                )}
                <button onClick={() => setExpandedId(expandedId === p.id ? null : p.id)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                  {expandedId === p.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <AnimatePresence>
              {expandedId === p.id && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="px-5 pb-5 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <table className="w-full text-sm">
                      <thead><tr className="text-xs text-slate-400 font-semibold uppercase"><th className="text-left pb-2">Obat</th><th className="text-right pb-2">Qty Kemasan</th><th className="text-right pb-2">HNA/Kemasan</th><th className="text-right pb-2">Subtotal</th></tr></thead>
                      <tbody>{p.items?.map((it: any, i: number) => (
                        <tr key={i} className="border-t border-slate-50 dark:border-slate-800/50">
                          <td className="py-2 text-slate-900 dark:text-white">{it.medicine?.name || `ID: ${it.medicine_id}`}</td>
                          <td className="py-2 text-right text-slate-500">{it.qty_packaged}×</td>
                          <td className="py-2 text-right text-slate-500">Rp {Number(it.hna_packaged).toLocaleString('id-ID')}</td>
                          <td className="py-2 text-right font-bold text-slate-900 dark:text-white">Rp {(it.qty_packaged * it.hna_packaged).toLocaleString('id-ID')}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-8 text-sm">
                      <span className="text-slate-500">PPN: <strong>Rp {Number(p.vat_amount).toLocaleString('id-ID')}</strong></span>
                      <span className="text-slate-500">Diskon: <strong className="text-red-500">-Rp {Number(p.discount_amount).toLocaleString('id-ID')}</strong></span>
                      <span className="font-black text-slate-900 dark:text-white">TOTAL: Rp {Number(p.grand_total).toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      {/* Input Faktur Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl" onClick={closeModal} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={HARMONY_SPRING}
              className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Input Faktur Pembelian</h3>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleSubmit} className="overflow-y-auto scrollbar-hide">
                <div className="p-6 space-y-5">
                  {/* Header Faktur */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">PBF / Supplier *</label>
                      <select required value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500">
                        <option value="">-- Pilih PBF --</option>
                        {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">No. Faktur *</label>
                      <input required type="text" value={form.invoice_number} onChange={e => setForm({...form, invoice_number: e.target.value})} placeholder="INV-KF-2026-001" className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tanggal Faktur</label>
                      <input type="date" value={form.invoice_date} onChange={e => setForm({...form, invoice_date: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Jatuh Tempo</label>
                      <input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* Items */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Daftar Obat yang Dibeli</p>
                      <button type="button" onClick={addItem} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"><Plus className="w-4 h-4" /> Tambah Baris</button>
                    </div>
                    <div className="space-y-3">
                      {items.map((it, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 p-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl">
                          <div className="col-span-4 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Obat *</label>
                            <select required value={it.medicine_id} onChange={e => updateItem(idx, 'medicine_id', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                              <option value="">-- Pilih --</option>
                              {medicines.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                          </div>
                          <div className="col-span-2 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">No Batch</label>
                            <input type="text" value={it.batch_number} onChange={e => updateItem(idx, 'batch_number', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                          </div>
                          <div className="col-span-2 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">ED</label>
                            <input type="date" value={it.expired_date} onChange={e => updateItem(idx, 'expired_date', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                          </div>
                          <div className="col-span-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Qty</label>
                            <input type="number" min="1" value={it.qty_packaged} onChange={e => updateItem(idx, 'qty_packaged', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                          </div>
                          <div className="col-span-2 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">HNA/Kemasan</label>
                            <input type="number" min="0" value={it.hna_packaged} onChange={e => updateItem(idx, 'hna_packaged', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                          </div>
                          <div className="col-span-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Isi</label>
                            <input type="number" min="1" value={it.conversion_factor} onChange={e => updateItem(idx, 'conversion_factor', e.target.value)} className="w-full p-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                          </div>
                          {items.length > 1 && (
                            <button type="button" onClick={() => removeItem(idx)} className="self-end p-2 text-red-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Diskon & Totals */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-center gap-4">
                      <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 shrink-0 w-32">Diskon Faktur (Rp)</label>
                      <input type="number" min="0" value={form.discount_amount} onChange={e => setForm({...form, discount_amount: Number(e.target.value)})} className="flex-1 p-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
                    </div>
                    <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5">
                      <div className="flex justify-between text-sm text-slate-500"><span>Subtotal</span><span>Rp {subtotal.toLocaleString('id-ID')}</span></div>
                      {form.discount_amount > 0 && <div className="flex justify-between text-sm text-red-500"><span>Diskon</span><span>-Rp {Number(form.discount_amount).toLocaleString('id-ID')}</span></div>}
                      <div className="flex justify-between text-sm text-slate-500"><span>PPN 11%</span><span>Rp {vat.toLocaleString('id-ID')}</span></div>
                      <div className="flex justify-between text-base font-black text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-800"><span>TOTAL</span><span>Rp {grandTotal.toLocaleString('id-ID')}</span></div>
                    </div>
                  </div>
                </div>

                <div className="p-6 pt-0 flex justify-end gap-3 shrink-0">
                  <button type="button" onClick={closeModal} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Batal</button>
                  <button type="submit" disabled={saveMutation.isPending} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-colors">
                    {saveMutation.isPending ? 'Menyimpan & Memproses...' : 'Simpan Faktur & Stok Masuk'}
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
