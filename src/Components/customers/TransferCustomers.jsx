import React, { useEffect, useState, useMemo, useCallback } from "react";
import Swal from "sweetalert2";
import { getDatabase, ref, get, update, query, orderByChild, equalTo, set } from "firebase/database";
import { useLoader } from "../../loader/LoaderContext";
import { 
  Replace, Search, Filter, Users, MapPin, 
  ChevronRight, CheckCircle2, AlertCircle, 
  LayoutDashboard, UserCircle2, ArrowRightLeft,
  Settings, LogOut, MoreVertical
} from "lucide-react";
import { database as db } from "../../Database/firebase";



export default function TransferCustomers() {

  const { showLoader, hideLoader } = useLoader();

  // State
  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [oldAssociate, setOldAssociate] = useState("");
  const [newAssociate, setNewAssociate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [beatFilter, setBeatFilter] = useState("all");
  const [uniqueBeats, setBeats] = useState([]);

  useEffect(() => {
    const fetchUsers = async () => {
      showLoader();
      try {
        const snap = await get(ref(db, "users"));
        if (snap.exists()) {
          const list = Object.values(snap.val()).filter(u => u.approved)
            .map(u => ({ uid: u.uid, name: u.name || u.email }));
          setUsers(list);
        }
      } finally { hideLoader(); }
    };
    fetchUsers();
  }, [db]);

    useEffect(() => {
    const fetchBeats = async () => {
      try {
        const snapshot = await get(ref(db, "beats"));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const beatsArray = Object.values(data);
          console.log("Fetched beats:", beatsArray);
          setBeats(beatsArray);
        } else {
          setBeats([]);
        }
      } catch (error) {
        console.error("Error fetching beats:", error);
      }
    };
    fetchBeats();
  }, []);

  const loadCustomers = useCallback(async (associateId) => {
    if (!associateId) { setCustomers([]); return; }
    setStatusFilter("all");
    setBeatFilter("all");
    setSearchTerm("");

    // showLoader();
    try {
      const q = query(ref(db, "customers"), orderByChild("createdBy"), equalTo(associateId));
      const snap = await get(q);
      const list = snap.exists() ? Object.values(snap.val()) : [];
      console.log("Loaded customers for", associateId, list);
      setCustomers(list);
    } finally { setSelectedCustomers([]);  }
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch = [c.shop, c.owner].some(f => f?.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? c.isActive : !c.isActive);
      const matchesBeat = beatFilter === "all" || c.beat === beatFilter;
      return matchesSearch && matchesStatus && matchesBeat;
    });
  }, [customers, searchTerm, statusFilter, beatFilter]);

  

  const handleTransfer = async () => {
    const newName = users.find(u => u.uid === newAssociate)?.name;
    const confirm = await Swal.fire({
      title: "Authorize Transfer",
      text: `Remap ${selectedCustomers.length} assets to ${newName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#1e293b",
    });

    if (!confirm.isConfirmed) return;
    showLoader();
    const updates = {};
    selectedCustomers.forEach(id => { updates[`customers/${id}/createdBy`] = newAssociate; });

    try {
      await update(ref(db), updates);
      Swal.fire({ title: "Updated", text: "Portfolio rebalanced.", icon: "success", timer: 1000, showConfirmButton: false });
      loadCustomers(oldAssociate);
    } catch (e) { Swal.fire("Error", "Update failed", "error"); }
    finally { hideLoader(); }
  };

  return (
    <div className="flex min-h-screen bg-[#f1f5f9] font-sans text-slate-700">
      
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top Header Row */}
        <header className="bg-white h-14 border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Administration</span> <ChevronRight size={12} /> <span className="text-slate-900 font-medium">Asset Reassignment</span>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 leading-none">SYSTEM TIME</p>
                <p className="text-xs font-medium">Feb 28, 2026</p>
             </div>
             <button className="bg-slate-100 p-2 rounded-full hover:bg-slate-200"><MoreVertical size={16} /></button>
          </div>
        </header>

        {/* Dynamic Workspace */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* Summary Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded border border-slate-200 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded"><UserCircle2 size={24} /></div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Associates</p>
                <p className="text-xl font-bold text-slate-900">{users.length}</p>
              </div>
            </div>
            <div className="bg-white p-4 rounded border border-slate-200 flex items-center gap-4">
              <div className="p-3 bg-slate-50 text-slate-600 rounded"><Replace size={24} /></div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Current Inventory</p>
                <p className="text-xl font-bold text-slate-900">{customers.length}</p>
              </div>
            </div>
            <div className="bg-white p-4 rounded border border-slate-200 flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded"><CheckCircle2 size={24} /></div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Selection Queue</p>
                <p className="text-xl font-bold text-slate-900">{selectedCustomers.length}</p>
              </div>
            </div>
          </div>

          {/* Transfer Controls */}
          <section className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
             <div className="bg-slate-50 px-4 py-2 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200">
                Remapping Engine
             </div>
             <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                   <label className="text-[10px] font-bold text-slate-500 uppercase">Source Associate (From)</label>
                   <select 
                    className="w-full bg-white border border-slate-300 p-2 rounded text-sm outline-none focus:ring-1 focus:ring-blue-500"
                    value={oldAssociate}
                    onChange={(e) => { setOldAssociate(e.target.value); loadCustomers(e.target.value); }}
                   >
                     <option value="">Select account source...</option>
                     {users.map(u => <option key={u.uid} value={u.uid}>{u.name}</option>)}
                   </select>
                </div>
                <div className="space-y-1">
                   <label className="text-[10px] font-bold text-slate-500 uppercase">Target Associate (To)</label>
                   <select 
                    className="w-full bg-white border border-slate-300 p-2 rounded text-sm outline-none focus:ring-1 focus:ring-blue-500"
                    value={newAssociate}
                    disabled={!oldAssociate}
                    onChange={(e) => setNewAssociate(e.target.value)}
                   >
                     <option value="">Select account recipient...</option>
                     {users.filter(u => u.uid !== oldAssociate).map(u => <option key={u.uid} value={u.uid}>{u.name}</option>)}
                   </select>
                </div>
             </div>
          </section>

          {/* Data Grid Section */}
          {customers.length > 0 && (
            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden mb-20">
              <div className="p-3 border-b border-slate-200 flex flex-wrap gap-2 items-center bg-white">
                <div className="relative flex-1 max-w-sm">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                   <input 
                    className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded text-xs outline-none focus:border-blue-500" 
                    placeholder="Search accounts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                   />
                </div>
                <div className="flex gap-2">
                   <select className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white outline-none" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                      <option value="all">Status: All</option>
                      <option value="active">Status: Active</option>
                      <option value="inactive">Status: Inactive</option>
                   </select>
                   <select className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white outline-none" value={beatFilter} onChange={e => setBeatFilter(e.target.value)}>
                      <option value="all">Beat: All</option>
                      {uniqueBeats.map((b, i) => <option key={i} value={b.beatDay}>{b.beatName}</option>)}
                   </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <th className="px-4 py-3 w-10">
                        <input 
                          type="checkbox" 
                          className="rounded text-blue-600"
                          checked={filteredCustomers.length > 0 && filteredCustomers.every(c => selectedCustomers.includes(c.id))}
                          onChange={() => {
                            const ids = filteredCustomers.map(c => c.id);
                            setSelectedCustomers(ids.every(id => selectedCustomers.includes(id)) ? [] : ids);
                          }}
                        />
                      </th>
                      <th className="px-4 py-3">Legal Business Name</th>
                      <th className="px-4 py-3">Classification</th>
                      <th className="px-4 py-3">Point of Contact</th>
                      <th className="px-4 py-3 pr-6">Assignment State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 group">
                        <td className="px-4 py-2">
                          <input 
                            type="checkbox" 
                            checked={selectedCustomers.includes(c.id)}
                            onChange={() => setSelectedCustomers(p => p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id])}
                            className="rounded text-blue-600"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <p className="font-bold text-slate-800">{c.shop||"Walk In Customer"}</p>
                          {/* <div className="flex items-center gap-1 text-[9px] text-slate-400 font-bold uppercase"><MapPin size={10} /> {c.beat || 'N/A'}</div> */}
                        </td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-tight ${!c.isActive ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                            {!c.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                           <p className="font-semibold">{c.owner}</p>
                           <p className="text-[10px] text-slate-400 font-medium">{c.contact}</p>
                        </td>
                        <td className="px-4 py-2  pr-6">
                           <div className="text-[10px] text-slate-400 bg-slate-100 inline-block px-2 py-1 rounded">{c.address}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Global Action Footer */}
        {selectedCustomers.length > 0 && (
          <footer className="bg-white border-t border-slate-200 p-4 flex items-center justify-between shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            <div className="flex items-center gap-4">
               <div className="bg-slate-900 text-white px-3 py-1 rounded text-xs font-bold uppercase tracking-widest">
                  Ready: {selectedCustomers.length} Items
               </div>
               <p className="text-[11px] text-slate-400 italic">Authorization token will be generated upon execution.</p>
            </div>
            <button 
              onClick={handleTransfer}
              disabled={!newAssociate}
              className={`px-8 py-2 rounded font-bold text-xs uppercase tracking-widest transition-all ${
                newAssociate ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Confirm Bulk Transfer
            </button>
          </footer>
        )}
      </main>
    </div>
  );
}