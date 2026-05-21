import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Filter, 
  ChevronDown, 
  X, 
  CheckCircle, 
  AlertCircle,
  MapPin,
  Calendar
} from 'lucide-react';
import { ref, set, update, remove, push,get } from "firebase/database";
import Swal from "sweetalert2";
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

// Sample Initial Data
const INITIAL_BEATS = [
  {
    beatId: "B001",
    beatName: "Apollo Hospital Road",
    area: "Kollar",
    beatDay: 1,
    dayLabel: "Monday",
    sequence: 1,
    active: true
  },
  {
    beatId: "B002",
    beatName: "Main Market Circuit",
    area: "Nehru Nagar",
    beatDay: 2,
    dayLabel: "Tuesday",
    sequence: 2,
    active: true
  },
  {
    beatId: "B003",
    beatName: "Upper Lake View",
    area: "Lalghati",
    beatDay: 3,
    dayLabel: "Wednesday",
    sequence: 1,
    active: false
  }
];

const AREAS = ["Kolar", "Nehru Nagar", "Katara", "Lalghati"];
const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" }
];

export default function App() {
  const [beats, setBeats] = useState(INITIAL_BEATS);
  const {showLoader,hideLoader}=useLoader();
  const [users, setusers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(null); // null for create, object for edit
  const [formData, setFormData] = useState({
    beatName: "",
    area: "",
    beatDay: 1,
    dayLabel: "Monday",
    sequence: 1,
    active: true
  });
  useEffect(() => {
  const fetchBeats = async () => {
    try {
      const snapshot = await get(ref(database, "beats"));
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
 useEffect(() => {
      const fetchUsers = async () => {
        showLoader()
        try {
          const userRef = ref(database, 'users');
          const snapshot = await get(userRef);
          if (snapshot.exists()) {
            let associates=Object.values(snapshot.val())
            setusers(associates.filter(item=>item.approved===true));
            console.log(associates);
          } else {
            console.log('No users found');
          }
        } catch (error) {
          console.error('Error fetching users:', error);
        }finally{
          hideLoader()
        }
      };
    
      fetchUsers();
    }, []);


  // Filtered Beats logic
  const filteredBeats = useMemo(() => {
    return beats.filter(beat => {
      const matchesSearch = beat.beatName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           beat.beatId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesArea = areaFilter === "All" || beat.area === areaFilter;
      return matchesSearch && matchesArea;
    });
  }, [beats, searchQuery, areaFilter]);

  // Handle Modal Opening
  const openModal = (beat = null) => {
    if (beat) {
      setCurrentBeat(beat);
      setFormData(beat);
    } else {
      setCurrentBeat(null);
      setFormData({
        beatName: "",
        area: "Kolar",
        beatDay: 1,
        dayLabel: "Monday",
        sequence: beats.length + 1,
        active: true
      });
    }
    setIsModalOpen(true);
  };

const handleSave = async (e) => {
  e.preventDefault();

  try {
    if (currentBeat) {
      // 🔁 UPDATE EXISTING BEAT
      const beatRef = ref(database, `beats/${currentBeat.beatId}`);
      await update(beatRef, formData);
        Swal.fire({
        icon: "success",
        title: "Updated!",
        text: "Beat has been updated successfully.",
        timer: 1500,
        showConfirmButton: false,
        });
        setBeats(prev => prev.map(b => b.beatId === currentBeat.beatId ? { ...b, ...formData } : b));
    } else {
      // ➕ CREATE NEW BEAT
      const beatsRef = ref(database, "beats");
      const newBeatRef = push(beatsRef);

      const newBeat = {
        ...formData,
        beatId: newBeatRef.key,
        active: true,
        createdAt: new Date().toISOString(),
      };

      await set(newBeatRef, newBeat);
        Swal.fire({
        icon: "success",
        title: "Saved!",
        text: "Beat has been saved successfully.",
        timer: 1500,
        showConfirmButton: false,
        });
        setBeats(prev => [...prev, newBeat]);

    }

    setIsModalOpen(false);
  } catch (error) {
    console.error("Error saving beat:", error);
    alert("Failed to save beat");
  }
};


const handleDelete = async (beatId) => {
  const result = await Swal.fire({
    title: "Are you sure?",
    text: "Do you really want to delete this beat?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, delete it!",
    cancelButtonText: "Cancel",
  });

  if (result.isConfirmed) {
    try {
      await remove(ref(database, `beats/${beatId}`));
      Swal.fire("Deleted!", "The beat has been deleted.", "success");
    } catch (error) {
      console.error("Error deleting beat:", error);
      Swal.fire("Error!", "Failed to delete beat.", "error");
    }
  }
};



 const toggleStatus = async (beat) => {
  try {
    await update(ref(database, `beats/${beat.beatId}`), {
      active: !beat.active
    });

    Swal.fire({
      icon: "success",
      title: `Beat ${beat.active ? "deactivated" : "activated"}!`,
      timer: 1200,
      showConfirmButton: false,
    });
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error!",
      text: "Could not update status.",
    });
  }
};


return (
    <div className="min-h-screen bg-slate-50 p-3 md:p-5 font-sans text-slate-900 text-sm">
      <div className="max-w-5xl mx-auto">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-1 mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-tight">Beat Management</h1>
            <p className="text-slate-500 text-xs">Manage service routes and schedules</p>
          </div>
          <button 
            onClick={() => openModal()}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-md transition-all shadow-sm font-medium text-sm"
          >
            <Plus size={16} />
            Add Beat
          </button>
        </div>

        {/* Compact Filters */}
        <div className="bg-white p-2 rounded-lg shadow-sm border border-slate-200 mb-4 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input 
              type="text"
              placeholder="Search beats..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <select 
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs focus:outline-none"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              <option value="All">All Areas</option>
              {users.map(area => <option key={area.uid} value={area.uid}>{area.name}</option>)}
            </select>
          </div>
        </div>

        {/* Dense Table */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Beat</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Area</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Schedule</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBeats.length > 0 ? filteredBeats.map((beat) => (
                  <tr key={beat.beatId} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-2">
                      <div className="font-semibold text-slate-800">{beat.beatName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{beat.beatId}</div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1 text-slate-600 text-xs">
                        <MapPin size={12} className="text-slate-400" />
                        {beat.areaholder}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1 text-slate-600 text-xs">
                        <Calendar size={12} className="text-slate-400" />
                        {beat.dayLabel} 
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1 rounded ml-1"># {beat.sequence}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <button 
                        onClick={() => toggleStatus(beat.beatId)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                          beat.active 
                            ? 'bg-emerald-50 text-emerald-700' 
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {beat.active ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                        {beat.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button 
                          onClick={() => openModal(beat)}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        {/* <button 
                          onClick={() => handleDelete(beat.beatId)}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                        >
                          <Trash2 size={14} />
                        </button> */}
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-slate-400 text-xs italic">
                      No results found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Compact Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-[2px]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-800">
                {currentBeat ? 'Edit Beat' : 'New Beat'}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Beat Name</label>
                <input 
                  type="text"
                  required
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500"
                  value={formData.beatName}
                  onChange={(e) => setFormData({...formData, beatName: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Area</label>
                  <select 
                    required
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none"
                    value={formData.area}
                    onChange={(e) => setFormData({...formData, area: e.target.value,areaholder: users.find(u=>u.uid===e.target.value).name})}
                  >
                    <option value="">Select Area</option>
                    {users.map(area => <option key={area.uid} value={area.uid}>{area.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Day</label>
                  <select 
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none"
                    value={formData.beatDay}
                    onChange={(e) => {
                      const day = DAYS.find(d => d.value === parseInt(e.target.value));
                      setFormData({...formData, beatDay: day.value, dayLabel: day.label});
                    }}
                  >
                    {DAYS.map(day => <option key={day.value} value={day.value}>{day.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Sequence</label>
                  <input 
                    type="number"
                    min="1"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none"
                    value={formData.sequence}
                    onChange={(e) => setFormData({...formData, sequence: parseInt(e.target.value)})}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Active</label>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, active: !formData.active})}
                    className={`mt-1 px-3 py-1 rounded text-xs font-semibold w-fit transition-colors ${
                      formData.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {formData.active ? 'Yes' : 'No'}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-1.5 px-3 text-slate-500 font-semibold hover:bg-slate-100 rounded transition-colors text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded shadow-sm transition-all text-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}