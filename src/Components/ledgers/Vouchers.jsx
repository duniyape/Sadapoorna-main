import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  FileText, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Printer, 
  Download, 
  Calendar,
  User,
  X,
  Filter,
  CheckCircle2,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import { endAt, equalTo, get, limitToLast, orderByChild, query, ref, set, startAt,remove } from 'firebase/database';
import { database } from '../../Database/firebase';

const App = () => {
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [typeFilter, setTypeFilter] = useState("All");
  const [modeFilter, setModeFilter] = useState("All");
    const [ledger, setledger] = useState({});
    const [staff, setstaff] = useState({});
    const [vouchers, setVouchers] = useState([]);


const FetchVoucher = async () => {
  if (!startDate || !endDate) {
    console.error("Start date and End date required");
    return;
  }

  // Convert to ISO with full-day range
  const from = new Date(startDate);
  from.setHours(0, 0, 0, 0);

  const to = new Date(endDate);
  to.setHours(23, 59, 59, 999);

  const ledgerRef = query(
    ref(database, "ledgers"),
    orderByChild("date"),
    startAt(from.toISOString()),
    endAt(to.toISOString())
  );

  const snapshot = await get(ledgerRef);

  if (!snapshot.exists()) {
    console.error("No vouchers found!");
    setVouchers([]);
    return;
  }

  const entries = Object.entries(snapshot.val()).map(([id, data]) => ({
    id,
    ...data
  }));

  setVouchers(entries);
};

useEffect(() => {
  if (startDate && endDate) {
    FetchVoucher();
  }
}, [startDate, endDate]);


  useEffect(() => {
        (async()=>{
          const ledgerRef = ref(database, "accounting/ledgers");
          const usersref = ref(database,'users')
          const snapshot2=await get(ledgerRef)
          const snapshot3=await get(usersref)
          if (snapshot2.exists()) {
            console.log(snapshot2.val())
            setledger(snapshot2.val());
          }
          if (snapshot3.exists()) {
            console.log(snapshot3.val())
            setstaff(snapshot3.val());
          }
          await FetchVoucher();
        }
        )()
      }, [])

 

  const formatDate = (dateString, includeTime = false) => {
    const options = { day: '2-digit', month: 'short', year: 'numeric' };
    if (includeTime) {
      options.hour = '2-digit';
      options.minute = '2-digit';
    }
    return new Date(dateString).toLocaleDateString('en-GB', options);
  };

  const calculateTotal = (entries) => {
    return entries.reduce((sum, item) => sum + (parseFloat(item.amt) || 0), 0);
  };

  const handleTypeChange = (e) => {
    const val = e.target.value;
    setTypeFilter(val);
    // Auto-set mode based on type selection logic
    if (val === "Journal") {
      setModeFilter("Journal");
    } else {
      setModeFilter("All");
    }
  };

  const filteredVouchers = useMemo(() => {
    return vouchers.filter(v => {
      const matchesSearch = v.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           v.customer_id.toLowerCase().includes(searchTerm.toLowerCase());
      
      const vDate = new Date(v.date);
      const matchesStart = startDate ? vDate >= new Date(startDate) : true;
      const matchesEnd = endDate ? vDate <= new Date(endDate) : true;
      
      const matchesType = typeFilter === "All" || v.type === typeFilter;
      const matchesMode = modeFilter === "All" || v.mode === modeFilter;

      return matchesSearch && matchesStart && matchesEnd && matchesType && matchesMode;
    });
  }, [searchTerm, startDate, endDate, typeFilter, modeFilter,vouchers]);

    const handledelete=async(item)=>{
        try {
          const transRef = ref(database, 'ledgers/' + item.id);
          await remove(transRef)
          setVouchers(prev=>prev.filter(e => e.id !== item.id))
          console.log("Deleted transaction with ID:", item.id);
          setSelectedVoucher(null);
        } catch (error) {
          console.log(error)
        }   
    }

  return (
    <div className="h-full p-6 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Area */}
        <div className="flex flex-col mb-6 gap-4">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Accounting & Vouchers Records</p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded border border-slate-200 shadow-sm justify-between">
            {/* Date Filters */}
            <div className="flex items-center gap-2 border-r border-slate-200 pr-3 mr-1">
              <Calendar size={14} className="text-slate-400" />
              <input 
                type="date" 
                className="text-xs bg-transparent border-none focus:ring-0 outline-none p-0.5"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <ArrowRight size={12} className="text-slate-300" />
              <input 
                type="date" 
                className="text-xs bg-transparent border-none focus:ring-0 outline-none p-0.5"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* Voucher Type Filter */}
            <div className="flex items-center gap-2 border-r border-slate-200 pr-3 mr-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Type:</span>
              <select 
                className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                value={typeFilter}
                onChange={handleTypeChange}
              >
                <option value="All">All Types</option>
                <option value="Payment">Payment</option>
                <option value="Receipt">Receipt</option>
                <option value="Journal">Journal</option>
              </select>
            </div>

            {/* Mode Filter */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Mode:</span>
              <select 
                className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                value={modeFilter}
                disabled={typeFilter === "Journal"}
                onChange={(e) => setModeFilter(e.target.value)}
              >
                {typeFilter === "Journal" ? (
                  <option value="Journal">Journal Only</option>
                ) : (
                  <>
                    <option value="All">All Modes</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                  </>
                )}
              </select>
            </div>

            {(startDate || endDate || typeFilter !== "All" || modeFilter !== "All") && (
              <button 
                onClick={() => {
                  setStartDate(""); 
                  setEndDate(""); 
                  setTypeFilter("All"); 
                  setModeFilter("All");
                }} 
                className="text-[10px] font-bold text-red-500 hover:bg-red-50 px-2 py-1 rounded ml-auto flex items-center gap-1"
              >
                <X size={12} /> Reset
              </button>
            )} 

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input 
                type="text" 
                placeholder="Voucher ID or Customer..."
                className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 w-64 transition-all shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
          </div>
          
        </div>

        {/* Master Table */}
        <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Date</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Voucher ID</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Type</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Mode</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Party Name</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">Debit (₹)</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">Credit (₹)</th>
                <th className="px-4 py-3 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVouchers.map((v) => (
                <tr 
                  key={v.id} 
                  onClick={() => setSelectedVoucher(v)}
                  className="hover:bg-indigo-50/50 cursor-pointer transition-colors group"
                >
                  <td className="px-4 py-3 text-sm text-slate-600 font-medium">{formatDate(v.date)}</td>
                  <td className="px-4 py-3 text-sm font-mono text-indigo-600 font-bold">{v.id}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                      v.type === 'Payment' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                      v.type === 'Receipt' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                      'bg-blue-50 text-blue-600 border-blue-100'
                    }`}>
                      {v.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 font-semibold">{v.mode}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{v.customer_id}</td>
                  <td className="px-4 py-3 text-sm text-right font-semibold text-slate-800">
                    {calculateTotal(v.dr).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-semibold text-slate-800">
                    {calculateTotal(v.cr).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-indigo-500 transition-colors inline" />
                  </td>
                </tr>
              ))}
              {filteredVouchers.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-slate-400 text-sm">
                    No vouchers match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Voucher Detail Modal */}
        {selectedVoucher && (
          <div className="fixed top-15 left-0 inset-0 flex flex-1 justify-center p-6 bg-white-900/40 backdrop-blur-[1px]">
            <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
              
              {/* Modal Header */}
              <div className="bg-slate-800 text-white px-6 py-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText size={18} className="text-indigo-400" />
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-tight">Voucher Details</h2>
                  </div>
                </div>
                <button onClick={() => setSelectedVoucher(null)} className="p-1 hover:bg-slate-700 rounded transition-colors">
                  <X size={18} />
                </button>
              </div>

              {/* Action Toolbar */}
              {/* <div className="bg-slate-50 border-b border-slate-200 px-6 py-2 flex items-center gap-4">
                <button className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 hover:text-indigo-600 uppercase tracking-wide">
                  <Printer size={14} /> Print
                </button>
                <button className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 hover:text-indigo-600 uppercase tracking-wide">
                  <Download size={14} /> PDF Export
                </button>
              </div> */}

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-3">
                {/* Meta Information */}
                <div className="grid grid-cols-4 gap-4 bg-slate-50 border border-slate-200 p-4 rounded">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Posting Date</span>
                    <p className="text-sm font-semibold">{formatDate(selectedVoucher.date, true)}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Entity</span>
                    <p className="text-sm font-semibold">{selectedVoucher.id}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Voucher Category</span>
                    <p className="text-sm font-semibold">{selectedVoucher.type} ({selectedVoucher.mode})</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Status</span>
                    <div className="flex items-center justify-end gap-1 text-emerald-600 font-bold text-xs">
                      <CheckCircle2 size={12} /> Balanced
                    </div>
                  </div>
                </div>

                {/* Ledger Breakdown */}
                <div className="border border-slate-200 rounded overflow-hidden">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-[10px] font-bold text-slate-600 uppercase border-b border-slate-200">
                        <th className="px-4 py-2 w-12 text-center">#</th>
                        <th className="px-4 py-2 w-20 text-center">Side</th>
                        <th className="px-4 py-2 w-28">Ledger</th>
                        <th className="px-4 py-2">Narrative / Particulars</th>
                        <th className="px-4 py-2 text-right w-36 font-bold">Debit (₹)</th>
                        <th className="px-4 py-2 text-right w-36 font-bold">Credit (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {/* Debit Rows */}
                      {selectedVoucher.dr.map((item, idx) =>{
                        if(item.amt===''||item.amt=== '0'||item.amt=== 0 ) return null
                        return (
                        <tr key={`dr-${idx}`}>
                          <td className="px-4 py-2.5 text-center text-xs text-slate-400">{idx + 1}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-200 px-1.5 py-0.5 rounded">DR</span>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-slate-700">{ledger[item.ledger]?.LedgerName||''}</td>
                          <td className="px-4 py-2.5 text-slate-600 text-xs">{item.particular}</td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {(parseFloat(item.amt) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-2.5 text-right text-slate-300 italic text-[10px]"> — </td>
                        </tr>
                      )})}
                      {/* Credit Rows */}
                      {selectedVoucher.cr.map((item, idx) => {
                        if(item.amt===''||item.amt=== '0'||item.amt=== 0 ) return null
                        return (
                        <tr key={`cr-${idx}`}>
                          <td className="px-4 py-2.5 text-center text-xs text-slate-400">{selectedVoucher.dr.length + idx + 1}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 px-1.5 py-0.5 rounded">CR</span>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-slate-700">{ledger[item.ledger]?.LedgerName||''}</td>
                          <td className="px-4 py-2.5 text-slate-600 text-xs">{item.particular}</td>
                          <td className="px-4 py-2.5 text-right text-slate-300 italic text-[10px]"> — </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {(parseFloat(item.amt) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      )})}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-black">
                      <tr>
                        <td colSpan="4" className="px-4 py-3 text-right text-[10px] uppercase text-slate-500 tracking-wider">Net Amount</td>
                        <td className="px-4 py-3 text-right text-indigo-700">₹{calculateTotal(selectedVoucher.dr).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right text-emerald-700">₹{calculateTotal(selectedVoucher.cr).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
                {/* <button 
                  onClick={() => handledelete(selectedVoucher)} 
                  className="px-4 py-1.5 bg-red-800 text-white rounded text-xs font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors"
                >
                  Delete
                </button> */}
                <button 
                  onClick={() => setSelectedVoucher(null)} 
                  className="px-4 py-1.5 bg-slate-800 text-white rounded text-xs font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors"
                >
                  Close Record
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;