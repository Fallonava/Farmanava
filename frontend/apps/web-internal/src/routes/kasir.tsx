import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, ShoppingCart, CheckCircle2, AlertCircle, Printer, Package, History, X, Calculator, XCircle, ArrowLeftRight } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useDynamicIsland, HARMONY_SPRING } from '../contexts/DynamicIslandContext'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { AppleSearchInput } from '../components/ui/AppleSearchInput'

export const Route = createFileRoute('/kasir')({
  component: KasirPage,
})

const SPRING = HARMONY_SPRING

function KasirPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeMenu, setActiveMenu] = useState('Kasir (POS)')
  const [isMounted, setIsMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const island = useDynamicIsland()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = useState<any[]>([])
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [checkoutSuccess, setCheckoutSuccess] = useState<any>(null)

  // Enterprise Features State
  const [cashGiven, setCashGiven] = useState<number | ''>('')
  const [heldOrders, setHeldOrders] = useState<any[]>([])
  const [showHeldOrders, setShowHeldOrders] = useState(false)
  const [isCartOpenMobile, setIsCartOpenMobile] = useState(false)

  // Prescription & Discount State
  const [usePrescription, setUsePrescription] = useState(false)
  const [doctorName, setDoctorName] = useState('')
  const [patientName, setPatientName] = useState('')
  const [prescriptionNumber, setPrescriptionNumber] = useState('')
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<number | null>(null)
  const [discountAmount, setDiscountAmount] = useState<number | ''>('')

  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsMounted(true)
    if (!localStorage.getItem('auth_token')) { router.navigate({ to: '/login' }); return }
    try { setUser(JSON.parse(localStorage.getItem('auth_user') || '{}')) } catch {}
    
    // Load held orders
    try {
      const saved = localStorage.getItem('farmanava_held_orders')
      if (saved) setHeldOrders(JSON.parse(saved))
    } catch {}
  }, [])

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input (except Alt combinations)
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        if (!e.altKey) return;
      }
      
      if (e.key === '/' || (e.altKey && e.key.toLowerCase() === 's')) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
      if (e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        if (cart.length > 0 && !isCheckingOut) {
          handleCheckout()
        }
      }
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault()
        holdOrder()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cart, isCheckingOut])

  // Save held orders to local storage when it changes
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('farmanava_held_orders', JSON.stringify(heldOrders))
    }
  }, [heldOrders, isMounted])

  const [debouncedSearch, setDebouncedSearch] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['medicines-search', debouncedSearch],
    queryFn: () => api.get(`/medicines/search?q=${debouncedSearch}`).then(r => r.data),
    enabled: isMounted && debouncedSearch.length > 0,
  })

  const { data: readyPrescriptions } = useQuery({
    queryKey: ['ready-prescriptions'],
    queryFn: () => api.get('/prescriptions?status=ready').then(r => r.data),
    enabled: isMounted && !checkoutSuccess,
  })

  const addToCart = (medicine: any) => {
    if (medicine.total_stock <= 0) return;
    setCart(current => {
      const existing = current.find(item => item.medicine_id === medicine.id)
      if (existing) {
        const currentTotalRequested = existing.qty + 1;
        const requiredStock = existing.is_packaged ? currentTotalRequested * (existing.packaging_conversion || 1) : currentTotalRequested;
        if (requiredStock > medicine.total_stock) return current;
        return current.map(item => item.medicine_id === medicine.id ? { ...item, qty: item.qty + 1 } : item)
      }
      return [...current, { 
        medicine_id: medicine.id, 
        name: medicine.name, 
        unit_price: medicine.base_price, 
        qty: 1, 
        max_stock: medicine.total_stock,
        unit: medicine.unit,
        packaging_unit: medicine.packaging_unit,
        packaging_conversion: medicine.packaging_conversion,
        is_packaged: false
      }]
    })
  }

  const updateQty = (id: number, delta: number) => {
    setCart(current => current.map(item => {
      if (item.medicine_id === id) {
        const newQty = item.qty + delta;
        const requiredStock = item.is_packaged ? newQty * (item.packaging_conversion || 1) : newQty;
        if (newQty > 0 && requiredStock <= item.max_stock) return { ...item, qty: newQty }
      }
      return item;
    }))
  }

  const togglePackaging = (id: number) => {
    setCart(current => current.map(item => {
      if (item.medicine_id === id && item.packaging_unit && item.packaging_conversion > 1) {
        const newIsPackaged = !item.is_packaged;
        // Check if switching to package exceeds stock (e.g. 1 Box = 100 tab, but we only have 50)
        const requiredStock = newIsPackaged ? item.qty * item.packaging_conversion : item.qty;
        if (requiredStock <= item.max_stock) {
          return { ...item, is_packaged: newIsPackaged }
        } else {
          island.show('error', `Stok tidak cukup untuk ${item.qty} ${item.packaging_unit}`)
        }
      }
      return item;
    }))
  }

  const removeFromCart = (id: number) => setCart(current => current.filter(item => item.medicine_id !== id))

  const subTotalAmount = cart.reduce((sum, item) => {
    const qtyMultiplier = item.is_packaged ? (item.packaging_conversion || 1) : 1;
    return sum + (item.unit_price * qtyMultiplier * item.qty);
  }, 0)
  const finalAmount = Math.max(0, subTotalAmount - Number(discountAmount))
  const changeAmount = (paymentMethod === 'cash' && typeof cashGiven === 'number' && cashGiven >= finalAmount) ? cashGiven - finalAmount : 0

  const holdOrder = () => {
    if (cart.length === 0) return;
    const newOrder = {
      id: Date.now(),
      time: new Date().toISOString(),
      cart,
      total: finalAmount,
      patientName: patientName || 'Tamu',
    }
    setHeldOrders([newOrder, ...heldOrders])
    island.show('success', 'Keranjang berhasil ditahan (Hold).')
    resetKasir()
  }

  const resumeOrder = (order: any) => {
    setCart(order.cart)
    setPatientName(order.patientName !== 'Tamu' ? order.patientName : '')
    setHeldOrders(heldOrders.filter(o => o.id !== order.id))
    setShowHeldOrders(false)
    island.show('success', 'Keranjang berhasil dipulihkan.')
  }

  const checkoutMutation = useMutation({
    mutationFn: (data: any) => api.post('/transactions', data).then(r => r.data),
    onSuccess: (data) => {
      setCheckoutSuccess(data)
      setCart([])
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      queryClient.invalidateQueries({ queryKey: ['medicines-search'] })
      island.show('success', `Transaksi ${data.transaction?.invoice_number || ''} berhasil!`)
    },
    onError: (error: any) => {
      island.show('error', error.response?.data?.message || 'Terjadi kesalahan saat checkout.')
      setIsCheckingOut(false)
    }
  })

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'cash' && (typeof cashGiven !== 'number' || cashGiven < finalAmount)) {
       island.show('error', 'Nominal uang tunai kurang dari total tagihan.')
       return;
    }

    setIsCheckingOut(true)
    const payload: any = {
      items: cart.map(i => {
        const qtyMultiplier = i.is_packaged ? (i.packaging_conversion || 1) : 1;
        return { 
          medicine_id: i.medicine_id, 
          qty: i.qty * qtyMultiplier, // Backend always deducts base unit
          unit_price: i.unit_price, // Backend uses base_price
          display_qty: i.qty,
          display_unit: i.is_packaged ? i.packaging_unit : i.unit
        }
      }),
      payment_method: paymentMethod
    }

    if (paymentMethod === 'cash') {
      payload.cash_given = cashGiven
      payload.change_amount = changeAmount
    }

    if (usePrescription) {
      payload.doctor_name = doctorName
      payload.patient_name = patientName
      payload.prescription_number = prescriptionNumber
      if (selectedPrescriptionId) payload.prescription_id = selectedPrescriptionId
    }

    if (discountAmount && Number(discountAmount) > 0) {
      payload.discount_amount = Number(discountAmount)
    }

    checkoutMutation.mutate(payload)
  }

  const resetKasir = () => {
    setCheckoutSuccess(null)
    setIsCheckingOut(false)
    setSearchQuery('')
    setUsePrescription(false)
    setDoctorName('')
    setPatientName('')
    setPrescriptionNumber('')
    setDiscountAmount('')
    setSelectedPrescriptionId(null)
    setCashGiven('')
  }

  const handleLogout = async () => {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    router.navigate({ to: '/login' })
  }

  const receiptRef = useRef<HTMLDivElement>(null)
  const [isPrinting, setIsPrinting] = useState(false)

  const printReceipt = async () => {
    if (!receiptRef.current || !checkoutSuccess) return
    setIsPrinting(true)
    try {
      const canvas = await html2canvas(receiptRef.current, { scale: 3, backgroundColor: '#ffffff', useCORS: true })
      const imgData = canvas.toDataURL('image/png')
      const paperWidth = 80
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [paperWidth, (canvas.height * paperWidth) / canvas.width] })
      pdf.addImage(imgData, 'PNG', 0, 0, paperWidth, (canvas.height * paperWidth) / canvas.width)
      pdf.save(`Struk_${checkoutSuccess.invoice_number}.pdf`)
      island.show('success', 'Struk berhasil dicetak')
    } catch (error) {
      island.show('error', 'Gagal mencetak struk')
    } finally {
      setIsPrinting(false)
    }
  }

  if (!isMounted) return <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950" />

  return (
    <div className="p-6">
      <div className="h-full flex flex-col lg:flex-row p-2 lg:p-6 gap-6 relative overflow-hidden">
        
        {/* Held Orders Modal */}
        <AnimatePresence>
          {showHeldOrders && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowHeldOrders(false)} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" />
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="fixed inset-4 lg:inset-auto lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-[600px] lg:max-h-[80vh] bg-white/90 dark:bg-slate-900/90 backdrop-blur-3xl border border-white/20 dark:border-slate-700/50 rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold flex items-center gap-2"><History className="text-blue-500" /> Pesanan Ditahan (Hold)</h2>
                  <button onClick={() => setShowHeldOrders(false)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-slate-200"><X className="w-5 h-5" /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-3">
                  {heldOrders.length === 0 ? (
                    <div className="text-center py-10 text-slate-500"><Package className="w-12 h-12 mx-auto mb-3 opacity-20" /> Tidak ada pesanan yang ditahan.</div>
                  ) : heldOrders.map(order => (
                    <div key={order.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:border-blue-400 cursor-pointer transition-colors" onClick={() => resumeOrder(order)}>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Pasien: {order.patientName}</p>
                        <p className="text-xs text-slate-500">{new Date(order.time).toLocaleTimeString('id-ID')} • {order.cart.length} item</p>
                      </div>
                      <p className="font-bold text-blue-600 dark:text-blue-400">Rp {order.total.toLocaleString('id-ID')}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Left Column: Search & Results */}
        <div className="flex-1 flex flex-col h-full bg-white/40 dark:bg-slate-900/40 border border-white/60 dark:border-slate-800/60 backdrop-blur-3xl rounded-[2.5rem] p-4 lg:p-8 shadow-sm overflow-hidden transition-colors">
          {/* HarmonyOS Floating Top Bar */}
          <div className="flex gap-4 mb-8">
            <div className="flex-1">
              <AppleSearchInput 
                ref={searchInputRef}
                value={searchQuery}
                onChange={(val) => setSearchQuery(val)}
                placeholder="Cari obat (Alt+S)..."
                className="w-full text-lg"
              />
            </div>
            <button onClick={() => setShowHeldOrders(true)} className="w-16 h-[60px] bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border border-white/80 dark:border-slate-700/50 rounded-full text-slate-700 dark:text-white hover:bg-white dark:hover:bg-slate-700 transition-colors shadow-sm flex items-center justify-center relative hover:scale-105 active:scale-95 duration-200">
              <History className="w-6 h-6" />
              {heldOrders.length > 0 && <span className="absolute 0 top-0 right-0 bg-red-500 text-white text-[11px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-md border-2 border-white dark:border-slate-800">{heldOrders.length}</span>}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide pb-20 lg:pb-0">
            {searchQuery === '' ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                <Search className="w-16 h-16 mb-6 opacity-20" />
                <p className="text-lg">Ketik untuk mencari obat...</p>
              </div>
            ) : isSearching ? (
               <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                 {[1, 2, 3, 4, 5, 6].map(i => (
                   <div key={i} className="aspect-square bg-white/40 dark:bg-slate-800/40 rounded-[2rem] animate-pulse border border-white/60 dark:border-slate-800/60 p-5 flex flex-col justify-between">
                     <div className="w-12 h-12 bg-slate-200/50 dark:bg-slate-700/50 rounded-2xl" />
                     <div className="space-y-3 mt-auto">
                       <div className="w-3/4 h-4 bg-slate-200/50 dark:bg-slate-700/50 rounded-md" />
                       <div className="w-1/2 h-5 bg-slate-200/50 dark:bg-slate-700/50 rounded-md" />
                     </div>
                   </div>
                 ))}
               </div>
            ) : searchResults?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                {searchResults.map((med: any) => (
                  <motion.div 
                    key={med.id}
                    initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                    whileHover={med.total_stock > 0 ? { y: -4, scale: 1.02, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' } : {}}
                    whileTap={med.total_stock > 0 ? { scale: 0.96 } : {}}
                    onClick={() => addToCart(med)}
                    className={`aspect-square relative flex flex-col justify-between p-5 bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl border border-white/80 dark:border-slate-700/50 rounded-[2rem] cursor-pointer transition-all ${med.total_stock > 0 ? 'hover:border-blue-400 dark:hover:border-blue-500 shadow-sm' : 'opacity-50 cursor-not-allowed grayscale-[0.5]'}`}
                  >
                    {/* Top Status */}
                    <div className="flex justify-between items-start">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${med.total_stock > 0 ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                        <Package className="w-6 h-6" />
                      </div>
                      {med.total_stock > 0 ? (
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-[10px] font-bold rounded-full">
                          Sisa {med.total_stock} {med.unit}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400 text-[10px] font-bold rounded-full flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Habis
                        </span>
                      )}
                    </div>
                    
                    {/* Bottom Info */}
                    <div className="mt-auto">
                      <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 mb-1">{med.sku}</p>
                      <h4 className="font-bold text-slate-900 dark:text-white text-[15px] leading-tight line-clamp-2">{med.name}</h4>
                      <p className="font-bold text-blue-600 dark:text-blue-400 text-lg mt-1.5">Rp {Number(med.base_price).toLocaleString('id-ID')}</p>
                    </div>

                    {/* Quick Add Overlay Icon (Hover) */}
                    {med.total_stock > 0 && (
                      <div className="absolute right-4 bottom-4 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity md:opacity-100 shadow-md">
                        <Plus className="w-4 h-4" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                <Package className="w-16 h-16 mb-6 opacity-20" />
                <p className="text-lg">Obat tidak ditemukan.</p>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Floating Cart Button */}
        <div className="lg:hidden fixed bottom-6 left-6 right-6 z-30">
           <button 
             onClick={() => setIsCartOpenMobile(true)}
             className="w-full bg-slate-900/90 dark:bg-white/90 backdrop-blur-xl text-white dark:text-slate-900 p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between font-bold"
           >
             <span className="flex items-center gap-2"><ShoppingCart className="w-5 h-5" /> {cart.length} Item</span>
             <span>Rp {finalAmount.toLocaleString('id-ID')}</span>
           </button>
        </div>

        {/* Right Column: Cart & Checkout (Desktop sidebar, Mobile bottom sheet) */}
        <AnimatePresence>
          {(isCartOpenMobile || window.innerWidth >= 1024) && (
            <>
              {/* Mobile overlay */}
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setIsCartOpenMobile(false)}
                className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              />
              <motion.div 
                initial={window.innerWidth < 1024 ? { y: '100%' } : { opacity: 0, x: 20 }}
                animate={window.innerWidth < 1024 ? { y: 0 } : { opacity: 1, x: 0 }}
                exit={window.innerWidth < 1024 ? { y: '100%' } : { opacity: 0, x: 20 }}
                transition={SPRING}
                className="fixed lg:static inset-x-0 bottom-0 top-[10vh] lg:top-auto lg:bottom-auto z-50 lg:z-auto w-full lg:w-[420px] flex flex-col bg-white/70 dark:bg-slate-900/60 backdrop-blur-3xl rounded-t-[2.5rem] lg:rounded-[2.5rem] overflow-hidden shadow-2xl lg:shadow-sm border border-white/60 dark:border-slate-800/60 transition-colors"
              >
                {!checkoutSuccess ? (
                  <>
                    <div className="p-6 lg:p-8 border-b border-white/40 dark:border-slate-800/50 flex items-center justify-between shrink-0 bg-white/30 dark:bg-slate-800/30">
                      <h3 className="text-xl font-extrabold flex items-center gap-3 text-slate-900 dark:text-white">
                        <ShoppingCart className="w-6 h-6 text-blue-500" /> Keranjang
                      </h3>
                      <div className="flex items-center gap-3">
                        {cart.length > 0 && (
                          <button onClick={holdOrder} className="text-sm font-bold px-4 py-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full hover:bg-amber-500/20 active:scale-95 transition-all">Tahan (Alt+H)</button>
                        )}
                        <button onClick={() => setIsCartOpenMobile(false)} className="lg:hidden p-2 bg-slate-200/50 dark:bg-slate-800 rounded-full active:scale-95"><X className="w-5 h-5" /></button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 scrollbar-hide">
                        {cart.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                            <ShoppingCart className="w-16 h-16 mb-6 opacity-20" />
                            <p className="text-lg text-center">Keranjang masih kosong.</p>
                          </div>
                        ) : (
                          <AnimatePresence>
                            {cart.map(item => (
                              <motion.div key={item.medicine_id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/60 dark:border-slate-700/50 p-5 rounded-[1.5rem] flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start gap-2">
                                  <div className="flex-1">
                                    <h4 className="font-bold text-[15px] leading-tight text-slate-900 dark:text-white">{item.name}</h4>
                                    {item.packaging_unit && item.packaging_conversion > 1 && (
                                      <button onClick={() => togglePackaging(item.medicine_id)} className={`mt-1.5 px-2.5 py-1 text-[10px] font-bold rounded-lg transition-colors border ${item.is_packaged ? 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'} hover:scale-105 active:scale-95`}>
                                        {item.is_packaged ? item.packaging_unit : item.unit} <ArrowLeftRight className="w-3 h-3 inline-block ml-1" />
                                      </button>
                                    )}
                                  </div>
                                  <button onClick={() => removeFromCart(item.medicine_id)} className="p-1.5 text-slate-400 hover:text-red-500 bg-slate-100/80 dark:bg-slate-900/50 rounded-full transition-colors active:scale-90 shrink-0">
                                    <XCircle className="w-5 h-5" />
                                  </button>
                                </div>
                                <div className="flex items-center justify-between">
                                  <div className="flex flex-col">
                                    <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">Rp {(item.unit_price * (item.is_packaged ? item.packaging_conversion : 1) * item.qty).toLocaleString('id-ID')}</p>
                                    {item.is_packaged && <p className="text-[10px] text-slate-400 font-medium">@ Rp {(item.unit_price * item.packaging_conversion).toLocaleString('id-ID')}/{item.packaging_unit}</p>}
                                  </div>
                                  <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-slate-900/50 p-1.5 rounded-full border border-slate-200/50 dark:border-slate-800/50">
                                    <button onClick={() => updateQty(item.medicine_id, -1)} className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400 shadow-sm transition-all active:scale-90"><Minus className="w-4 h-4" /></button>
                                    <span className="text-sm font-bold w-8 text-center text-slate-900 dark:text-white">{item.qty}</span>
                                    <button onClick={() => updateQty(item.medicine_id, 1)} className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400 shadow-sm transition-all active:scale-90" disabled={(item.is_packaged ? (item.qty + 1) * item.packaging_conversion : item.qty + 1) > item.max_stock}><Plus className="w-4 h-4" /></button>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        )}
                    </div>

                    {/* Controls Panel */}
                    <div className="shrink-0 bg-slate-50/50 dark:bg-slate-950/50 border-t border-slate-200/50 dark:border-slate-800/50">
                      
                      {/* Accordion Controls */}
                      <div className="p-5 space-y-4">
                        {/* E-Resep */}
                        <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                          <label className="flex items-center gap-3 cursor-pointer select-none">
                            <input type="checkbox" checked={usePrescription} onChange={(e) => setUsePrescription(e.target.checked)} className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 bg-slate-50" />
                            <span className="font-semibold text-sm text-slate-900 dark:text-white">Integrasi E-Resep</span>
                          </label>
                          <AnimatePresence>
                            {usePrescription && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="pt-3 space-y-2 overflow-hidden">
                                {readyPrescriptions && readyPrescriptions.length > 0 && (
                                  <select className="w-full p-3 bg-blue-50/50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/30 rounded-xl text-sm font-semibold text-blue-800 dark:text-blue-300" value={selectedPrescriptionId || ''} onChange={(e) => {
                                    const pId = Number(e.target.value); setSelectedPrescriptionId(pId)
                                    const p = readyPrescriptions.find((x: any) => x.id === pId)
                                    if (p) { setDoctorName(p.doctor_name); setPatientName(p.patient_name); setPrescriptionNumber(p.prescription_number) }
                                  }}>
                                    <option value="">-- Tarik Data E-Resep --</option>
                                    {readyPrescriptions.map((p: any) => (<option key={p.id} value={p.id}>{p.prescription_number} - {p.patient_name}</option>))}
                                  </select>
                                )}
                                <input type="text" placeholder="Nama Pasien" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="w-full p-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl border-none ring-1 ring-slate-200 dark:ring-slate-700 focus:ring-blue-500" />
                                <input type="text" placeholder="Nama Dokter" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="w-full p-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl border-none ring-1 ring-slate-200 dark:ring-slate-700 focus:ring-blue-500" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        
                        {/* Discount */}
                        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                          <Calculator className="w-5 h-5 text-slate-400" />
                          <input type="number" min="0" placeholder="Diskon (Rp)" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value ? Number(e.target.value) : '')} className="flex-1 text-sm font-bold bg-transparent border-none focus:ring-0 p-0 text-slate-900 dark:text-white placeholder:font-normal" />
                        </div>
                      </div>

                      {/* Checkout Area */}
                      <div className="p-4 lg:p-6 pt-0">
                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-[2rem] p-6 shadow-sm border border-white/60 dark:border-slate-700/50">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-[15px] text-slate-500 dark:text-slate-400 font-medium">Subtotal</p>
                            <p className="text-[15px] font-bold text-slate-900 dark:text-white">Rp {subTotalAmount.toLocaleString('id-ID')}</p>
                          </div>
                          {Number(discountAmount) > 0 && (
                            <div className="flex items-center justify-between mb-3 text-red-500">
                              <p className="text-[15px] font-medium">Diskon</p>
                              <p className="text-[15px] font-bold">- Rp {Number(discountAmount).toLocaleString('id-ID')}</p>
                            </div>
                          )}
                          <div className="flex items-center justify-between mb-6 pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                            <p className="text-base font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Total</p>
                            <p className="text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight">Rp {finalAmount.toLocaleString('id-ID')}</p>
                          </div>
                          
                          <div className="flex gap-3 mb-6 bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
                            <button onClick={() => setPaymentMethod('cash')} className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-[15px] font-bold transition-all ${paymentMethod === 'cash' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}><Banknote className="w-5 h-5" /> Tunai</button>
                            <button onClick={() => setPaymentMethod('qris')} className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-[15px] font-bold transition-all ${paymentMethod === 'qris' ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}><CreditCard className="w-5 h-5" /> QRIS</button>
                          </div>

                          <AnimatePresence>
                            {paymentMethod === 'cash' && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-6 space-y-4 overflow-hidden">
                                <div className="grid grid-cols-4 gap-3">
                                  <button onClick={() => setCashGiven(finalAmount)} className="py-3 text-[15px] font-bold rounded-2xl bg-slate-100 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm active:scale-95">Pas</button>
                                  <button onClick={() => setCashGiven(20000)} className="py-3 text-[15px] font-bold rounded-2xl bg-slate-100 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm active:scale-95">20K</button>
                                  <button onClick={() => setCashGiven(50000)} className="py-3 text-[15px] font-bold rounded-2xl bg-slate-100 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm active:scale-95">50K</button>
                                  <button onClick={() => setCashGiven(100000)} className="py-3 text-[15px] font-bold rounded-2xl bg-slate-100 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm active:scale-95">100K</button>
                                </div>
                                <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-inner overflow-hidden">
                                  <span className="text-[15px] font-semibold text-slate-500 shrink-0">Tunai (Rp)</span>
                                  <input type="number" min="0" placeholder="Ketik nominal..." value={cashGiven} onChange={(e) => setCashGiven(e.target.value ? Number(e.target.value) : '')} className="flex-1 w-full min-w-0 text-right font-black text-2xl bg-transparent border-none focus:ring-0 p-0 text-slate-900 dark:text-white placeholder:text-base placeholder:font-normal" />
                                </div>
                                {typeof cashGiven === 'number' && cashGiven >= finalAmount && (
                                  <div className="flex items-center justify-between px-3 pt-2 text-emerald-600 dark:text-emerald-400">
                                    <span className="text-sm font-extrabold uppercase tracking-widest">Kembalian</span>
                                    <span className="text-2xl font-black">Rp {changeAmount.toLocaleString('id-ID')}</span>
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <button onClick={handleCheckout} disabled={cart.length === 0 || isCheckingOut || (paymentMethod === 'cash' && (typeof cashGiven !== 'number' || cashGiven < finalAmount))} className="w-full py-5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white font-black text-lg rounded-2xl transition-all shadow-[0_8px_30px_rgba(37,99,235,0.3)] active:scale-[0.98] disabled:shadow-none">
                            {isCheckingOut ? 'Memproses...' : 'Checkout (Alt+B)'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                   <div className="flex-1 flex flex-col p-8 items-center justify-center text-center">
                     <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 20, stiffness: 200 }} className="w-24 h-24 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(52,211,153,0.3)]">
                       <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
                     </motion.div>
                     <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3">Transaksi Berhasil!</h3>
                     <p className="text-slate-500 dark:text-slate-400 mb-10 font-mono text-lg bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">{checkoutSuccess.invoice_number}</p>
                     
                     <div className="w-full space-y-4 mt-auto">
                       <button onClick={printReceipt} disabled={isPrinting} className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl hover:bg-blue-500 transition-colors shadow-[0_8px_30px_rgba(37,99,235,0.3)] flex items-center justify-center gap-3 active:scale-[0.98]">
                         <Printer className="w-6 h-6" /> {isPrinting ? 'Menyiapkan PDF...' : 'Cetak Struk PDF'}
                       </button>
                       <button onClick={resetKasir} className="w-full py-5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-lg rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-2 border-slate-200 dark:border-slate-700 active:scale-[0.98]">
                         Transaksi Baru
                       </button>
                     </div>
                   </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>

      {/* Hidden Receipt */}
      {checkoutSuccess && (
        <div className="fixed top-[200vh] left-[200vw] pointer-events-none opacity-0">
          <div ref={receiptRef} className="bg-white p-5 text-black font-mono" style={{ width: '302px', fontSize: '12px', lineHeight: '1.5' }}>
            <div className="text-center mb-4">
              <p className="font-black text-base tracking-wide">FARMANAVA</p>
              <p className="font-bold text-sm">{user?.branch_name || 'APOTEK UTAMA'}</p>
              <p className="text-[11px] mt-0.5">SIA: 449.1/{new Date().getFullYear()}.01</p>
              <p className="text-[11px]">{user?.branch_city || 'Indonesia'}</p>
            </div>
            <div className="border-t-2 border-dashed border-black my-2" />
            <div className="space-y-0.5 mb-3 text-[11px]">
              <div className="flex justify-between"><span>No</span><span className="font-bold">{checkoutSuccess.invoice_number}</span></div>
              <div className="flex justify-between"><span>Kasir</span><span>{user?.name || 'Kasir'}</span></div>
              <div className="flex justify-between"><span>Waktu</span><span>{new Date().toLocaleString('id-ID')}</span></div>
            </div>
            <div className="border-t border-dashed border-black/40 my-2" />
            <div className="space-y-2 mb-3">
              {checkoutSuccess.items?.map((item: any, idx: number) => (
                <div key={idx}>
                  <p className="font-bold">{item.medicine?.name || 'Item'}</p>
                  <div className="flex justify-between text-[11px]">
                    <span>{item.qty} x Rp {Number(item.unit_price).toLocaleString('id-ID')}</span>
                    <span className="font-semibold">Rp {(item.qty * item.unit_price).toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t-2 border-dashed border-black mt-1 pt-2">
              <div className="flex justify-between mb-1"><span>Subtotal</span><span>Rp {Number(checkoutSuccess.total_amount + (checkoutSuccess.discount_amount || 0)).toLocaleString('id-ID')}</span></div>
              {Number(checkoutSuccess.discount_amount) > 0 && <div className="flex justify-between text-[11px] mb-1"><span>Diskon</span><span>- Rp {Number(checkoutSuccess.discount_amount).toLocaleString('id-ID')}</span></div>}
              <div className="flex justify-between font-black text-sm pt-1 border-t border-dashed border-black/40"><span>TOTAL</span><span>Rp {Number(checkoutSuccess.total_amount).toLocaleString('id-ID')}</span></div>
              <div className="flex justify-between text-[11px] pt-1"><span>BAYAR ({checkoutSuccess.payment_method.toUpperCase()})</span><span>Rp {(checkoutSuccess.payment_method==='cash' && checkoutSuccess.cash_given ? checkoutSuccess.cash_given : checkoutSuccess.total_amount).toLocaleString('id-ID')}</span></div>
              {checkoutSuccess.payment_method==='cash' && checkoutSuccess.change_amount > 0 && <div className="flex justify-between text-[11px]"><span>KEMBALI</span><span>Rp {Number(checkoutSuccess.change_amount).toLocaleString('id-ID')}</span></div>}
            </div>
            <div className="flex flex-col items-center mt-4">
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(checkoutSuccess.invoice_number)}`} alt="QR Invoice" className="w-20 h-20" />
            </div>
            <div className="text-center mt-4 text-[10px] space-y-0.5">
              <p className="font-bold">— Terima Kasih —</p>
              <p>Semoga Lekas Sembuh 🌿</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
