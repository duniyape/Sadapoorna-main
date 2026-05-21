import React, { useState, useEffect } from 'react';
import { ref, get } from 'firebase/database';
import { Package, Scale, ClipboardList, Info } from 'lucide-react';
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

const InventoryTable = () => {
    const { showLoader, hideLoader } = useLoader();
    const [inventory, setInventory] = useState({});

    useEffect(() => {
        const fetchInventory = async () => {
            try {
                showLoader();
                const userRef = ref(database, 'fleet_management/Inventory/-Ofe0CF76oT3Uu6IDxyn');
                const snapshot = await get(userRef);
                if (snapshot.exists()) {
                    setInventory(snapshot.val());
                    console.log("Fetched Inventory:", snapshot.val());
                }
            } catch (error) {
                console.error("Fetch error:", error);
            } finally {
                hideLoader();
            }
        };
        fetchInventory();
    }, []);

    return (
        <div className="w-full max-w-4xl mx-auto p-4 bg-white rounded-lg shadow-sm border border-slate-200">
            {/* Header Section */}
            <div className="flex justify-between items-end mb-4 px-1">
                <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                        <ClipboardList size={20} className="text-blue-600" />
                        Vehicle Inventory
                    </h2>
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Ref: TATA ACE GOLD</p>
                </div>
                <div className="text-xs font-mono text-slate-400">
                    Last Updated: {new Date().toLocaleTimeString()}
                </div>
            </div>

            {/* Compact Table */}
            <div className="overflow-auto border border-slate-200 rounded-md">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase w-16 text-center">S</th>
                            <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase">Product Name</th>
                            <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase w-24 text-center">Quantity</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {Object.values(inventory).flatMap((items,index) => 
                            Object.entries(items).map(([variant, data],itemIndex) =>{
                              if (data.quantity === 0) return null;
                              return (
                                <tr key={index-itemIndex} className="hover:bg-blue-50/30 transition-colors group">
                                    <td className="px-3 py-2 text-center">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                            {index+1}.{itemIndex + 1}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2 text-sm font-semibold text-slate-700">
                                        {data.name} <strong>- ({variant})</strong>
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                        <span className="text-sm font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-md border border-blue-100">
                                            {data.quantity}
                                        </span>
                                    </td>
                                </tr>
                            )})
                        )}
                        {Object.keys(inventory).length === 0 && (
                            <tr>
                                <td colSpan="4" className="py-10 text-center text-slate-400 italic text-sm">
                                    No items found in vehicle inventory.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer Summary */}
            <div className="mt-4 flex justify-end gap-6 px-2 text-[11px] font-bold text-slate-500 uppercase tracking-tight">
                <div className="flex items-center gap-1">
                    <Package size={14} /> Total Bags:<span className="text-sm font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-md border border-blue-100">
                                            {Object.values(inventory).reduce((acc, curr) => acc + Object.values(curr).reduce((acc1, curr1)=> acc1 + curr1.quantity,0), 0)}
                                        </span> 
                </div>
            </div>
        </div>
    );
};

export default InventoryTable;

// import React, { useState, useEffect } from 'react';
// import { 
//   getDatabase,
//   ref, 
//   get, 
//   push, 
//   set,
//   serverTimestamp, 
//   query
// } from 'firebase/database';
// import { 
//   Package, 
//   Plus, 
//   Trash2, 
//   CheckCircle2, 
//   Truck, 
//   AlertCircle,
//   Clock,
//   ChevronRight,
//   Send,
//   Search,
//   Gauge,
//   ClipboardList,
//   LayoutDashboard,
//   Calendar,
//   X,
//   Info
// } from 'lucide-react';
// import { database } from '../../Database/firebase';



// // --- Sub-Component: Driver View (Original Inventory Manager) ---
// function DriverView({user,username, products, onSubmitSuccess }) {
//   const [items, setItems] = useState([]);
//   const [selectedProductId, setSelectedProductId] = useState('');
//   const [newItem, setNewItem] = useState({ variant: '', quantity: 1 });
//   const [odometer, setOdometer] = useState('');
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [error, setError] = useState('');

//   const selectedProduct = products.find(p => p.id === selectedProductId);

//   const handleAddItem = (e) => {
//     e.preventDefault();
//     if (!selectedProductId || !newItem.variant) {
//       setError('Select product and variant');
//       return;
//     }
    
//     setItems([...items, { 
//       ...newItem, 
//       id: Date.now(), 
//       name: selectedProduct.name,
//       productId: selectedProductId
//     }]);

