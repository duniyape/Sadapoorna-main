import React, { useState, useEffect } from 'react';
import { 
  ref, 
  get, 
  push, update, child

} from 'firebase/database';
import { 
  Package, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Truck, 
  AlertCircle,
  Clock,
  ChevronRight,
  Send,
  Search,
  Gauge,
  ClipboardList,
  LayoutDashboard,
  Calendar,
  X,
  Info,
  ArrowUpCircle,
  ArrowDownCircle
} from 'lucide-react';
import { database } from '../../Database/firebase';
import {processWarehouseMovement} from './Update_vehicle_stock';

// --- Sub-Component: Driver View (Original Inventory Manager) ---
function DriverView({user,username, products, onSubmitSuccess }) {
  const [items, setItems] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [newItem, setNewItem] = useState({ variant: '', quantity: 1 });
  const [assignto, setAssignto] = useState('');
  const [remark, setRemark] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [type, settype] = useState("OUT");

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!selectedProductId || !newItem.variant) {
      setError('Select product and variant');
      return;
    }
    console.log(selectedProduct)
    
    setItems([...items, { 
      ...newItem,
      status:selectedProduct.variants[newItem.variant]?.status ?? true,
      id: Date.now(), 
      name: selectedProduct.name,
      productId: selectedProductId,
      loose: selectedProduct.loose ?? true,
    }]);

    setSelectedProductId('');
    setNewItem({ variant: '', quantity: 1 });
  };

  const removeItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleSubmit = async () => {
    if (items.length === 0) {
      setError('Manifest is empty.');
      return;
    }
  if (items.some(p=>!p.quantity || p.quantity<=0)){
      setError('Quantity must be at least 1 for all products.');
      return;
    }
      if (assignto === ""|| remark.trim() === "") {
      setError('Assign to and Remark are required.');
      return;
    }
    setIsSubmitting(true);
    try {
       const newPostKey = push(child(ref(database), 'warehouses/logs')).key;
          const createdAt = new Date().toISOString();
          // First update stock logic
          // await updateStocksAndLog(items, type);
          const res=await processWarehouseMovement(type, items );
          if(res.error){
            throw new Error(res.error);
          }
          console.log("Warehouse movement result:", res);

          // Prepare atomic updates
          const updates = {};
          const payload={
              items,
              id: newPostKey,
              created_at: createdAt,
              user,
              createdby:username,
              AssignTo: assignto,
              remark,
              type
          }
          updates[`warehouses/logs/${newPostKey}`] = payload
          if (assignto !== "other") {
            updates[`fleet_management/logs/-Ofe0CF76oT3Uu6IDxyn/${newPostKey}`] = payload
            for (const item of items) {
              const vehicleSnap = await get(ref(database, `fleet_management/Inventory/${assignto}/${item.productId}/${item.variant}`));
              const currentVehicleQty = vehicleSnap.exists() ? vehicleSnap.val().quantity : 0;
              updates[`fleet_management/Inventory/${assignto}/${item.productId}/${item.variant}`] = {
                name: item.name,
                quantity: currentVehicleQty + item.quantity,
              };
            }
        }
          // Single atomic write
          await update(ref(database), updates);

      setIsSubmitting(false);
      setItems([]);
      setRemark('');
      setAssignto('');
      onSubmitSuccess();
    } catch (err) {
      console.error("Submission error:", err);
      setIsSubmitting(false);
      setError(err.message || 'An error occurred during submission.');
    }
  };

   
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-1">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sticky top-4">
           
          <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Search size={16} className="text-indigo-600" />
            Select Product
          </h2>
          
          <form onSubmit={handleAddItem} className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Product</label>
              <select 
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setNewItem(prev => ({ ...prev, variant: '' }));
                }}
              >
                <option value="">{products.length ? 'Choose item...' : 'Checking Inventory...'}</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Variant / Size</label>
              <select 
                disabled={!selectedProductId}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400"
                value={newItem.variant}
                onChange={(e) => setNewItem({ ...newItem, variant: e.target.value })}
              >
                <option value="">Select Size...</option>
                {selectedProduct && selectedProduct.variants && (
                  Array.isArray(selectedProduct.variants) 
                    ? selectedProduct.variants.map(v => <option key={v} value={v}>{v}</option>)
                    : Object.keys(selectedProduct.variants).map(v => <option key={v} value={v}>{v}</option>)
                )}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Quantity</label>
              <input 
                type="number"
                min="1"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                value={newItem.quantity}
                onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value === '' ? '' : parseInt(e.target.value) })}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-2 mt-1 transition-transform active:scale-95"
            >
              <Plus size={16} />
              Add to Manifest
            </button>
          </form>
        </div>
      </section>

      <section className="lg:col-span-2">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
          <div className="flex p-1 bg-slate-100 rounded-lg m-2">
              <button
                type="button"
                onClick={() => settype('IN')}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-[11px] font-bold rounded-md transition-all ${
                  type === 'IN' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <ArrowDownCircle size={14} /> STOCK IN
              </button>
              <button
                type="button"
                onClick={() => settype("OUT")}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-[11px] font-bold rounded-md transition-all ${
                  type === 'OUT' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <ArrowUpCircle size={14} /> STOCK OUT
              </button>
            </div>
          <div className="px-4 py-1 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Package className="text-indigo-600" size={16} />
              <h2 className="text-sm font-bold text-slate-800">Current Manifest</h2>
            </div>
            <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] font-bold">
              {items.length} Items
            </span>
          </div>

          <div className="divide-y divide-slate-100 grow min-h-[200px]">
            {items.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="text-slate-200 mx-auto mb-2" size={32} />
                <p className="text-slate-400 text-xs">Manifest is empty.</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="shrink-0 h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-indigo-500 transition-colors">
                      <Package size={16} />
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 truncate">{item.name} ({item.variant})</span>
                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-1 rounded">x{item.quantity}</span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
          
          {items.length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-4">
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                
                 <div className="mb-3">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Assign To</label>
              <select 
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400"
                value={assignto}
                onChange={(e) => setAssignto(e.target.value)}
              >
                <option value="">Select</option>
                <option value={'other'}>OTHERS</option>
                <option value={"-Ofe0CF76oT3Uu6IDxyn"}>TATA ACE GOLD</option>
              </select>
            </div>
            <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Remark</label>
                  <input 
                    type="text"
                    placeholder="Remark"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono"
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-1.5 text-red-600 bg-red-50 p-2 rounded text-[11px]">
                  <AlertCircle size={12} />
                  <span>{error}</span>
                </div>
              )}

              <button 
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold py-2.5 px-6 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 text-xs"
              >
                {isSubmitting ? (
                  <div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Finalize & Sync
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}






// --- Sub-Component: Item Detail Modal ---
function ManifestModal({ manifest, onClose }) {
  if (!manifest) return null;

  return (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-slate-900/40 backdrop-blur-sm">
    <div className="bg-white w-full max-w-[600px] rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
      
      {/* Compact Header */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 leading-tight my-0.5">Manifest Details</h3>
          <p className="text-[10px] text-slate-500 font-medium tabular-nums">
            {new Date(manifest.created_at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
          </p>
        </div>
        <button 
          onClick={onClose}
          className="p-1.5 hover:bg-slate-200 rounded-md text-slate-400 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Logistics Meta */}
      <div className="px-4 py-2 border-b border-slate-100 bg-white">
        <div className="flex justify-between items-baseline">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Issuer</span>
          <span className="text-[11px] font-bold text-slate-800 uppercase">{manifest.createdby}</span>
        </div>
        {manifest.remark && (
          <div className="mt-1 flex gap-2 items-start">
            <span className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed">Note:</span>
            <p className="text-[11px] text-slate-600 leading-tight truncate hover:text-clip hover:whitespace-normal">
              {manifest.remark}
            </p>
          </div>
        )}
      </div>

      {/* Tight Items List */}
      <div className="p-2 max-h-[45vh] overflow-y-auto bg-white">
        <div className="space-y-1">
          {manifest.items?.map((item, idx) => (
            <div 
              key={idx} 
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-colors"
            >
              <div className="min-w-0 flex-1 pr-2">
                <p className="text-[12px] font-bold text-slate-800 leading-none truncate">
                  {item.name}
                </p>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5 tracking-tighter truncate">
                  {item.variant}
                </p>
              </div>
              <div className="flex-shrink-0 flex items-center gap-1.5">
                <span className="text-[9px] font-bold text-slate-400">×</span>
                <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 min-w-[24px] text-center">
                  {item.quantity}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Minimal Footer */}
      <div className="px-3 py-3 border-t border-slate-100 flex gap-2">
        <button 
          onClick={onClose}
          className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-1.5 rounded-lg text-[11px] uppercase tracking-wider transition-all shadow-sm"
        >
          Close
        </button>
      </div>
    </div>
  </div>
);
}



// --- Sub-Component: Admin View ---
function AdminView() {
  const [manifests, setManifests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedManifest, setSelectedManifest] = useState(null);

  useEffect(() => {
    const fetchManifests = async () => {
      let manifestsRef = ref(database, 'warehouses/logs');
      try {
        const snapshot = await get(manifestsRef);
        if (snapshot.exists()) {
          const data = Object.values(snapshot.val());
          const list = data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          setManifests(list);
          console.log(list)
        }
      } catch (err) {
        console.error("Error fetching manifests:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchManifests();
  }, []);

  if (loading) return <div className="text-center py-20 text-slate-400 animate-pulse">Loading fleet records...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50/30">
          <ClipboardList size={16} className="text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800">Submission History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Date & Time</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Type</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Item Count</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">To</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {manifests.map(m => (
                <tr 
                  key={m.id} 
                  className="hover:bg-indigo-50/30 transition-colors cursor-pointer group"
                  onClick={() => setSelectedManifest(m)}
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-slate-300" />
                      <div>
                        <span className="text-slate-700 font-bold block leading-none">
                          {new Date(m.created_at).toLocaleDateString('en-GB')}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span> 
                      </div>
                    </div>
                  </td>
                  <td
                      className={`px-4 py-4 font-mono font-black ${
                        m.type === "IN" ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {m.type}
                    </td>
                  <td className="px-4 py-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-black group-hover:bg-indigo-100 group-hover:text-indigo-700 transition-colors">
                      {m.items?.length || 0} ITEMS
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-black group-hover:bg-indigo-100 group-hover:text-indigo-700 transition-colors">
                      {m.AssignTo === "other" ? m.remark||"N/A" : "TATA ACE GOLD"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right pr-6">
                    <button className="text-indigos-600 font-bold text-[11px] flex items-center gap-1 ml-auto">
                      <Info size={12} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedManifest && (
        <ManifestModal 
          manifest={selectedManifest} 
          onClose={() => setSelectedManifest(null)} 
        />
      )}
    </div>
  );
}

// --- Main App Entry ---
export default function App({user,name}) {
  const [products, setProducts] = useState([]);
  const [view, setView] = useState('log'); 
  const [submitted, setSubmitted] = useState(false);

  // Fetch Products using 'get' (One-time fetch)
  useEffect(() => {
    const fetchProducts = async () => {
      const productsRef = ref(database, 'products');
      try {
        const snapshot = await get(productsRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          const productList = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          }));
          setProducts(productList);
        }
      } catch (err) {
        console.error("RTDB Fetch error:", err);
      }
    };
    fetchProducts();
  }, []);

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-sm">
        <div className="max-w-sm w-full bg-white rounded-xl shadow-lg p-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Success</h2>
          <p className="text-slate-600 mb-6">Inverntory synced successfully.</p>
          <button onClick={() => setSubmitted(false)} className="w-full bg-indigo-600 text-white font-semibold py-2 rounded-lg transition-colors">
            Start New Log
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[90vh] bg-slate-50 p-3 md:p-6 text-sm font-sans">
      <div className="max-w-4xl mx-auto">
        <header className="mb-2 md:mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-[15px] uppercase tracking-wider">
              <Truck size={20} />
              <span>Warehouse Management</span>
            </div>
          </div>
          
         <nav className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button 
              onClick={() => setView('log')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                view === 'log' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutDashboard size={14} />
              Log
            </button>
            <button 
              onClick={() => setView('History')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                view === 'History' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardList size={14} />
              History
            </button>
          </nav>
        </header>

        {view === 'log' ? (
          <DriverView user={user} username={name} products={products} onSubmitSuccess={() => setSubmitted(true)} />
        ) : (
          <AdminView />
        )}
      </div>
    </div>
  );
}


async function 
updateStocksAndLog(products, movementType) {
  console.log("Updating stocks for products:", products, "Movement Type:", movementType);

  // Group by itemCode and sum kg
  const grouped = {};
  products.forEach((p) => {
    const quantityKg = parseFloat(p.weight) * p.quantity;
    let key= p.weight>=25?p.uniqueKey:p.itemCode; // Differentiate large packages by uniqueKey
    if(!p.loose){
      key=p.uniqueKey
    }
    if (!grouped[key]) {
      grouped[key] = {
        ...p,
        totalKg: 0,
        movements: [],
      };
    }

    grouped[key].totalKg += quantityKg;
    grouped[key].movements.push({
      ...p,
      quantityKg,
    });
  });
  console.log(grouped)

  // Process each uniqueKey
  for (const itemCode in grouped) {
    try {
      const productRef = ref(database, `warehouses/products/${itemCode}`);
      const snapshot = await get(productRef);
      let currentStockKg = 0;
      let productData = {};
      if (snapshot.exists()) {
        let data = snapshot.val();
        productData = {
          name: grouped[itemCode].name,
          itemCode:grouped[itemCode].itemCode,
          id: itemCode,
          loose:grouped[itemCode].loose,
          variant:grouped[itemCode].weight,
          currentStockKg: data.currentStockKg || 0,
        }
        currentStockKg = parseFloat(data.currentStockKg || 0);
      } else {
        productData = {
          name: grouped[itemCode].name,
          itemCode:grouped[itemCode].itemCode,
          id: itemCode,
          loose:grouped[itemCode].loose,
          variant:grouped[itemCode].weight,
          currentStockKg: 0,
        };
      }

      // Update stock once per itemCode
      if (movementType === "IN") {
        currentStockKg += grouped[itemCode].totalKg;
      } else if (movementType === "OUT") {
        currentStockKg -= grouped[itemCode].totalKg;
      }

      // Save updated stock
      // await update(productRef, {
      //   ...productData,
      //   currentStockKg,
      // });

      // Log each movement separately
      for (const movement of grouped[itemCode].movements) {
        const movementRef = ref(database, "warehouses/stockMovements");
        const movementData = {
          itemCode,
          name: movement.name,
          weight: movement.weight,
          movementType,
          quantityUnits: movement.quantity,
          quantityKg: movement.quantityKg,
          date: new Date().toISOString(),
          closingStockKg: currentStockKg,
        };
        // await push(movementRef, movementData);
      }
      console.log(`✅ Stock updated for ${itemCode}, closing: ${currentStockKg}kg`);

    } catch (error) {
      console.error(`❌ Error processing ${itemCode}:`, error);
    }
  }
}



// import React, { useState, useEffect, useRef } from "react";
// import { Html5Qrcode } from "html5-qrcode";
// import { child, push, ref, update ,get ,set} from "firebase/database";
// import { database } from "../../Database/firebase";
// import Swal from "sweetalert2";
// import { useLoader } from "../../loader/LoaderContext";
// import { Scanner } from '@yudiel/react-qr-scanner';
// import { BrowserMultiFormatReader } from "@zxing/browser";
// const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");



// export default function StockManagementPage({user,name}) {
//   const [products, setProducts] = useState([]);
//   const [stocks, setstocks] = useState([]);
//   const [mode, setMode] = useState("OUT");
//   const [windowWidth, setWindowWidth] = useState(window.innerWidth);
//   const [scanning, setScanning] = useState(false);
//   const {showLoader,hideLoader} =  useLoader();
//   const qrRef = useRef(null);
//   const scannerRef = useRef(null);
//   const timeoutRef = useRef(null);

//   useEffect(() => {
//     const handleResize = () => setWindowWidth(window.innerWidth);
//     window.addEventListener("resize", handleResize);
//     return () => window.removeEventListener("resize", handleResize);
//   }, []);

//     const [users, setusers] = useState([]);
//     const [to, setto] = useState(null);
//     const [remark, setremark] = useState(null);
//        useEffect(() => {
//           const fetchUsers = async () => {
//             showLoader()
//             try {
//               const userRef = ref(database, 'users');
//               const snapshot = await get(userRef);
//               if (snapshot.exists()) {
//                 let associates=Object.values(snapshot.val())
//                 setusers(associates.filter(item=>item.approved===true));
//                 console.log(associates);
//               } else {
//                 console.log('No users found');
//               }
//             } catch (error) {
//               console.error('Error fetching users:', error);
//             }finally{
//               hideLoader()
//             }
//           };
//           const fetchstock = async () => {
//             showLoader()
//             try {
//               const userRef = ref(database, 'products');
//               const snapshot = await get(userRef);
//               if (snapshot.exists()) {
//                 setstocks(snapshot.val());
//                 console.log(snapshot.val());
//               } else {
//                 console.log('No users found');
//               }
//             } catch (error) {
//               console.error('Error fetching users:', error);
//             }finally{
//               hideLoader()
//             }
//           };
        
//           fetchUsers();
//           fetchstock();
//         }, []);

//   const handleScan = (decodedText) => {

//     const { productName, productWeight, itemCode, uniqueKey } = decodedText;
//     if (!uniqueKey) {
//       stopScan();
//       return;
//     }
//     console.log("Scanned:", stocks[itemCode]?.loose);
//     const loose = stocks[itemCode]?.loose ?? true;
//     console.log("Loose:",loose)
//    setProducts((prev) => {
//       const existing = prev.find((p) => p.uniqueKey === uniqueKey);
//       if (existing) {
//         return prev.map((p) =>
//           p.uniqueKey === uniqueKey
//             ? { ...p, quantity: p.quantity + 1 }
//             : p
//         );
//       } else {
//         return [
//           ...prev,
//           {
//             name: productName,
//             weight: productWeight,
//             itemCode,
//             uniqueKey,
//             quantity: 1,
//             loose,
//             currentStock: 0,
//           },
//         ];
//       }
//     });

//     stopScan();
//   };

 
//   const handleQtyChange = (id, value) => {
//     let qty = parseInt(value) || null;
//     setProducts((prev) =>
//       prev.map((p) => {
//         if (p.uniqueKey === id) {
//           return { ...p, quantity: qty };
//         }
//         return p;
//       })
//     );
//   };

//   const handleRemove = (id) => {
//     setProducts((prev) => prev.filter((p) => p.uniqueKey !== id));
//   };

//   const handleSubmit = async() => {
//     if (products.length === 0) return
//     if (products.some(p=>!p.quantity || p.quantity<=0)){
//       Swal.fire({
//         title: "Error!",
//         text: "Quantity must be at least 1 for all products.",
//         icon: "error" 
//       });
//       return;
//     }
//     showLoader()
//      try {
//           const newPostKey = push(child(ref(database), 'warehouse/orders')).key;
//           const createdAt = new Date().toISOString();
//           const overName = users.find(u => u.uid === to)?.name || "Self";

//           // First update stock logic
//           await updateStocksAndLog(products, mode);

//           // Prepare atomic updates
//           const updates = {};
          
//           updates[`warehouses/orders/${newPostKey}`] = {
//             products,
//             id: newPostKey,
//             mode,
//             created_at: createdAt,
//             user,
//             name,
//             to: to || user,
//             remark,
//             over: overName
//           };

//           updates[`fleet_management/stock_movement/${newPostKey}`] = {
//             products,
//             id: newPostKey,
//             mode,
//             created_at: createdAt,
//             user,
//             name,
//             to: to || user,
//             remark,
//             over: overName
//           };

//           // Single atomic write
//           await update(ref(database), updates);

//           Swal.fire({
//             title: "Successful!",
//             text: "Updated successfully!",
//             icon: "success",
//           });

//         } catch (error) {
//           console.error('Error in placing order:', error);
//           Swal.fire({
//             title: "Error!",
//             text: error.message || "Something went wrong",
//             icon: "error"
//           });
//         } finally {
//           hideLoader();
//         }
//           console.log("Updated Products:", products);
//     setProducts([]);
//     // alert("Stock updated! Check console for details.");
//   };


//   const videoRef = useRef(null);
//   const codeReaderRef = useRef(null);

//   const processedQRCodes = useRef(new Set());

// const handleDecoded = (result) => {
//   try {
//     const data = JSON.parse(result.getText());
//     // Ignore duplicates
//     if (processedQRCodes.current.has(data.uniqueKey)) return;

//     processedQRCodes.current.add(data.uniqueKey);

//     console.log("Scanned data:", data);
//     handleScan(data); // your existing handler

//     // Stop scanner after successful scan (optional if single scan)
//     stopScan();
//   } catch (e) {
//     console.error("Invalid QR data", e);
//   }
// };

 

//  const startScan = async () => {
//   codeReaderRef.current = new BrowserMultiFormatReader();
//   setScanning(true);

//   // Stop scanning after 1 minute automatically
//   timeoutRef.current = setTimeout(() => {
//     stopScan();
//     alert("QR scan timed out");
//   }, 60000);

//   try {
//     const devices = await BrowserMultiFormatReader.listVideoInputDevices();
//     if (!devices || devices.length === 0) {
//       alert("No camera found");
//       return;
//     }

//     let deviceId = devices[0].deviceId;
//     for (let device of devices) {
//       if (device.label.toLowerCase().includes("back") || device.label.toLowerCase().includes("rear")) {
//         deviceId = device.deviceId;
//         break;
//       }
//     }


//     codeReaderRef.current.decodeFromVideoDevice(
//       deviceId,
//       videoRef.current,
//       (result, err) => {
//         if (result) handleDecoded(result);
//       }
//     );
//   } catch (err) {
//     console.error(err);
//     stopScan();
//   }
// };


//   const stopScan = () => {
//     setScanning(false);
//     clearTimeout(timeoutRef.current);

//     if (videoRef.current
//        && videoRef.current.srcObject) {
//       const stream = videoRef.current.srcObject;
//       stream.getTracks().forEach((track) => track.stop());
//       videoRef.current.srcObject = null;
//     }
//      codeReaderRef.current = null;
//   };

//  return (
//     <div style={pageContainerStyle}>
//       <div style={mainCardStyle}>
//         <h2 style={titleStyle}>Stock Management</h2>

//         {/* Mode selection buttons */}
//         <div style={modeSelectionStyle}>
//           <button
//             style={{
//               ...buttonStyle,
//               backgroundColor: mode === 'IN' ? '#38a169' : '#e2e8f0',
//               color: mode === 'IN' ? '#fff' : '#4a5568',
//             }}
//             onClick={() => setMode('IN')}
//           >
//             IN
//           </button>
//           <button
//             style={{
//               ...buttonStyle,
//               backgroundColor: mode === 'OUT' ? '#e53e3e' : '#e2e8f0',
//               color: mode === 'OUT' ? '#fff' : '#4a5568',
//             }}
//             onClick={() => setMode('OUT')}
//           >
//             OUT
//           </button>
//         </div>

//         <div style={sectionContainerStyle}>
//           {/* QR Scanner Section */}
//           <div style={qrScannerStyle}>
//             <video ref={videoRef} style={videoStyle} />
//             <div style={{ marginTop: '1rem', display: 'flex', gap: '10px', alignItems: 'center',justifyContent:'center' }}>
//               <button
//                 style={scanButtonStyle}
//                 onClick={startScan}
//                 disabled={scanning}
//               >
//                 {scanning ? 'Scanning...' : 'Start Scan'}
//               </button>
//               <button
//                 style={stopButtonStyle}
//                 onClick={stopScan}
//                 disabled={!scanning}
//               >
//                 Stop Scan
//               </button>
//             </div>
//             <p style={{ marginTop: '10px', color: '#718096' }}>
//               {scanning ? 'Point camera to QR code...' : 'Click Start Scan to scan a product'}
//             </p>
//           </div>

//           {/* Product Table */}
//           <div style={tableWrapperStyle}>
//             <table style={tableStyle}>
//               <thead style={tableHeaderStyle}>
//                 <tr>
//                   <th style={cellStyle}>Name</th>
//                   <th style={cellStyle}>Quantity</th>
//                   <th style={cellStyle}>Action</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {products.map((p) => (
//                   <tr key={p.uniqueKey} style={tableRowStyle}>
//                     <td style={{ ...cellStyle, borderBottom: 'none' }}>{p.name} ({p.weight} Kg)</td>
//                     <td style={{ ...cellStyle, borderBottom: 'none' }}>
//                       <input
//                         type="number"
//                         value={p.quantity}
//                         style={inputStyle}
//                         onChange={(e) => handleQtyChange(p.uniqueKey, e.target.value)}
//                       />
//                     </td>
//                     <td style={{ ...cellStyle, borderBottom: 'none' }}>
//                       <button
//                         style={removeButtonStyle}
//                         onClick={() => handleRemove(p.uniqueKey)}
//                       >
//                         Remove
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>

//           <div style={{ textAlign: 'center' }}>
//              <div style={{display: 'flex', flexWrap: 'wrap',gap:10,margin:'10px 0'}}>
//       {/* {ADMIN_UIDS.includes(user)&&<> */}
//       <div style={{
//             flex: '1 1 22%',
//             display: 'flex',
//             flexDirection: 'column',
//             // margin: '10px 0',
//             minWidth: '280px',
//           }}>
//             <select
//               name={to}
//               value={to}
//               onChange={(e)=>setto(e.target.value)}
//               style={{
//                 padding: '8px',
//                 border: '1px solid #ccc',
//                 borderRadius: '4px',
//                 fontSize: '14px',
//               }}
//             >
//               <option value="">Select Associate</option>
//               {users.length>0&&users.map(item=>(<option key={item.uid} value={item.uid}>{item.name}</option>))}
//             </select>
//           </div>
//           <div
//           style={{
//             flex: '1 1 22%',
//             display: 'flex',
//             flexDirection: 'column',
//             minWidth: '120px',
//           }}
//         >
//            <input
//               required
//               type='text'
//               value={remark}
//               placeholder="Remark"
//               onChange={(e) =>setremark(e.target.value)}
//               style={{
//                 padding: '8px',
//                 border: '1px solid #ccc',
//                 borderRadius: '4px',
//                 fontSize: '14px',
//                 backgroundColor: '#fff',
//               }}
//             />
//             </div>
//             {/* </>} */}
//           </div>


//             <button style={submitButtonStyle} onClick={handleSubmit}>
//               Update Stock
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };





//    const pageContainerStyle = {
//     fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
//     backgroundColor: '#f5f7fa',
//     minHeight: '100vh',
//     // padding: '2rem',
//   };

//   const mainCardStyle = {
//     backgroundColor: '#fff',
//     // maxWidth: '960px',
//     margin: '0 auto',
//     borderRadius: '12px',
//     boxShadow: '0 8px 24px rgba(0, 0, 0, 0.1)',
//     padding: '1rem',
//   };

//   const titleStyle = {
//     textAlign: 'center',
//     marginBottom: '1.5rem',
//     fontSize: '1.5rem',
//     fontWeight: '600',
//     color: '#1a202c',
//   };

//   const modeSelectionStyle = {
//     display: 'flex',
//     justifyContent: 'center',
//     gap: '10px',
//     marginBottom: '2rem',
//   };

//   const buttonStyle = {
//     padding: '12px 24px',
//     border: 'none',
//     borderRadius: '8px',
//     cursor: 'pointer',
//     fontWeight: 'bold',
//     transition: 'background-color 0.3s ease, color 0.3s ease',
//   };

//   const sectionContainerStyle = {
//     display: 'flex',
//     flexDirection: 'column',
//     gap: '2rem',
//   };

//   const qrScannerStyle = {
//     backgroundColor: '#f0f4f8',
//     padding: '1.5rem',
//     borderRadius: '10px',
//     boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.1)',
//     textAlign: 'center',
//   };

//   const videoStyle = {
//     width: '100%',
//     maxWidth: '280px',
//     aspectRatio: '1 / 1',
//     backgroundColor: '#000',
//     borderRadius: '8px',
//     margin: 'auto',
//   };

//   const scanButtonStyle = {
//     padding: '10px 20px',
//     backgroundColor: '#4299e1',
//     color: '#fff',
//     border: 'none',
//     borderRadius: '6px',
//     cursor: 'pointer',
//     transition: 'background-color 0.3s',
//   };
  
//   const stopButtonStyle = {
//     padding: '10px 20px',
//     backgroundColor: '#a0aec0',
//     color: '#fff',
//     border: 'none',
//     borderRadius: '6px',
//     cursor: 'pointer',
//     transition: 'background-color 0.3s',
//   };

//   const tableWrapperStyle = {
//     overflowX: 'auto', // Ensures table is scrollable on small screens
//   };

//   const tableStyle = {
//     width: '100%',
//     borderCollapse: 'separate',
//     borderSpacing: '0 8px', // Adds vertical space between rows
//   };

//   const tableHeaderStyle = {
//     backgroundColor: '#edf2f7',
//   };

//   const tableRowStyle = {
//     backgroundColor: '#fff',
//     borderRadius: '8px',
//     boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)',
//   };

//   const cellStyle = {
//     padding: '16px 15px',
//     textAlign: 'left',
//   };

//   const inputStyle = {
//     width: '80px',
//     padding: '8px',
//     border: '1px solid #cbd5e0',
//     borderRadius: '4px',
//     textAlign: 'center',
//   };

//   const removeButtonStyle = {
//     padding: '8px 16px',
//     backgroundColor: '#e53e3e',
//     color: '#fff',
//     border: 'none',
//     borderRadius: '6px',
//     cursor: 'pointer',
//   };
  
//   const submitButtonStyle = {
//     padding: '12px 24px',
//     backgroundColor: '#38a169',
//     color: '#fff',
//     border: 'none',
//     borderRadius: '8px',
//     cursor: 'pointer',
//     marginTop: '20px',
//     fontWeight: 'bold',
//     transition: 'background-color 0.3s',
//   };

