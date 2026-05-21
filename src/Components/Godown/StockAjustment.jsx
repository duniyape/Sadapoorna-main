// import React, { useState, useEffect } from 'react';
// import { ref, get, push, set } from 'firebase/database';
// import { Package, Send, Loader2, Search, AlertCircle } from 'lucide-react';
// import { database } from '../../Database/firebase';

// const PostStockAdjustment = () => {
//   const [list, setList] = useState([]);
//   const [loading, setLoading] = useState(true);
  
//   // Form State
//   const [selectedId, setSelectedId] = useState('');
//   const [quantity, setQuantity] = useState(0);
//   const [reason, setReason] = useState('damage');

//   // 1. Fetch products on mount (Using your logic)
//   useEffect(() => {
//     const getData = async () => {
//       try {
//         const userRef = ref(database, 'products');
//         const snapshot = await get(userRef);
//         if (snapshot.exists()) {
//           const data = Object.values(snapshot.val()).filter(item => item.status);
//           setList(data);
//           if (data.length > 0) setSelectedId(data[0].product_id || data[0].id);
//         }
//       } catch (error) {
//         console.error("Fetch Error:", error);
//       } finally {
//         setLoading(false);
//       }
//     };
//     getData();
//   }, []);

//   const handlePost = async () => {
//     const product = list.find(item => (item.product_id || item.id) === selectedId);
//     if (!product || quantity <= 0) return alert("Please select a product and quantity");

//     const beforeStock = product.stock || 0; // Assuming your product object has 'stock'
//     const unitCost = product.unitCost || 0;

//     // 2. Prepare the JSON record as per your shared structure
//     const newMovement = {
//       InvoiceNo: null,
//       amount: quantity * unitCost,
//       before_stock: beforeStock,
//       invoice_id: null,
//       product_id: selectedId,
//       quantity: quantity,
//       timestamp: new Date().toISOString(),
//       type: "adjustment",
//       reason: reason,
//       unitCost: unitCost,
//       updated_stock: beforeStock - quantity,
//       variant: product.variant || 0
//     };

//     try {
//       // 3. Post to 'stock_movement' collection
//       const movementRef = ref(database, 'stock_movement');
//       const newRecordRef = push(movementRef);
//       await set(newRecordRef, newMovement);

//       alert("Adjustment Posted Successfully!");
//       setQuantity(0); // Reset form
//     } catch (error) {
//       console.error("Post Error:", error);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="h-screen flex items-center justify-center">
//         <Loader2 className="animate-spin text-blue-600" size={40} />
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gray-50 p-6">
//       <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        
//         <div className="bg-slate-900 p-6 text-white">
//           <h1 className="text-lg font-bold flex items-center gap-2">
//             <Package size={20} className="text-blue-400" /> Stock Adjustment
//           </h1>
//         </div>

//         <div className="p-6 space-y-5">
//           {/* Product Selector */}
//           <div>
//             <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Product List</label>
//             <div className="relative">
//               <select 
//                 className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
//                 value={selectedId}
//                 onChange={(e) => setSelectedId(e.target.value)}
//               >
//                 {list.map((item) => (
//                   <option key={item.id || item.product_id} value={item.id || item.product_id}>
//                     {item.name}
//                   </option>
//                 ))}
//               </select>
//               <Search className="absolute right-3 top-3.5 text-gray-400" size={16} />
//             </div>
//           </div>

//           <div className="grid grid-cols-2 gap-4">
//             {/* Quantity */}
//             <div>
//               <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Quantity</label>
//               <input 
//                 type="number"
//                 className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 font-mono"
//                 placeholder="0"
//                 value={quantity}
//                 onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
//               />
//             </div>

//             {/* Reason */}
//             <div>
//               <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Reason</label>
//               <select 
//                 className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none"
//                 value={reason}
//                 onChange={(e) => setReason(e.target.value)}
//               >
//                 <option value="damage">Damage</option>
//                 <option value="theft">Theft</option>
//                 <option value="audit">Audit</option>
//               </select>
//             </div>
//           </div>

//           <div className="bg-blue-50 p-4 rounded-lg flex gap-3">
//             <AlertCircle size={18} className="text-blue-600 shrink-0" />
//             <p className="text-[11px] text-blue-700 leading-relaxed">
//               Upon posting, the system will record the current stock level and calculate the financial impact based on the unit cost of the selected item.
//             </p>
//           </div>

