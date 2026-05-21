import React, { use } from 'react'
import { useEffect, useState } from 'react'
import { database } from '../../Database/firebase';
import { get, ref, set } from 'firebase/database';


const Inventory = () => {
    const [list, setlist] = useState({})
    const [transaction, settransactions] = useState(null)
    const [products, setproducts] = useState(null)
    const [filterdate, setfilterdate] = useState({from:'2025-04-01',to:'2026-03-31'});

    
 useEffect(() => {
  const fetchData = async () => {
    try {
      const transactionRef = ref(database, "stock_movements");
      const productRef = ref(database, "products");

      const [transactionSnap, productSnap] = await Promise.all([
        get(transactionRef),
        get(productRef),
      ]);

      if (transactionSnap.exists()) {
        const transactionsData = Object.values(transactionSnap.val()).filter(
          (item) => item.type !== "conversion"
        );

        console.log(transactionsData);
        settransactions(transactionsData);
      }

      if (productSnap.exists()) {
        setproducts(productSnap.val());
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  fetchData();
}, []);

  useEffect(() => {
    if (transaction) {
        const result = calculateOpeningAndClosingStock(transaction, filterdate.from, filterdate.to);
        console.log(result);
        setlist(result);
    }
  }, [transaction]);

  const hadlesearch = () => {
    if (transaction && filterdate.from && filterdate.to) {
        const result = calculateOpeningAndClosingStock(transaction, filterdate.from, filterdate.to);
        setlist(result);
    }
    }

  const tableData = Object.entries(list).map(([pid, stock]) => ({
    product_id: pid,
    product: products ? products[pid]?.name || pid : pid,
    ...stock,
  }));

  const ClosingStock = tableData.reduce((acc, item) => acc + item.closingQtyKg, 0);
  const ClosingValue = tableData.reduce((acc, item) => acc + item.closingValue, 0);

  return (
    <div className="min-h-screen bg-gray-50 p-4 font-sans text-slate-900">
      <div className="max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="flex justify-between items-end mb-4 border-b border-gray-300 pb-2">
          <div>
            <h1 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Stock Ledger Summary</h1>
            {/* <p className="text-xs text-slate-500">Period: {start} to {end}</p> */}
          </div>
          {/* <button className="px-3 py-1 bg-slate-800 text-white text-xs font-semibold rounded hover:bg-slate-700 transition">
            Export PDF
          </button> */}
        </div>
           {/* --- Filter Section --- */}
     <div className="flex flex-wrap items-end gap-4 mb-2 p-4 bg-white rounded-lg shadow-md text-sm">
  {[
    { label: 'From Date', name: 'from', type: 'date' },
    { label: 'To Date', name: 'to', type: 'date' }
  ].map((field, i) => (
    <div key={i} className="flex flex-col flex-1 min-w-[120px]">
      <label className="font-bold mb-1 text-sm text-gray-700">
        {field.label}
      </label>
      <input
        required
        type={field.type || 'text'}
        name={field.name}
        value={filterdate[field.name] || ''}
        onChange={(e) =>
          setfilterdate((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
          }))
        }
        className="p-2 border border-gray-300 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
      />
    </div>
  ))}

  {/* Search Button Added Here */}
  <div className="flex-none">
    <button
      onClick={hadlesearch} // Define this function in your component logic
      className="flex items-center justify-center gap-2 px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-md transition-colors duration-200 shadow-sm h-[38px]"
    >
      <svg 
        className="w-4 h-4" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      Search
    </button>
  </div>
</div>

        {/* Table Container */}
        <div className="bg-white shadow-sm border border-gray-200 rounded-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-gray-300">
                <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase">Product</th>
                <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase text-right">Opening Stock</th>
                <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase text-right">Closing Stock</th>
                <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase text-right">Opening Value</th>
                <th className="px-3 py-2 text-xs font-bold text-slate-600 uppercase text-right">Closing Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tableData.map((row) => (
                <tr key={row.product_id} className="hover:bg-blue-50/50 transition-colors">
                  <td className="px-3 py-1.5 text-sm font-medium text-slate-700">{row.product}</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono">{row.openingQtyKg.toLocaleString()} kg</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono font-semibold">{row.closingQtyKg.toLocaleString()} kg</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono">{row.openingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/-</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono font-semibold">{row.closingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/-</td>
                </tr>
              ))}
               <tr className="bg-slate-100 border-b border-gray-300">
                  <td className="px-3 py-1.5 text-sm font-medium text-slate-700">Total</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono"></td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono font-semibold">{ClosingStock.toLocaleString()} kg</td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono"></td>
                  <td className="px-3 py-1.5 text-sm text-right font-mono font-semibold">{ClosingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/-</td>
                </tr>
            </tbody>

          </table>
        </div>

        {/* Footer info for Auditors */}
        <div className="mt-4 text-[10px] text-gray-400 italic">
          * This report is generated based on transactional logs for the specified period. System-calculated balances should be reconciled with physical stock.
        </div>
      </div>
    </div>
  );
}

export default Inventory

 const calculateOpeningAndClosingStock = (transactions, startDateStr, endDateStr) => {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  let productStock = {}; // product_id => { openingQtyKg, closingQtyKg, openingValue, closingValue }

  for (let item of transactions) {
    const itemDate = new Date(item.timestamp);
    const pid = item.product_id;

    if (!productStock[pid]) {
      productStock[pid] = {
        openingQtyKg: 0,
        closingQtyKg: 0,
        openingValue: 0,
        closingValue: 0
      };
    }
 

    // Convert bags to KG
    let qtyKg = Number(item.quantity || 0) * Number(item.variant || 0);

    // Transfer already in KG
    if (item.type === "transfer") {
      qtyKg = Number(item.qtInKg || 0);
    }

    const unitCost = Number(item.unitCost || 0);
    const value = qtyKg * unitCost;

    // ---- OPENING STOCK (before start date) ----
    if (itemDate < startDate) {
      if (item.type === "purchase" || item.type === "return" || item.transfer === "to") {
        productStock[pid].openingQtyKg += qtyKg;
        productStock[pid].openingValue += value;
      }

      if (item.type === "sale" || item.transfer === "from"|| item.type === 'adjustment') {
        productStock[pid].openingQtyKg -= qtyKg;
        productStock[pid].openingValue -= value;
      }
    }

    // ---- CLOSING STOCK (till end date) ----
    if (itemDate <= endDate) {
      if (item.type === "purchase" || item.type === "return" || item.transfer === "to") {
        productStock[pid].closingQtyKg += qtyKg;
        productStock[pid].closingValue += value;
      }

      if (item.type === "sale" || item.transfer === "from"|| item.type === 'adjustment') {
        productStock[pid].closingQtyKg -= qtyKg;
        productStock[pid].closingValue -= value;
      }
    }
  }

  return productStock;
};
