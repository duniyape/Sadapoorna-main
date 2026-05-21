import { equalTo, get, onValue, orderByChild, query, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import { database } from "../../Database/firebase";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";
import axios from "axios";

export default function Distance() {
  const [mapLink, setMapLink] = useState("");
  const [location, setLocation] = useState({ lat: null, lng: null });
  const {showLoader, hideLoader } = useLoader();
  const [filter, setfilter] = useState([]);
  const [listdata, setlistdata] = useState([])
  const [orders,setorders]= useState([]) 
  const [users,setusers]= useState([]) 

 useEffect(() => {
    const fetchUsers = async () => {
      showLoader()
      try {
        const userRef = ref(database, 'users');
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          let associates=Object.values(snapshot.val())
          setusers(associates.filter(item=>item.approved===true&&item.role!=='admin').map(o=>({name:o.name,uid:o.uid})));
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
 useEffect(() => {
    const fetchorders = async () => {
      showLoader()
      try {
        let retailersRef = ref(database, 'retailers');
        retailersRef = query(ref(database, 'retailers'), orderByChild('status'), equalTo('Pending'));
        const snapshot = await get(retailersRef);
        if (snapshot.exists()) {
          setorders(Object.values(snapshot.val()));
        } else {
          console.log('No users found');
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      }finally{
        hideLoader()
      }
    };
    fetchorders();
  }, []);

const filtered=orders.filter(item=>item.Location&&filter.includes(item.associate))
const locations =filtered.map(o => [o?.Location?.lat, o?.Location?.lng]);
// console.log(filtered,locations)

  const getRoute = async(lats) => {
    showLoader()
console.log(lats)
 try {
  const res= await axios.post("https://sadapoorna.in/api/get_directions",{'lat-long':lats})
  console.log(res,res.data?.maps_url)
  setMapLink(res.data?.maps_url);
  const trimmedOrder = res.data?.route_order.slice(1, -1)
  console.log(trimmedOrder,filtered)
  const reordered = trimmedOrder.map(index => filtered[index-1]);
  const list=  reordered.map(o => (o&&{
  shop: o.shop,
  owner:o.owner,
  address: o.address,
  location: o.Location
})) 
setlistdata(list)
console.log(list)
 } catch (error) {
  console.log(error)
 }finally{
 hideLoader()
 }
  };


 const fetchLocation = async () => {
  if (!filter) {
    console.warn("Filter not found, skipping location fetch.");
    return;
  }

  if (!navigator.geolocation) {
    console.error("Geolocation is not supported by this browser.");
    return;
  }

  const getCurrentPosition = () =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject);
    });

  if(locations.length===0) return Swal.fire({
            title: "Error!",
            text: "No orders Found.",
            icon: "error",
            timer: 2000,
          });

  try {
    showLoader();
    const position = await getCurrentPosition();
    const { latitude, longitude } = position.coords;

    setLocation({ lat: latitude, lng: longitude });

    const current = [[latitude, longitude], ...locations];
    getRoute(current);
  } catch (error) {
    if (error.code === error.PERMISSION_DENIED) {
      alert("Location access denied. Please enable it in your browser settings.");
    } else {
      console.error("Error getting location:", error);
    }
  } finally {
    hideLoader();
  }
};
 
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [hasApplied, setHasApplied] = useState(false);

  const toggleUser = (userId) => {
    if (filter.includes(userId)) {
      setfilter(filter.filter(id => id !== userId));
    } else {
      setfilter([...filter, userId]);
    }
  };

  const handleApply = () => {
    if (filter.length > 0) {
      fetchLocation();
      setHasApplied(true);
      setIsSidebarOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-xs text-slate-700 p-2">
      <div className="max-w-4xl mx-auto">
        
        {/* Header - Very Compact */}
        <div className="flex justify-between items-center mb-2 px-1">
          <h1 className="text-sm font-bold text-slate-900">Delivery Route</h1>
          <div className="flex gap-2">
            {!isSidebarOpen && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="bg-indigo-600 text-white px-3 py-1 rounded shadow-sm font-medium"
              >
                + Edit Team ({filter.length})
              </button>
            )}
            {mapLink && hasApplied && (
              <a href={mapLink} target="_blank" rel="noreferrer" className="bg-emerald-600 text-white px-3 py-1 rounded font-medium">
                Map All
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-2">
          
          {/* Sidebar - Compact List */}
          {isSidebarOpen && (
            <div className="w-full lg:w-64 shrink-0 animate-in fade-in slide-in-from-left-1">
              <div className="bg-white rounded-md shadow-sm border border-slate-200">
                <div className="p-2 border-b bg-slate-50 font-bold text-[10px] uppercase text-slate-400">
                  Select Associates
                </div>
                <div className="max-h-48 lg:max-h-96 overflow-y-auto p-1">
                  {users.map((user) => (
                    <div 
                      key={user.uid} 
                      onClick={() => toggleUser(user.uid)}
                      className={`flex items-center gap-2 p-2 rounded mb-0.5 cursor-pointer transition-colors ${
                        filter.includes(user.uid) 
                        ? 'bg-indigo-50 border-l-2 border-indigo-600' 
                        : 'hover:bg-gray-50 border-l-2 border-transparent'
                      }`}
                    >
                      <input type="checkbox" checked={filter.includes(user.uid)} readOnly className="h-3 w-3" />
                      <span className={`truncate ${filter.includes(user.uid) ? 'font-bold text-indigo-700' : ''}`}>
                        {user.name}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-2 border-t">
                  <button
                    onClick={handleApply}
                    disabled={filter.length === 0}
                    className="w-full bg-slate-800 disabled:bg-gray-300 text-white font-bold py-1.5 rounded transition-all"
                  >
                    Apply Filter
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Result List - Ultra Compact */}
          <div className="grow">
            {hasApplied ? (
              <div className="bg-white rounded-md border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="p-2 text-[10px] font-bold text-slate-400 uppercase w-10 text-center">#</th>
                      <th className="p-2 text-[10px] font-bold text-slate-400 uppercase">Shop & Owner</th>
                      <th className="p-2 text-[10px] font-bold text-slate-400 uppercase hidden md:table-cell">Address</th>
                      <th className="p-2 text-[10px] font-bold text-slate-400 uppercase text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listdata.map((row, index) => (
                      <tr key={index} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                        <td className="p-2 text-center font-mono text-slate-400">{index + 1}</td>
                        <td className="p-2">
                          <div className="font-bold text-slate-800 uppercase">{row.shop}</div>
                          <div className="text-[10px] text-slate-500">{row.owner}</div>
                          <div className="text-[10px] text-slate-400 md:hidden italic truncate w-40">{row.address}</div>
                        </td>
                        <td className="p-2 text-slate-500 hidden md:table-cell italic">{row.address}</td>
                        <td className="p-2 text-right">
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${row.location.lat},${row.location.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block bg-indigo-50 text-indigo-600 px-2 py-1 rounded text-[10px] font-bold hover:bg-indigo-600 hover:text-white"
                          >
                            Locate
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 text-center bg-white rounded-md border-2 border-dashed border-gray-200">
                <p className="text-gray-400">Select users and click Apply to view route stops.</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