//     setSelectedProductId('');
//     setNewItem({ variant: '', quantity: 1 });
//   };

//   const removeItem = (id) => {
//     setItems(items.filter(item => item.id !== id));
//   };

//   const handleSubmit = async () => {
//     if (items.length === 0) {
//       setError('Manifest is empty.');
//       return;
//     }
//     if (!odometer || parseInt(odometer) <= 0) {
//       setError('Please enter a valid odometer reading.');
//       return;
//     }
    
//     setIsSubmitting(true);
//     try {
//       const manifestsRef = ref(database, 'fleet_management/manifest/-Ofe0CF76oT3Uu6IDxyn');
//       const newManifestRef = push(manifestsRef);
      
//       await set(newManifestRef, {
//         items: items,
//         odometer: parseInt(odometer),
//         timestamp: serverTimestamp(),
//         submittedAt: new Date().toISOString(),
//         createdby:user,
//         username
//       });

//       setIsSubmitting(false);
//       setItems([]);
//       setOdometer('');
//       onSubmitSuccess();
//     } catch (err) {
//       console.error("Submission error:", err);
//       setIsSubmitting(false);
//       setError("Failed to save manifest.");
//     }
//   };

//   return (
//     <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
//       <section className="lg:col-span-1">
//         <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sticky top-4">
//           <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
//             <Search size={16} className="text-indigo-600" />
//             Select Product
//           </h2>
          
//           <form onSubmit={handleAddItem} className="space-y-3">
//             <div>
//               <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Product</label>
//               <select 
//                 className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
//                 value={selectedProductId}
//                 onChange={(e) => {
//                   setSelectedProductId(e.target.value);
//                   setNewItem(prev => ({ ...prev, variant: '' }));
//                 }}
//               >
//                 <option value="">{products.length ? 'Choose item...' : 'Checking Inventory...'}</option>
//                 {products.map(p => (
//                   <option key={p.id} value={p.id}>{p.name}</option>
//                 ))}
//               </select>
//             </div>

//             <div>
//               <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Variant / Size</label>
//               <select 
//                 disabled={!selectedProductId}
//                 className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400"
//                 value={newItem.variant}
//                 onChange={(e) => setNewItem({ ...newItem, variant: e.target.value })}
//               >
//                 <option value="">Select Size...</option>
//                 {selectedProduct && selectedProduct.variants && (
//                   Array.isArray(selectedProduct.variants) 
//                     ? selectedProduct.variants.map(v => <option key={v} value={v}>{v}</option>)
//                     : Object.keys(selectedProduct.variants).map(v => <option key={v} value={v}>{v}</option>)
//                 )}
//               </select>
//             </div>

//             <div>
//               <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Quantity</label>
//               <input 
//                 type="number"
//                 min="1"
//                 className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
//                 value={newItem.quantity}
//                 onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value === '' ? '' : parseInt(e.target.value) })}
//               />
//             </div>

//             <button 
//               type="submit"
//               className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-2 mt-1 transition-transform active:scale-95"
//             >
//               <Plus size={16} />
//               Add to Manifest
//             </button>
//           </form>
//         </div>
//       </section>

//       <section className="lg:col-span-2">
//         <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
//           <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
//             <div className="flex items-center gap-2">
//               <Package className="text-indigo-600" size={16} />
//               <h2 className="text-sm font-bold text-slate-800">Current Manifest</h2>
//             </div>
//             <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] font-bold">
//               {items.length} Items
//             </span>
//           </div>

//           <div className="divide-y divide-slate-100 grow min-h-[200px]">
//             {items.length === 0 ? (
//               <div className="py-12 text-center">
//                 <Package className="text-slate-200 mx-auto mb-2" size={32} />
//                 <p className="text-slate-400 text-xs">Manifest is empty.</p>
//               </div>
//             ) : (
//               items.map((item) => (
//                 <div key={item.id} className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 group">
//                   <div className="flex items-center gap-3 overflow-hidden">
//                     <div className="shrink-0 h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-indigo-500 transition-colors">
//                       <Package size={16} />
//                     </div>
//                     <div className="truncate">
//                       <div className="flex items-center gap-2">
//                         <span className="font-bold text-slate-800 truncate">{item.name} ({item.variant})</span>
//                         <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-1 rounded">x{item.quantity}</span>
//                       </div>
//                     </div>
//                   </div>
//                   <button 
//                     onClick={() => removeItem(item.id)}
//                     className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md"
//                   >
//                     <Trash2 size={16} />
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
          
