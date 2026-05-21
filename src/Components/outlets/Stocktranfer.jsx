import React, { useState, useMemo, useEffect } from 'react';
import { 
  ArrowRightLeft, 
  Package, 
  Store, 
  AlertCircle, 
  CheckCircle2, 
  ChevronRight,
  Boxes,
  Search,
  ArrowLeft,
  Trash2,
  Plus,
  Send,
  RefreshCw
} from 'lucide-react';
import { ref, get, update,push,child } from 'firebase/database';
import { database } from '../../Database/firebase';

const OUTLETS = [
  { id: "OUT001", name: "OUT001" },
  // { id: "OUT002", name: "Bazaar" },
  // { id: "OUT003", name: "New Market" }
];

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedOutlet, setSelectedOutlet] = useState("");
  const [transferQty, setTransferQty] = useState(0);
  const [transferList, setTransferList] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Function to fetch products using 'get' for instant snapshot
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const productsRef = ref(database, 'products');
      const snapshot = await get(productsRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const productArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setProducts(productArray);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error("Firebase fetch error:", error);
      setStatus({ type: 'error', message: 'Failed to load products.' });
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      (p.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) || 
      (p.id?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    );
  }, [products, searchTerm]);

  const addToTransferList = () => {
    if (!selectedProduct || !selectedVariant) return;
    if (transferQty <= 0) {
      setStatus({ type: 'error', message: 'Qty > 0 required.' });
      return;
    }
    
    if (transferQty > (selectedVariant.current_stock || 0)) {
      setStatus({ type: 'error', message: 'Insufficient stock.' });
      return;
    }

    const existingIndex = transferList.findIndex(item => 
      item.product_id === selectedProduct.id && item.variant_id === selectedVariant.id
    );

    if (existingIndex > -1) {
      const newList = [...transferList];
      newList[existingIndex].qty += Number(transferQty);
      setTransferList(newList);
    } else {
      setTransferList([
        ...transferList,
        {
          product_id: selectedProduct.id,
          product_name: selectedProduct.name,
          variant_id: selectedVariant.id,
          size: selectedVariant.size,
          qty: Number(transferQty)
        }
      ]);
    }

    setSelectedVariant(null);
    setTransferQty(0);
    setSelectedProduct(null); 
    setStatus({ type: 'success', message: 'Added to queue.' });
  };

  const removeFromList = (index) => {
    setTransferList(transferList.filter((_, i) => i !== index));
  };

  const handleBulkTransfer = async () => {
    if (!selectedOutlet ) {
      setStatus({ type: 'error', message: 'Auth required or outlet not selected.' });
      return;
    }
    
    setIsSubmitting(true);
    setStatus({ type: 'info', message: 'Processing transfer...' });

    try {
      const updates = {};
      const timestamp = new Date().toISOString();
      const outletName = OUTLETS.find(o => o.id === selectedOutlet)?.name || "Unknown Outlet";
      
      // We'll create a single log entry for the whole batch
      const logRef = push(child(ref(database), 'transfer_logs'));
      const logId = logRef.key;

      // First, get current outlet inventory snapshots to increment correctly
      const outletInventorySnapshot = await get(ref(database, `outlets/${selectedOutlet}/inventory`));
      const outletData = outletInventorySnapshot.val() || {};

      transferList.forEach(item => {
        const product = products.find(p => p.id === item.product_id);
        if (product && product.variants && product.variants[item.variant_id]) {
          // 1. Deduct from Main Warehouse
          const currentVariantStock = product.variants[item.variant_id].current_stock || 0;
          const currentTotalStock = product.current_stock || 0;
          
          updates[`products/${item.product_id}/variants/${item.variant_id}/current_stock`] = currentVariantStock - item.qty;
          updates[`products/${item.product_id}/current_stock`] = currentTotalStock - item.qty;

          // 2. Increment Outlet Inventory
          const currentOutletStock = outletData[item.product_id]?.variants?.[item.variant_id]?.current_stock || 0;
          updates[`outlets/inventory/${selectedOutlet}/${item.product_id}/product_id`] = item.product_id;
          updates[`outlets/inventory/${selectedOutlet}/${item.product_id}/name`] = item.product_name;
          updates[`outlets/inventory/${selectedOutlet}/${item.product_id}/variants/${item.variant_id}/size`] = item.size;
          updates[`outlets/inventory/${selectedOutlet}/${item.product_id}/variants/${item.variant_id}/current_stock`] = currentOutletStock + item.qty;
        }
      });

      // 3. Add to Logs
      updates[`transfer_logs/${logId}`] = {
        timestamp,
        outletId: selectedOutlet,
        outletName,
        items: transferList,
        totalItems: transferList.length,
        status: 'completed'
      };

      await update(ref(database), updates);
      
      await fetchProducts();
      
      setIsSubmitting(false);
      setStatus({ type: 'success', message: 'Stock transferred and logged successfully.' });
      setTransferList([]);
      setSelectedProduct(null);
    } catch (error) {
      console.error("Transfer error:", error);
      setIsSubmitting(false);
      setStatus({ type: 'error', message: 'Update failed. Check connection.' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-3 md:p-5 font-sans text-sm">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-row items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded text-white shadow-sm">
              <ArrowRightLeft size={18} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight tracking-tight">Stock Transfer</h1>
              {/* <p className="text-slate-500 text-[11px]">
                {loading ? 'Fetching...' : `Inventory: ${products.length} Items`}
              </p> */}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchProducts} 
              disabled={loading}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white rounded border border-transparent hover:border-slate-200 transition-all"
              title="Refresh Data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            {selectedProduct && (
              <button onClick={() => setSelectedProduct(null)} className="flex items-center gap-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors">
                <ArrowLeft size={14} /> Back
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-4">
            {loading && products.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 h-[600px] flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-[3px] border-blue-600/10 border-t-blue-600 rounded-full animate-spin" />
                  <p className="text-slate-400 font-medium text-xs uppercase tracking-widest">Loading Records</p>
                </div>
              </div>
            ) : !selectedProduct ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[600px]">
                <div className="p-3 border-b border-slate-100 bg-slate-50/50 sticky top-0 z-10">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input 
                      type="text" 
                      placeholder={`Search ${products.length} products...`}
                      className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(p => (
                      <div key={p.id} onClick={() => setSelectedProduct(p)} className="p-3 px-4 hover:bg-blue-50/30 cursor-pointer flex items-center justify-between border-b border-slate-50 last:border-0 group transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="bg-slate-100 p-2 rounded-lg text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                            <Package size={18} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 leading-none">{p.name || 'Unnamed'}</p>
                            <p className="text-[10px] text-slate-400 mt-1 uppercase font-semibold tracking-wider">{p.id}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-5">
                          <div className="text-right">
                            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Loose Stock</p>
                            <p className="font-black text-slate-700">{p.loose_stock || 0} Kg</p>
                          </div>
                          <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-400 transform group-hover:translate-x-1 transition-all" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-300">
                      <Search size={48} strokeWidth={1} />
                      <p className="mt-4 text-sm font-medium">No matches found</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 min-h-[300px] animate-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-black text-slate-800 text-lg flex items-center gap-2">
                    <Package size={20} className="text-blue-600" />
                    {selectedProduct.name}
                  </h2>
                  <span className="text-[10px] bg-slate-100 px-2 py-1 rounded-md font-bold text-slate-500 uppercase">{selectedProduct.id}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  {selectedProduct.variants ? Object.entries(selectedProduct.variants).map(([vKey, v]) => (
                    <button
                      key={vKey}
                      onClick={() => { setSelectedVariant({ ...v, id: vKey }); setStatus({type:'', message:''}); }}
                      className={`p-3 rounded-xl border-2 text-left transition-all relative overflow-hidden ${
                        selectedVariant?.id === vKey 
                        ? 'border-blue-600 bg-blue-50' 
                        : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                      }`}
                    >
                      <p className={`font-black text-xs ${selectedVariant?.id === vKey ? 'text-blue-700' : 'text-slate-900'}`}>{v.size || vKey} KG Pack</p>
                      <p className={`text-[11px] font-bold ${selectedVariant?.id === vKey ? 'text-blue-600' : 'text-slate-500'}`}>{v.current_stock || 0} in stock</p>
                    </button>
                  )) : (
                    <p className="text-slate-400 italic text-xs py-4 col-span-full text-center">No variations available</p>
                  )}
                </div>

                {selectedVariant && (
                  <div className="bg-slate-900 rounded-xl p-4 flex items-end gap-4 animate-in fade-in zoom-in-95 duration-200 shadow-lg shadow-slate-200">
                    <div className="flex-1">
                      <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Quantity to Transfer</label>
                      <input 
                        type="number"
                        value={transferQty || ''}
                        onChange={(e) => setTransferQty(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-full bg-slate-800 text-white p-2.5 text-lg font-black rounded-lg outline-none focus:ring-2 focus:ring-blue-500 transition-all border border-slate-700"
                        autoFocus
                      />
                    </div>
                    <button onClick={addToTransferList} className="bg-blue-600 text-white px-6 py-3 rounded-lg text-sm font-black hover:bg-blue-500 flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap">
                      <Plus size={18} strokeWidth={3} /> ADD ITEM
                    </button>
                  </div>
                )}
              </div>
            )}

            {status.message && (
              <div className={`p-3 px-4 rounded-lg text-[11px] font-bold flex items-center gap-3 border animate-in slide-in-from-top-2 ${
                status.type === 'error' ? 'bg-red-50 border-red-200 text-red-600' : 
                status.type === 'success' ? 'bg-green-50 border-green-200 text-green-600' : 
                'bg-blue-50 border-blue-200 text-blue-600'
              }`}>
                {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                {status.message.toUpperCase()}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full min-h-[600px] max-h-[600px]">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 font-black text-[10px] uppercase tracking-widest flex items-center justify-between sticky top-0">
                <div className="flex items-center gap-2">
                  <Boxes size={14} className="text-blue-600" />
                  Transfer Queue
                </div>
                <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{transferList.length}</span>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                {transferList.map((item, index) => (
                  <div key={`${item.product_id}-${item.variant_id}`} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between group hover:border-blue-200 transition-colors animate-in fade-in slide-in-from-right-4">
                    <div className="overflow-hidden">
                      <p className="font-black text-slate-800 text-xs leading-tight truncate">{item.product_name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter mt-0.5">{item.size}KG Pack</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="bg-blue-600 text-white px-2 py-1 rounded-lg text-[10px] font-black">x{item.qty}</span>
                      </div>
                      <button onClick={() => removeFromList(index)} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {transferList.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300 py-20 opacity-60">
                    <Boxes size={40} strokeWidth={1} />
                    <p className="text-[11px] mt-4 font-black uppercase tracking-widest">Queue is empty</p>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-xl mt-auto">
                <div className="mb-4">
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Select Destination</label>
                  <select 
                    value={selectedOutlet}
                    onChange={(e) => setSelectedOutlet(e.target.value)}
                    className="w-full p-2.5 text-xs font-bold bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Choose Outlet...</option>
                    {OUTLETS.map(o => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  disabled={isSubmitting || transferList.length === 0 || !selectedOutlet}
                  onClick={handleBulkTransfer}
                  className={`w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-widest text-white shadow-lg transition-all flex items-center justify-center gap-3 active:scale-[0.97] ${
                    isSubmitting || transferList.length === 0 || !selectedOutlet
                      ? 'bg-slate-300 cursor-not-allowed shadow-none'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                  }`}
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <> <Send size={14} strokeWidth={2.5} /> Confirm Dispatch </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>
    </div>
  );
}