//           <button 
//             onClick={handlePost}
//             className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
//           >
//             <Send size={18} /> Post Movement
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default PostStockAdjustment;

import React, { useState, useEffect } from 'react';
import { ref, get, push, set } from 'firebase/database';
import { Package, Send, Loader2, Search, AlertCircle, Weight } from 'lucide-react';
import { database } from '../../Database/firebase';

const PostStockAdjustment = () => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [selectedId, setSelectedId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('damage');
  const [selectedVariant, setSelectedVariant] = useState('');
  const [rate, setRate] = useState('');

  useEffect(() => {
    const getData = async () => {
      try {
        const userRef = ref(database, 'products');
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          const data = Object.values(snapshot.val());
          setList(data);
          console.log("Fetched Products:", data);
          if (data.length > 0) setSelectedId(data[0].product_id);
        }
      } catch (error) {
        console.error("Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, []);

  // Find current product and check its type
  const product = list.find(item => item.product_id === selectedId);
  const isLoose = product?.loose ?? true; // Assuming your DB has this boolean
  const variants = product?.variants || {};

  const handlePost = async () => {
    if (!product|| !quantity || quantity <= 0 || !rate) return alert("Please enter valid details");

    const newMovement = {
      InvoiceNo: reason,
      amount: quantity * rate,
    //   before_stock: beforeStock,
      invoice_id: null,
      product_id: selectedId,
      quantity: quantity,
      variant: isLoose ? 1 : Number(selectedVariant),
      timestamp: new Date().toISOString(),
      type: "adjustment",
      reason: reason,
      unitCost: rate || 0,
    //   updated_stock: updatedStock,
    };

    try {
      // 1. Log Movement
      const newpostkey = await push(ref(database, 'stock_movements')).key;
      await set(ref(database, `stock_movements/${newpostkey}`), {...newMovement, id: newpostkey});

      // 2. Update Product Stock
    //   await set(ref(database, `products/${product.id}/stock`), updatedStock);
      alert("Adjustment Posted!");
      setQuantity(0);
        setRate(0);
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        
        <div className="bg-slate-900 p-6 text-white">
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Package size={20} className="text-blue-400" /> Stock Adjustment
          </h1>
        </div>

        <div className="p-6 space-y-5">
          {/* Product Selector */}
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Product</label>
            <select 
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {list.map((item) =>{ 
                const isLoose = item?.loose ?? true; 
                return(
                <option key={item.product_id} value={item.product_id}>
                  {item.name} ({ isLoose ? 'Loose' : 'Packaged'})
                </option>
              )})}
            </select>
          </div>

          {/* Conditional Variant Selection */}
          {!isLoose && (
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Bag Size (Variant)</label>
              <select 
                className="w-full bg-blue-50 border border-blue-200 rounded-lg p-3 outline-none"
                value={selectedVariant}
                onChange={(e) => setSelectedVariant(e.target.value)}
              >
                <option value="">Select Size</option>
                {Object.values(variants).map((variant,index) => (
                  <option key={index} value={variant?.size}>
                    {variant?.size} kg Bag
                  </option>
                ))}
                {/* <option value="10">10 kg Bag</option>
                <option value="25">25 kg Bag</option> */}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase block mb-2">
                {isLoose ? 'Qty (kg)' : 'Number of Bags'}
              </label>
              <input 
                type="number"
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 font-mono"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Rate (KG)</label>
              <input 
                type="number"
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 font-mono"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
              />
            </div>

          </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase block mb-2">Reason</label>
              <textarea
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none resize-none h-20"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for adjustment (e.g., damage, theft, audit)"
              />
            </div>

          {/* Summary Box */}
          {/* <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
            <div className="flex justify-between mb-1">
              <span className="text-gray-500">Adjustment Type:</span>
              <span className="font-semibold text-slate-700">{isLoose ? 'Direct Weight' : 'Variant-Based'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total Deduction:</span>
              <span className="font-bold text-red-600">
                {isLoose ? quantity : (selectedVariant * quantity || 0)} kg
              </span>
            </div>
          </div> */}

          <button 
            onClick={handlePost}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <Send size={18} /> Post Adjustment
          </button>
        </div>
      </div>
    </div>
  );
};

export default PostStockAdjustment;