//           {items.length > 0 && (
//             <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-4">
//               <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
//                 <div className="flex items-center gap-2 mb-2 text-indigo-600 font-bold text-[10px] uppercase tracking-wider">
//                   <Gauge size={14} />
//                   <span>Vehicle Handover</span>
//                 </div>
//                 <div>
//                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Final Odometer Reading</label>
//                   <input 
//                     type="number"
//                     placeholder="Current reading..."
//                     className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono"
//                     value={odometer}
//                     onChange={(e) => setOdometer(e.target.value)}
//                   />
//                 </div>
//               </div>

//               {error && (
//                 <div className="flex items-center gap-1.5 text-red-600 bg-red-50 p-2 rounded text-[11px]">
//                   <AlertCircle size={12} />
//                   <span>{error}</span>
//                 </div>
//               )}

//               <button 
//                 onClick={handleSubmit}
//                 disabled={isSubmitting}
//                 className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold py-2.5 px-6 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 text-xs"
//               >
//                 {isSubmitting ? (
//                   <div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
//                 ) : (
//                   <Send size={14} />
//                 )}
//                 Finalize & Sync
//               </button>
//             </div>
//           )}
//         </div>
//       </section>
//     </div>
//   );
// }

// // --- Sub-Component: Item Detail Modal ---
// function ManifestModal({ manifest, onClose }) {
//   if (!manifest) return null;

//   return (
//     <div className="fixed inset-0 mt-15 z-50 flex items-center justify-center p-3 bg-slate-900/40 backdrop-blur-sm">
//       <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
//         <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
//           <div>
//             <h3 className="text-lg font-black text-slate-900 my-0.5">Manifest Details</h3>
//             <p className="text-[12px] text-slate-800 font-bold uppercase">
//              <strong>{manifest.username}</strong>
//             </p>
//             <p className="text-[11px] text-slate-400 font-bold uppercase">
//             {new Date(manifest.submittedAt).toLocaleString('en-GB')}
//             </p>
//           </div>
//           <button 
//             onClick={onClose}
//             className="p-2 hover:bg-slate-100 rounded-full text-slate-400"
//           >
//             <X size={20} />
//           </button>
//         </div>
        
//         <div className="p-4 max-h-[60vh] overflow-y-auto">
//           <div className="space-y-4">
//             <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
//               <span className="text-xs font-bold text-slate-500 uppercase">Odometer</span>
//               <span className="text-lg font-black text-indigo-600 font-mono">{manifest.odometer} km</span>
//             </div>

//             <div className="space-y-2">
//               <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Items List</h4>
//               <div className="divide-y divide-slate-50 border border-slate-100 rounded-xl">
//                 {manifest.items?.map((item, idx) => (
//                   <div key={idx} className="flex items-center justify-between px-4 py-3 bg-white">
//                     <div>
//                       <p className="font-bold text-slate-800 text-sm">{item.name}</p>
//                       <p className="text-[10px] text-slate-400 uppercase">{item.variant}</p>
//                     </div>
//                     <div className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-xs font-black">
//                       x{item.quantity}
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>
//         </div>

//         <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
//           <button 
//             onClick={onClose}
//             className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-sm"
//           >
//             Close
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// // --- Sub-Component: Admin View ---
// function AdminView() {
//   const [manifests, setManifests] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [selectedManifest, setSelectedManifest] = useState(null);

//   useEffect(() => {
//     const fetchManifests = async () => {
//       let manifestsRef = ref(database, 'fleet_management/manifest/-Ofe0CF76oT3Uu6IDxyn');
//       try {
//         const snapshot = await get(manifestsRef);
//         if (snapshot.exists()) {
//           const data = snapshot.val();
//           const list = Object.keys(data).map(key => ({
//             id: key,
//             ...data[key]
//           })).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
//           setManifests(list);
//           console.log(list)
//         }
//       } catch (err) {
//         console.error("Error fetching manifests:", err);
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchManifests();
//   }, []);

//   if (loading) return <div className="text-center py-20 text-slate-400 animate-pulse">Loading fleet records...</div>;

