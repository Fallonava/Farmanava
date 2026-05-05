import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit2, Trash2, Package, X, Check, ChevronLeft, ChevronRight, Filter, SlidersHorizontal, AlertCircle, ArchiveRestore } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'

export const Route = createFileRoute('/medicines')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      q: typeof search.q === 'string' ? search.q : '',
      page: typeof search.page === 'number' ? search.page : 1,
      classification: typeof search.classification === 'string' ? search.classification : '',
      status: typeof search.status === 'string' ? search.status : '',
    }
  },
  component: MedicinesPage,
})

function MedicinesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  
  const searchParams = Route.useSearch()
  
  const setFilter = (key: string, value: string | number) => {
    router.navigate({
      search: (prev: any) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }),
      replace: true
    })
  }

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [editingMedicine, setEditingMedicine] = useState<any>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const island = useDynamicIsland()

  // Form State
  const [formData, setFormData] = useState({
    sku: '', name: '', category_id: 1, unit_id: 1, base_price: '', min_stock: '10', is_active: true,
    drug_classification: 'Bebas', hna: '', margin_percentage: '20', vat_percentage: '11', packaging_unit: '', packaging_conversion: '1',
  })

  const calculatedHja = (() => {
    const hna = parseFloat(formData.hna as string) || 0
    const vat = parseFloat(formData.vat_percentage as string) / 100 || 0
    const margin = parseFloat(formData.margin_percentage as string) / 100 || 0
    if (hna > 0) return Math.round(hna * (1 + vat) * (1 + margin))
    return parseFloat(formData.base_price as string) || 0
  })()

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
  }, [])

  const { data: paginationData, isLoading } = useQuery({
    queryKey: ['medicines-list-paginated', searchParams.q, searchParams.page, searchParams.classification, searchParams.status],
    queryFn: () => api.get('/medicines', { 
      params: { 
        search: searchParams.q, 
        page: searchParams.page, 
        classification: searchParams.classification, 
        status: searchParams.status,
        per_page: 15
      } 
    }).then(r => r.data),
    enabled: isMounted,
    staleTime: 10_000,
  })

  const medicines = paginationData?.data || []
  const meta = paginationData || { current_page: 1, last_page: 1, total: 0 }

  const saveMutation = useMutation({
    mutationFn: (data: any) => editingMedicine ? api.put(`/medicines/${editingMedicine.id}`, data) : api.post('/medicines', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines-list-paginated'] })
      closeDrawer()
      island.show('success', 'Data obat berhasil disimpan')
    },
    onError: () => island.show('error', 'Gagal menyimpan data')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/medicines/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines-list-paginated'] })
      island.show('success', 'Obat berhasil dinonaktifkan')
    }
  })

  const openDrawer = (medicine: any = null) => {
    setEditingMedicine(medicine)
    if (medicine) {
      setFormData({
        sku: medicine.sku || '', name: medicine.name || '', category_id: medicine.category_id || 1, unit_id: medicine.unit_id || 1, base_price: medicine.base_price?.toString() || '', min_stock: medicine.min_stock?.toString() || '10', is_active: medicine.is_active ?? true, drug_classification: medicine.drug_classification || 'Bebas', hna: medicine.hna?.toString() || '', margin_percentage: medicine.margin_percentage?.toString() || '20', vat_percentage: medicine.vat_percentage?.toString() || '11', packaging_unit: medicine.packaging_unit || '', packaging_conversion: medicine.packaging_conversion?.toString() || '1',
      })
    } else {
      setFormData({ sku: '', name: '', category_id: 1, unit_id: 1, base_price: '', min_stock: '10', is_active: true, drug_classification: 'Bebas', hna: '', margin_percentage: '20', vat_percentage: '11', packaging_unit: '', packaging_conversion: '1' })
    }
    setIsDrawerOpen(true)
  }

  const closeDrawer = () => {
    setIsDrawerOpen(false)
    setEditingMedicine(null)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === medicines.length) setSelectedIds([])
    else setSelectedIds(medicines.map((m: any) => m.id))
  }

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id))
    else setSelectedIds([...selectedIds, id])
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="relative min-h-screen">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-400/10 dark:bg-blue-900/20 blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] w-[40%] h-[60%] rounded-full bg-emerald-400/10 dark:bg-emerald-900/20 blur-[120px]" />
      </div>

      <div className="relative p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
        
        {/* Header & Actions */}
        <div className="flex flex-col xl:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/30">
                <Package className="w-6 h-6 text-white" />
              </div>
              Data Master Obat
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Kelola katalog produk, SKU, dan harga secara terpusat.</p>
          </div>
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => openDrawer()}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus className="w-5 h-5" /> Tambah Obat
          </motion.button>
        </div>
      </div>

      {/* Enterprise Filter Bar */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <AppleSearchInput 
            value={searchParams.q}
            onChange={(val) => setFilter('q', val)}
            placeholder="Cari berdasarkan Nama atau SKU..."
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <Filter className="w-4 h-4 text-slate-400" />
            <select value={searchParams.classification} onChange={e => setFilter('classification', e.target.value)} className="bg-transparent text-sm font-semibold outline-none text-slate-700 dark:text-slate-300">
              <option value="">Semua Golongan</option>
              <option value="Bebas">Bebas</option>
              <option value="Bebas Terbatas">Bebas Terbatas</option>
              <option value="Keras">Keras</option>
              <option value="Narkotika">Narkotika</option>
              <option value="Psikotropika">Psikotropika</option>
            </select>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <select value={searchParams.status} onChange={e => setFilter('status', e.target.value)} className="bg-transparent text-sm font-semibold outline-none text-slate-700 dark:text-slate-300">
              <option value="">Semua Status</option>
              <option value="active">Aktif Saja</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Actions Banner */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-lg">{selectedIds.length} Terpilih</span>
              <span className="text-sm font-semibold text-blue-900 dark:text-blue-300">Siap untuk tindakan massal</span>
            </div>
            <div className="flex items-center gap-2">
              <button className="px-4 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-bold rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">Edit Kategori</button>
              <button className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm font-bold rounded-xl shadow-sm">Nonaktifkan Massal</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Data Grid */}
      <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 backdrop-blur-sm sticky top-0 z-10">
                <th className="p-4 pl-6 w-12"><input type="checkbox" checked={selectedIds.length === medicines.length && medicines.length > 0} onChange={toggleSelectAll} className="rounded text-blue-600 focus:ring-blue-500 bg-white border-slate-300" /></th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">SKU</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Obat & Kategori</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Golongan</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Stok</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Harga Jual (HJA)</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="p-4 pr-6 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="p-12 text-center text-slate-400"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
              ) : medicines.length === 0 ? (
                <tr><td colSpan={8} className="p-16 text-center"><Package className="w-16 h-16 text-slate-300 dark:text-slate-700 mx-auto mb-4" /><p className="text-slate-500 font-semibold text-lg">Tidak ada data ditemukan</p></td></tr>
              ) : (
                medicines.map((med: any) => (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={med.id} className={`border-b border-slate-100 dark:border-slate-800/50 transition-colors group ${selectedIds.includes(med.id) ? 'bg-blue-50/50 dark:bg-blue-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}>
                    <td className="p-4 pl-6"><input type="checkbox" checked={selectedIds.includes(med.id)} onChange={() => toggleSelect(med.id)} className="rounded text-blue-600 focus:ring-blue-500 border-slate-300" /></td>
                    <td className="p-4 text-sm font-mono text-slate-500 dark:text-slate-400">{med.sku}</td>
                    <td className="p-4">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{med.name}</p>
                      <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">{med.category?.name || '-'}</p>
                    </td>
                    <td className="p-4">
                      {(() => {
                        const cls = med.drug_classification || 'Bebas'
                        const color: Record<string,string> = { Bebas:'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400', 'Bebas Terbatas':'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400', Keras:'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400', Narkotika:'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400', Psikotropika:'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400', Alkes:'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-400' }
                        return <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${color[cls] || 'bg-slate-100 text-slate-600'}`}>{cls}</span>
                      })()}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {med.total_stock <= med.min_stock && <AlertCircle className="w-4 h-4 text-rose-500" />}
                        <span className={`text-sm font-bold ${med.total_stock > med.min_stock ? 'text-slate-700 dark:text-slate-300' : 'text-rose-600 dark:text-rose-400'}`}>
                          {med.total_stock ?? 0} <span className="text-[10px] font-normal uppercase text-slate-400">{med.unit?.abbreviation}</span>
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-black text-blue-600 dark:text-blue-400">Rp {Number(med.base_price).toLocaleString('id-ID')}</p>
                      {med.hna > 0 && <p className="text-[10px] text-slate-400 mt-0.5">Modal: Rp {Number(med.hna).toLocaleString('id-ID')}</p>}
                    </td>
                    <td className="p-4">
                      {med.is_active ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"><Check className="w-3 h-3" /> Aktif</span> : <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Nonaktif</span>}
                    </td>
                    <td className="p-4 pr-6 text-right space-x-1">
                      <button onClick={() => openDrawer(med)} className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-50 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-all"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => { if(confirm('Nonaktifkan obat ini?')) deleteMutation.mutate(med.id) }} className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-50 dark:bg-slate-800/50 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
          <p className="text-xs font-semibold text-slate-500">Menampilkan {medicines.length} dari {meta.total} total data</p>
          <div className="flex items-center gap-2">
            <button disabled={meta.current_page === 1} onClick={() => setFilter('page', meta.current_page - 1)} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-50 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 px-4">Halaman {meta.current_page} dari {meta.last_page}</span>
            <button disabled={meta.current_page === meta.last_page || meta.last_page === 0} onClick={() => setFilter('page', meta.current_page + 1)} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-50 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {/* Enterprise Side Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={closeDrawer} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={HARMONY_SPRING} className="fixed inset-y-0 right-0 w-full max-w-xl bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col border-l border-slate-200 dark:border-slate-800">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">{editingMedicine ? 'Edit SKU Obat' : 'Registrasi Obat Baru'}</h2>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Form input standar pelayanan enterprise.</p>
                </div>
                <button onClick={closeDrawer} className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 rounded-xl"><X className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
                <form id="medForm" onSubmit={handleSave} className="space-y-6">
                  
                  {/* Section 1: Identitas */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Package className="w-4 h-4" /> Identitas Produk</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">SKU / Barcode *</label><input required type="text" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Nama Obat *</label><input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Kategori ID</label><input required type="number" value={formData.category_id} onChange={e => setFormData({...formData, category_id: parseInt(e.target.value)})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Golongan *</label><select value={formData.drug_classification} onChange={e => setFormData({...formData, drug_classification: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500">{['Bebas','Bebas Terbatas','Keras','Narkotika','Psikotropika','Prekursor','OOT','Alkes'].map(g => <option key={g} value={g}>{g}</option>)}</select></div>
                    </div>
                  </div>

                  {/* Section 2: Pricing */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><SlidersHorizontal className="w-4 h-4" /> Penentuan Harga</h4>
                    <div className="p-5 bg-blue-50/50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/20 rounded-2xl space-y-4">
                      <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">⚗️ Kalkulator HJA Otomatis</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500">HNA / Modal (Rp)</label><input type="number" placeholder="0" value={formData.hna} onChange={e => setFormData({...formData, hna: e.target.value})} className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                        <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500">Margin (%)</label><input type="number" value={formData.margin_percentage} onChange={e => setFormData({...formData, margin_percentage: e.target.value})} className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                        <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500">PPN (%)</label><input type="number" value={formData.vat_percentage} onChange={e => setFormData({...formData, vat_percentage: e.target.value})} className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                      </div>
                      {calculatedHja > 0 && <div className="flex items-center justify-between pt-3 border-t border-blue-100 dark:border-blue-500/20"><span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Hasil HJA →</span><span className="text-xl font-black text-blue-600 dark:text-blue-400">Rp {calculatedHja.toLocaleString('id-ID')}</span></div>}
                    </div>
                    <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">HJA Final (Rp) <span className="font-normal text-slate-400">(Override manual)</span></label><input type="number" value={formData.base_price} onChange={e => setFormData({...formData, base_price: e.target.value})} placeholder={calculatedHja > 0 ? calculatedHja.toString() : '0'} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-bold" /></div>
                  </div>

                  {/* Section 3: Kemasan & Stok */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><ArchiveRestore className="w-4 h-4" /> Stok & Kemasan</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Minimal Stok Peringatan</label><input required type="number" value={formData.min_stock} onChange={e => setFormData({...formData, min_stock: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Status Aktif</label><select value={formData.is_active ? '1' : '0'} onChange={e => setFormData({...formData, is_active: e.target.value === '1'})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"><option value="1">Aktif</option><option value="0">Nonaktif</option></select></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Satuan Besar (Opsional)</label><input type="text" placeholder="Box, Dus..." value={formData.packaging_unit} onChange={e => setFormData({...formData, packaging_unit: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                      <div className="space-y-1.5"><label className="text-xs font-bold text-slate-700 dark:text-slate-300">Isi per Kemasan</label><input type="number" min="1" value={formData.packaging_conversion} onChange={e => setFormData({...formData, packaging_conversion: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
                    </div>
                  </div>
                </form>
              </div>
              <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-3">
                <button type="button" onClick={closeDrawer} className="py-3.5 text-slate-600 dark:text-slate-300 font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors">Batal</button>
                <button form="medForm" type="submit" disabled={saveMutation.isPending} className="py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-colors">
                  {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Data'}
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
