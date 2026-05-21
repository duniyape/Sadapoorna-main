import React, { useEffect, useMemo, useState } from 'react'
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';
import {get, ref, query, orderByChild, equalTo} from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import ClusteringCustomersGeo from '../operations/Clustering_customers';
import Swal from 'sweetalert2';
import axios from 'axios';
import { Search } from 'lucide-react';

const Daywiseworking = ({user,role}) => {
    const { showLoader, hideLoader } = useLoader();
    const [data, setData] = useState([]);
    const [users, setUsers] = useState({});

const WEEK_DAYS = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

const groupByCreatedByWithBeatRoutes = (customers = [],userdata=[], beats = []) => {
  const beatMap = {};
  beats.forEach(b => {
    beatMap[b.beatId] = b.beatName;
  });
  const AssocaiteMap = {};
  userdata.forEach(u => {
    AssocaiteMap[u.uid] = u.name;
  });
  const result = {};
  customers.forEach(customer => {
    const { createdBy, visitWeekday, beatID } = customer;
    const dayName = WEEK_DAYS[visitWeekday];
    const beatName = beatMap[beatID] || "";

    if (!createdBy || !dayName) return;

    // Create associate group
    if (!result[createdBy]) {
      result[createdBy] = {
        createdBy,
        routes: {
          Mon: { day: "Mon", beatName: "", list: [] },
          Tue: { day: "Tue", beatName: "", list: [] },
          Wed: { day: "Wed", beatName: "", list: [] },
          Thu: { day: "Thu", beatName: "", list: [] },
          Fri: { day: "Fri", beatName: "", list: [] },
          Sat: { day: "Sat", beatName: "", list: [] },
        }
      };
    }
    // Assign beatName once per route
    if (!result[createdBy].routes[dayName].beatName) {
      result[createdBy].routes[dayName].beatName = beatName;
    }
    // Push customer
    result[createdBy].routes[dayName].list.push(customer);
  });

  // Convert to array format
  return Object.values(result).map(item => ({
    createdBy: item.createdBy,
    name: AssocaiteMap[item.createdBy] || "No Name",
    routes: Object.values(item.routes),
  }));
};



      useEffect(() => {
           const fetchUsers = async () => {
             showLoader()
             try {
               const userRef = ref(database, 'users');
               let customerRef = ref(database, 'customers');
               const bearref = ref(database, 'beats');
                if(role!=="admin"&&role!=="supervisor"){
                     customerRef= query(customerRef, orderByChild('createdBy'), equalTo(user));
                   }
               const [snapshot, snapshot1,snapshot2] = await Promise.all([
                    get(userRef),
                    get(customerRef),
                    get(bearref)
               ]);  
               if (snapshot.exists()&&snapshot1.exists(),snapshot2.exists()) {
                 setUsers(snapshot.val());
                  const userdata = Object.values(snapshot.val()) || [];
                  const data = Object.values(snapshot1.val()) || [];
                  const beatsdata = Object.values(snapshot2.val()) || [];
                // console.log("Snapshots Array Fetched:", groupByCreatedByWithRoutes(data,userdata));
                setData(groupByCreatedByWithBeatRoutes(data,userdata,beatsdata));
                //  console.log("Users:", snapshot.val());
        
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

return <RouteDataByAssociateViewer snapshotsArray={data||[]} users={users} user={user} role={role} />;
};
export default Daywiseworking


const formatTimestamp = (timestamp) => {
    return timestamp ? new Date(timestamp).toLocaleString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric', 
        hour: '2-digit', minute: '2-digit' 
    }) : 'Not Visited Yet';
};

const CustomerDetailsModal = ({ route, associateId, onClose ,role }) => {
    const { showLoader, hideLoader } = useLoader();
    const [searchQuery, setSearchQuery] = useState("");
    const [listdata, setlistdata] = useState([]);
    if (!route || !route.list || route.list.length === 0) return null;
    const { day,beatName, list } = route;
    const navigate = useNavigate();

     const getRoute = async(locations) => {
        console.log(locations)
    showLoader()    
    try {
    const res= await axios.post("https://sadapoorna.in/api/get_directions",{'lat-long':locations})
    console.log(res,res.data?.maps_url)
    //   setMapLink(res.data?.maps_url);
    const trimmedOrder = res.data?.route_order.slice(1, -1)
    console.log(trimmedOrder,list)
    const reordered = trimmedOrder.map(index => list[index-1]);
    setlistdata(reordered);
    console.log(reordered);
    } catch (error) {
    console.log(error)
    }finally{
    hideLoader()
    }
  };
  const fetchLocation = async () => {
    const locations =list.map(o => [o?.location?.lat, o?.location?.lng]);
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
              text: "No Cusotmers Found.",
              icon: "error",
              timer: 2000,
            });
  
    try {
      showLoader();
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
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
//   useEffect(() => {
//     // if(role==="admin"){
//         setlistdata(list);
//     // }else{
//     //     fetchLocation();
//     // }
//   }
// , []);

// Filtered Beats logic
  const filteredlist = useMemo(() => {
    return list.filter(item => {
      const matchesSearch = item.shop.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           item.owner.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           item.address.toLowerCase().includes(searchQuery.toLowerCase()) 
      return matchesSearch
    });
  }, [list, searchQuery]);
  

   // 1. Calculate the count before the return
const todayVisitCount = list.filter(item => 
    item.visit && new Date(item.visit).toDateString() === new Date().toDateString()
).length;

return (
    // Modal Backdrop
    <div 
        className="min-h-[90vh] inset-0 bg-gray-900 bg-opacity-70 z-50 flex justify-center" // added 'fixed'
        onClick={onClose}
    >
        {/* Modal Content */}
        <div 
            className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col transition-all duration-300"
            onClick={e => e.stopPropagation()} 
        >
            {/* Modal Header */}
            <div className="p-4 border-b border-teal-200 flex justify-between items-center bg-teal-700 text-white shadow-md">
                <div>
                    <h2 className="text-xl font-semibold mb-0 mt-0">
                        {beatName} - {day}
                    </h2>
                    <div className="flex items-center gap-3 mt-1">
                        <p className="text-xs font-light opacity-90">
                            ID: {associateId} | Total Visit: {list.length}
                        </p>
                        {/* 2. Display the Today Count Badge */}
                        <div className="flex items-center gap-1 bg-teal-600 px-2 py-0.5 rounded border border-teal-400/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-300 animate-pulse"></span>
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                                Today: {todayVisitCount}
                            </span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="text-white hover:text-gray-300 p-1 rounded-full hover:bg-white hover:bg-opacity-20"
                    aria-label="Close details"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>

            {/* Search Bar */}
            <div className="relative flex-1 m-2.5 max-h-10">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input 
                    type="text"
                    placeholder="Search name or shop..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            
            {/* Modal Body: Scrollable Table Container */}
            <div className="p-3 overflow-y-auto flex-grow bg-gray-50">
                <div className="bg-white rounded-md shadow-inner overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-slate-50 sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 uppercase w-12">#</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 uppercase w-48">Shop/Owner</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 uppercase">Address</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 uppercase w-24">Contact</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 uppercase w-24">Last Visit</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredlist.map((item, index) => {
                                const isToday = item.visit && new Date(item.visit).toDateString() === new Date().toDateString();

                                return (
                                    <tr 
                                        key={item.id || index} 
                                        className={`transition duration-150 ${
                                            isToday ? 'bg-teal-50 hover:bg-teal-100/80' : 'hover:bg-gray-50' 
                                        }`}
                                    >
                                        <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
                                        <td onClick={() => navigate('/customer-profile/' + item.id)} className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:underline">
                                            <div className="flex items-center gap-2">
                                                <p className="font-semibold truncate max-w-xs">{item.shop || 'N/A'}</p>
                                                {isToday && (
                                                    <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white bg-teal-500 rounded">Today</span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500">{item.owner || 'N/A'}</p>
                                        </td>
                                        <td className="px-4 py-2 text-xs text-gray-600 max-w-xs truncate">{item.address || 'N/A'}</td>
                                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700">{item.contact || 'N/A'}</td>
                                        <td className={`px-4 py-2 whitespace-nowrap text-xs font-medium ${isToday ? 'text-teal-600' : item.visit ? 'text-slate-500' : 'text-red-500'}`}>
                                            {formatTimestamp(item.visit)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
);
};

// --- MAIN Component (Teal UI) ---
const RouteDataByAssociateViewer = ({ snapshotsArray,users,user,role}) => {
    const [selectedRoute, setSelectedRoute] = useState(null); 
    const [selectedAssociateId, setSelectedAssociateId] = useState(null); 

console.log("Snapshots Array:", snapshotsArray);

    const openDetailsModal = (route, associateId) => {
        if (route.list && route.list.length > 0) {
            setSelectedRoute(route);
            setSelectedAssociateId(associateId);
        }
    };

    const closeDetailsModal = () => {
        setSelectedRoute(null);
        setSelectedAssociateId(null);
    };
    if(selectedRoute) 
        return <CustomerDetailsModal
                    route={selectedRoute}
                    associateId={selectedAssociateId}
                    onClose={closeDetailsModal}
                    role={role}
                />;
    const today = new Date().toLocaleDateString("en-US", { weekday: "short" });

   return (
    <div className="p-3 bg-slate-50 min-h-screen">
        <div className="flex items-center justify-between border-b border-gray-300 pb-2 mb-3">
            <h1 className="text-xl font-bold text-slate-800">
                Route Management Dashboard 🎯
            </h1>
        </div>

        <div className="space-y-6">
            {snapshotsArray && snapshotsArray.map((snapshot) => {
                let list = [];
                if (role !== "admin"&&role !=="supervisor") {
                    list = snapshot.routes.filter(r => r.day === today);
                } else {
                    list = snapshot.routes;
                }

                return (
                    <div
                        key={snapshot.associateId}
                        className="bg-white p-5 rounded-lg shadow-xl border border-gray-200"
                    >
                        {/* Header Section */}
                        <div className="border-b border-teal-100 mb-4">
                            <h2 className="text-xl font-bold text-teal-700 mt-0 mb-1">
                                Associate: <span className="text-gray-800 font-semibold break-words text-lg uppercase">{snapshot.name}</span>
                            </h2>
                        </div>

                        {/* Daily Routes Summary Grid */}
                        <h3 className="text-base font-semibold text-gray-700 mb-4">Daily Routes Summary:</h3>

                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {list.length > 0 ? (
                                list.map((route) => {
                                    const hasStops = route.list && route.list.length > 0;
                                    
                                    // Calculate visits done today for this specific route
                                    const visitsToday = route.list ? route.list.filter(item => 
                                        item.visit && new Date(item.visit).toDateString() === new Date().toDateString()
                                    ).length : 0;

                                    return (
                                        <div key={`${snapshot.associateId}_${route.day}`} className="col-span-1 relative">
                                            <button
                                                onClick={() => openDetailsModal(route, snapshot.name)}
                                                disabled={!hasStops}
                                                className={`w-full p-3 rounded-md shadow-sm transition duration-200 text-center text-sm relative
                                                    ${hasStops 
                                                        ? 'bg-teal-600 text-white font-medium hover:bg-teal-700' 
                                                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                                    }`}
                                            >
                                                {/* Today Count Badge on Button */}
                                                {visitsToday > 0 && (
                                                    <span className="absolute -top-2 -right-1 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-md border border-white">
                                                        {visitsToday} Done
                                                    </span>
                                                )}

                                                <p className="font-bold uppercase text-[10px] opacity-90">{route.beatName}</p>
                                                <p className="text-2xl font-black mt-0.5 text-white">
                                                    {route.list ? route.list.length : 0}
                                                </p>
                                                <p className={`text-[10px] font-medium ${hasStops ? 'text-teal-200' : 'text-gray-500'}`}>
                                                    Counters ({route.day})
                                                </p>
                                            </button>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-gray-400 italic col-span-full text-sm">No daily routes defined.</p>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    </div>
);
};