//   return (
//     <div className="space-y-6">
//       <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
//         <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50/30">
//           <ClipboardList size={16} className="text-indigo-600" />
//           <h3 className="text-sm font-bold text-slate-800">Submission History</h3>
//         </div>
//         <div className="overflow-x-auto">
//           <table className="w-full text-left border-collapse">
//             <thead>
//               <tr className="bg-slate-50/50 border-b border-slate-100">
//                 <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Date & Time</th>
//                 <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Odometer</th>
//                 <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Item Count</th>
//                 <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Action</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-slate-100">
//               {manifests.map(m => (
//                 <tr 
//                   key={m.id} 
//                   className="hover:bg-indigo-50/30 transition-colors cursor-pointer group"
//                   onClick={() => setSelectedManifest(m)}
//                 >
//                   <td className="px-4 py-4">
//                     <div className="flex items-center gap-2">
//                       <Calendar size={14} className="text-slate-300" />
//                       <div>
//                         <span className="text-slate-700 font-bold block leading-none">
//                           {new Date(m.submittedAt).toLocaleDateString('en-GB')}
//                         </span>
//                         <span className="text-[10px] text-slate-400">
//                           {new Date(m.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
//                         </span> 
//                       </div>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4 font-mono text-indigo-600 font-black">{m.odometer} km</td>
//                   <td className="px-4 py-4">
//                     <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-black group-hover:bg-indigo-100 group-hover:text-indigo-700 transition-colors">
//                       {m.items?.length || 0} ITEMS
//                     </span>
//                   </td>
//                   <td className="px-4 py-4 text-right pr-6">
//                     <button className="text-indigo-600 font-bold text-[11px] flex items-center gap-1 ml-auto">
//                       <Info size={12} />
//                       View
//                     </button>
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {selectedManifest && (
//         <ManifestModal 
//           manifest={selectedManifest} 
//           onClose={() => setSelectedManifest(null)} 
//         />
//       )}
//     </div>
//   );
// }

// // --- Main App Entry ---
// export default function App({user,name}) {
//   const [products, setProducts] = useState([]);
//   const [view, setView] = useState('driver'); // 'driver' or 'admin'
//   const [submitted, setSubmitted] = useState(false);

//   // Fetch Products using 'get' (One-time fetch)
//   useEffect(() => {
//     const fetchProducts = async () => {
//       const productsRef = ref(database, 'products');
//       try {
//         const snapshot = await get(productsRef);
//         if (snapshot.exists()) {
//           const data = snapshot.val();
//           const productList = Object.keys(data).map(key => ({
//             id: key,
//             ...data[key]
//           }));
//           setProducts(productList);
//         }
//       } catch (err) {
//         console.error("RTDB Fetch error:", err);
//       }
//     };
//     fetchProducts();
//   }, []);

//   if (submitted) {
//     return (
//       <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-sm">
//         <div className="max-w-sm w-full bg-white rounded-xl shadow-lg p-6 text-center">
//           <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <CheckCircle2 className="w-8 h-8 text-green-600" />
//           </div>
//           <h2 className="text-xl font-bold text-slate-900 mb-1">Success</h2>
//           <p className="text-slate-600 mb-6">Manifest and odometer reading synced successfully.</p>
//           <button onClick={() => setSubmitted(false)} className="w-full bg-indigo-600 text-white font-semibold py-2 rounded-lg transition-colors">
//             Start New Log
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-[90vh] bg-slate-50 p-3 md:p-6 text-sm font-sans">
//       <div className="max-w-4xl mx-auto">
//         <header className="mb-2 md:mb-6 flex flex-wrap items-center justify-between gap-4">
//           <div>
//             <div className="flex items-center gap-1.5 text-indigo-600 font-bold text-[10px] uppercase tracking-wider">
//               <Truck size={14} />
//               <span>Fleet Logistics</span>
//             </div>
//             <h1 className="text-2xl font-black text-slate-900 my-0">
//               {view === 'driver' ? 'Vehicle Inventory' : 'Manifest History'}
//             </h1>
//           </div>
          
//          <nav className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
//             <button 
//               onClick={() => setView('driver')}
//               className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
//                 view === 'driver' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'
//               }`}
//             >
//               <LayoutDashboard size={14} />
//               Vehicle Log
//             </button>
//             <button 
//               onClick={() => setView('admin')}
//               className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
//                 view === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'
//               }`}
//             >
//               <ClipboardList size={14} />
//               History
//             </button>
//           </nav>
//         </header>

//         {view === 'driver' ? (
//           <DriverView user={user} username={name} products={products} onSubmitSuccess={() => setSubmitted(true)} />
//         ) : (
//           <AdminView />
//         )}
//       </div>
//     </div>
//   );
// }