// // AdminMap.jsx
// import React, { useEffect, useState } from "react";
// // import {
// //   MapContainer,
// //   TileLayer,
// //   Marker,
// //   Polyline,
// //   Popup,
// //   useMap,
// // } from "react-leaflet";
// import { ref, onValue, get } from "firebase/database";
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";
// import { database } from "../../Database/firebase";
// import { useLoader } from "../../loader/LoaderContext";

// // Import marker images directly
// import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
// import markerIcon from "leaflet/dist/images/marker-icon.png";
// import markerShadow from "leaflet/dist/images/marker-shadow.png";

// // Fix leaflet's default icon issue in production
// delete L.Icon.Default.prototype._getIconUrl;

// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: markerIcon2x,
//   iconUrl: markerIcon,
//   shadowUrl: markerShadow,
// });

// // Helper: fit map bounds to user route
// const FitBounds = ({ coords }) => {
//   const map = useMap();
//   useEffect(() => {
//     if (coords.length > 0) {
//       map.fitBounds(coords, { padding: [50, 50] });
//     }
//   }, [coords, map]);
//   return null;
// };

// const AdminMap = () => {
//   const [locations, setLocations] = useState({});
//   const [selectedUser, setSelectedUser] = useState(null);
//   const [users, setusers] = useState(null)
//   const {showLoader,hideLoader}=useLoader()
//   const [mapLink, setMapLink] = useState("");


//    useEffect(() => {
//         const fetchUsers = async () => {
//           showLoader()
//           try {
//             const userRef = ref(database, 'users');
//           const snapshot = await get(userRef);
//           if (snapshot.exists()) {
//             setusers(snapshot.val());
//             console.log(snapshot.val());
//           } else {
//             console.log('No users found');
//           }
//         } catch (error) {
//           console.error('Error fetching users:', error);
//         }finally{
//           hideLoader()
//         }
//       };
    
//       fetchUsers();
//     }, []);

//   useEffect(() => {
//     const today = new Date().toISOString().split("T")[0];
//     const locRef = ref(database, `locations/${today}`);
//     return onValue(locRef, (snap) => {
//       if (snap.exists()) {
//         setLocations(snap.val());
//       }
//     });
//   }, []);

//   const userIds = Object.keys(locations || {});
//   const center = [23.2599, 77.4126]; // default (Bhopal)

//   // route coords for selected user
//   const coords =
//     selectedUser && locations[selectedUser]
//       ? Object.values(locations[selectedUser]).filter(
//       (loc, index, self) =>
//         index === self.findIndex(
//           (l) => l.lat === loc.lat && l.lng === loc.lng
//         )
//     ).map((p) =>({lat:p.lat, lng: p.lng, timestamp: new Date(p.timestamp).toLocaleTimeString()}))
//       : [];

//    const getRoute = async(e) => {
//     let s = coords.map((loc) => [loc.lat, loc.lng]);

//     showLoader()
//     const origin = s[0];
//     const destination = s[s.length - 1];
//     const waypoints = s
//     .slice(1, -1)
//     .map((p) => `${p[0]},${p[1]}`)
//     .join("|");
//     console.log(s,origin,destination,waypoints)
//     const link = `https://www.google.com/maps/dir/?api=1&origin=${origin[0]},${origin[1]}&destination=${destination[0]},${destination[1]}&waypoints=${waypoints}`;
//     // setMapLink(link);
//     e.stopPropagation();
//     window.open(link, "_blank", "noopener,noreferrer");
//     hideLoader()
//   };  

//   return (
//     <>
//       <div
//   style={{
//     background: "#fafafa",
//     borderRight: "1px solid #e5e7eb",
//     maxWidth:'760px',
//     width:'100%',
//     margin:"auto",
//     padding: "24px",
//     overflowY: "auto",
//     height: "100%",
//     fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
//     fontSize: "14px",
//     color: "#374151",
//   }}
// >
//   {/* Panel Header */}
//   <div style={{ marginBottom: "24px" }}>
//     <h2
//       style={{
//         fontSize: "18px",
//         fontWeight: 600,
//         color: "#111827",
//         display: "flex",
//         alignItems: "center",
//         gap: "8px",
//         margin: 0,
//       }}
//     >
//       <span>📍</span>
//       Live Location {selectedUser?"Timeline":"Tracker"}
//     </h2>
//     <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
//       Real-time locations of active field associates.
//     </p>
//   </div>

// {selectedUser?<>
//   <div style={{marginBottom:20}}>
//     <h3 style={{margin:10}}>Associate: {users[selectedUser]?.name||"—"}</h3>
//     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
//           <div
//              onClick={(e) => {getRoute(e)}}
//               style={{
//                 fontSize: "14px",
//                 fontWeight: 600,
//                 color: "#2563eb",
//                 background: "#dbeafe",
//                 padding: "5px 10px",
//                 borderRadius: "9999px",
//                 alignSelf: "flex-start",
//                 marginBottom:10,
//                 cursor:'pointer'
//               }}
//             >
//                View on Google Maps
//             </div>
//           <div
//              onClick={()=>setSelectedUser(null)}
//               style={{
//                 fontSize: "14px",
//                 fontWeight: 600,
//                 color: "#2563eb",
//                 background: "#dbeafe",
//                  padding: "5px 10px",
//                 borderRadius: "9999px",
//                 alignSelf: "flex-start",
//                 marginBottom:10,
//                 cursor:'pointer'
//               }}
//             >
//                Back
//             </div>
//     </div>
//     <p style={{margin:0,fontSize:12,color:'#6b7280'}}>Showing last {coords.length} location points</p>
//     {coords.map((row,index) => (row&&
// <div key={index}>
//     <div
// style={{
// display: "flex",
// alignItems: "center",
// justifyContent: "space-between",
// backgroundColor: "#fff",
// borderRadius: "16px",
// boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
// padding: "10px",
// marginBottom: "16px"
// }}
// >
// <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
// <div
// style={{
// width: "34px",
// height: "34px",
// borderRadius: "50%",
// backgroundColor: "#d1d5db",
// display:'flex',
// justifyContent:'center',
// alignItems:'center'
// }}
// >{index+1}</div>

// <div>
// <h2 style={{ fontSize: "14px", fontWeight: "600", color: "#1e293b" }}>
// {/* {row.shop}- {row.owner}
//  */}
//  {row.lat}, {row.lng}
// </h2>
// <p style={{ fontSize: "12px", color: "#475569" }}>Time : {row.timestamp}</p>
// </div>
// </div>

// <a
// href={`https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`}
// target="_blank"
// rel="noreferrer"
// style={{
// fontSize:12,
// padding: "8px 20px",
// backgroundColor: "#4f46e5",
// color: "#fff",
// borderRadius: "9999px",
// fontWeight: "500",
// textDecoration: "none",
// transition: "background-color 0.2s"
// }}
// onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#4338ca")}
// onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#4f46e5")}
// >
// Location
// </a>
// </div>
// </div>
// ))}
//   </div>
//   </>:<>
//     {/* Empty State */}
//     <div className="space-y-4">
//       {userIds.length === 0 && (
//         <div className="text-center p-12 bg-gray-50 rounded-xl border border-gray-200 mt-4">
//           <div className="text-5xl mb-4 text-gray-400">📍</div>
//           <h3 className="m-0 text-lg font-semibold text-gray-700">
//             No Active Associates
//           </h3>
//           <p className="m-0 text-sm text-gray-500">
//             Live locations will appear here when associates are active in the field.
//           </p>
//         </div>
//       )}

//       {/* User Cards */}
//       {userIds.map((uid) => {
//         const userData = locations[uid];
//         if (!userData) return null;

//         // Get the latest location entry
//         const lastEntry = Object.values(userData).slice(-1)[0];
//         const userName = users[uid]?.name || "—";
        
//         // Format last seen time
//         const lastSeen = new Date(lastEntry.timestamp).toLocaleTimeString("en-US", {
//           hour: "2-digit",
//           minute: "2-digit",
//           hour12: true,
//         });
        
//         // Construct the Google Maps URL
//         const googleMapsUrl = `https://maps.google.com/?q=${lastEntry.lat},${lastEntry.lng}&z=17`;

//         const isSelected = selectedUser === uid;

//         return (
//           <div
//             key={uid}
//             className={`
//               relative p-4 rounded-xl shadow-lg border transition-all duration-200 ease-in-out cursor-pointer
//               ${isSelected 
//                 ? 'bg-blue-50 border-blue-500 shadow-xl scale-[1.01]' 
//                 : 'bg-white border-gray-200 hover:shadow-xl hover:border-blue-300'
//               }
//             `}
//             onClick={() => setSelectedUser((prev) => (prev === uid ? null : uid))}
//             // Optional: You can handle hover states purely with Tailwind's built-in hover utility classes 
//             // if you remove the manual onMouseEnter/onMouseLeave logic.
//           >
//             <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
//               {/* User Name and Status */}
//               <div className="flex-1 min-w-0">
//                 <h3 className="text-lg font-bold text-gray-800 truncate m-0">
//                   {userName}
//                 </h3>
//                 <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full mt-1 inline-block">
//                   Last seen: {lastSeen}
//                 </span>
//               </div>

//               {/* Live Location Button */}
//               <button
//                 className="
//                   flex items-center space-x-1 px-3 py-1 text-sm font-semibold rounded-full transition-colors duration-150
//                   bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50
//                   shadow-md
//                 "
//                 onClick={(e) => {
//                   e.stopPropagation(); // Prevent the card's onClick from firing
//                   window.open(googleMapsUrl, "_blank", "noopener,noreferrer");
//                 }}
//               >
//                 <span>📍</span>
//                 <span>Live Location</span>
//               </button>
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   </>}
// </div>
//     </>
//   );
// };

// export default AdminMap;




import React, { useEffect, useState, useMemo } from "react";
import { ref, get } from "firebase/database";
import { database } from "../../Database/firebase";
import { useLoader } from "../../loader/LoaderContext";

// Helper function to process coordinates for the timeline view
const processCoords = (locations, selectedUser) => {
    if (!selectedUser || !locations[selectedUser]) return [];

    // Filter to unique lat/lng, then sort by timestamp (oldest first for timeline)
    const rawCoords = Object.values(locations[selectedUser])
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Deduplicate by latitude and longitude while mapping to desired format
    const uniqueCoords = [];
    const seen = new Set();

    rawCoords.forEach(loc => {
        const key = `${loc.lat.toFixed(6)}-${loc.lng.toFixed(6)}`;
        if (!seen.has(key)) {
            seen.add(key);
            uniqueCoords.push({
                lat: loc.lat.toFixed(5),
                lng: loc.lng.toFixed(5),
                timestamp: new Date(loc.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
            });
        }
    });

    return uniqueCoords;
};


const AdminMap = ({user,role}) => {
    const [locations, setLocations] = useState({});
    const [selectedUser, setSelectedUser] = useState(null);
    const [users, setUsers] = useState({});
    const { showLoader, hideLoader } = useLoader();

    // 1. Fetch static user data (names) on mount
    useEffect(() => {
        const fetchUsers = async () => {
            showLoader();
            try {
                const userRef = ref(database, 'users');
                const snapshot = await get(userRef);
                if (snapshot.exists()) {
                    setUsers(snapshot.val());
                }
            } catch (error) {
                console.error('Error fetching users:', error);
            } finally {
                hideLoader();
            }
        };

        fetchUsers();
    }, []);

    // 2. Subscribe to real-time location data
  useEffect(() => {
  const today = new Date().toISOString().split("T")[0];
  const locRef = ref(database, `locations/${today}`);

  get(locRef)
    .then((snap) => {
      if (snap.exists()) {
        setLocations(snap.val());
        console.log("One time location data:", snap.val());
      } else {
        setLocations({});
      }
    })
    .catch((error) => {
      console.error("Error fetching locations:", error);
    });
}, []);


    // Memoize the user IDs for the list display
    const userIds = useMemo(() => Object.keys(locations || {}), [locations]);

    // Memoize the coordinates for the selected user timeline
    const coords = useMemo(() => processCoords(locations, selectedUser), [locations, selectedUser]);
    
    // Function to open the route on Google Maps
    const getRoute = async (e) => {
        e.stopPropagation();
        showLoader();

        if (coords.length < 2) {
            console.error("Not enough points for a route.");
            hideLoader();
            return;
        }

        const s = coords.map((loc) => [loc.lat, loc.lng]);
        const origin = s[0];
        const destination = s[s.length - 1];
        
        // Create waypoint string: limit to first 20 waypoints to avoid URL length issues
        const waypoints = s
            .slice(1, -1)
            .slice(0, 20) // Limit waypoints for robust URL generation
            .map((p) => `${p[0]},${p[1]}`)
            .join("|");

        const link = `https://www.google.com/maps/dir/?api=1&origin=${origin[0]},${origin[1]}&destination=${destination[0]},${destination[1]}&waypoints=${waypoints}`;
        
        window.open(link, "_blank", "noopener,noreferrer");
        hideLoader();
    };

    const panelClasses = `
        bg-gray-50 border-r border-gray-200 w-full mx-auto p-4 overflow-y-auto h-full 
        font-sans text-sm text-gray-700
    `;

    return (
        <div className={panelClasses}>
            {/* Panel Header */}
            <div className="mb-6 border-b border-gray-200 pb-4">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2 m-0">
                    <span className="text-2xl">📍</span>
                    Live Location {selectedUser ? "Timeline" : "Tracker"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Real-time locations of active field associates.
                </p>
            </div>

            {/* Content Area */}
            {selectedUser ? (
                /* --- Timeline View --- */
                <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-4">
                        <h3 className="text-xl font-bold text-gray-800 m-0 mb-2 sm:mb-0">
                            Associate: {users[selectedUser]?.name || "—"}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {/* View Route Button */}
                            <button
                                className="
                                    px-4 py-1.5 text-sm font-semibold rounded-full transition-colors duration-150 shadow-sm
                                    bg-indigo-600 text-white hover:bg-indigo-700
                                "
                                onClick={getRoute}
                                disabled={coords.length < 2}
                            >
                                View Full Route ({coords.length} points)
                            </button>
                            
                            {/* Back Button */}
                            <button
                                className="
                                    px-4 py-1.5 text-sm font-semibold rounded-full transition-colors duration-150 shadow-sm
                                    bg-white border border-gray-300 text-gray-700 hover:bg-gray-100
                                "
                                onClick={() => setSelectedUser(null)}
                            >
                                ← Back
                            </button>
                        </div>
                    </div>
                    
                    {/* Location Timeline List */}
                    <div className="space-y-3">
                        {coords.map((row, index) => (
                            <div
                                key={index}
                                className="flex items-center justify-between bg-white rounded-xl shadow-md p-4 transition-shadow hover:shadow-lg border border-gray-100"
                            >
                                <div className="flex items-center gap-4">
                                    {/* Index Circle */}
                                    <div
                                        className="w-8 h-8 rounded-full bg-blue-500 text-white flex justify-center items-center text-sm font-bold shrink-0"
                                    >
                                        {index + 1}
                                    </div>

                                    <div>
                                        <h4 className="text-sm font-semibold text-gray-800 m-0">
                                            {row.lat}, {row.lng}
                                        </h4>
                                        <p className="text-xs text-gray-500 m-0 mt-0.5">
                                            Time: {row.timestamp}
                                        </p>
                                    </div>
                                </div>

                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="
                                        px-3 py-1 text-xs font-medium rounded-full transition-colors duration-200 
                                        bg-green-500 text-white hover:bg-green-600 shrink-0 shadow-sm
                                    "
                                >
                                    View Map
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                /* --- Tracker List View (Default) --- */
                <div className="space-y-4">
                    {userIds.length === 0 && (
                        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 shadow-sm">
                            <div className="text-5xl mb-4 text-gray-400">👀</div>
                            <h3 className="m-0 text-lg font-semibold text-gray-700">
                                No Active Associates
                            </h3>
                            <p className="m-0 text-sm text-gray-500">
                                Live locations will appear here when associates are active in the field.
                            </p>
                        </div>
                    )}

                    {/* User Cards */}
                    {userIds.map((uid) => {
                        const userData = locations[uid];
                        if (!userData) return null;
                        if(users[uid]?.role==="admin"&&role!=='admin') return null;
                        const lastEntry = Object.values(userData).slice(-1)[0];
                        const userName = users[uid]?.name || "—";

                        
                        const lastSeen = new Date(lastEntry.timestamp).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                        });
                        
                        const isSelected = selectedUser === uid;

                        return (
                            <div
                                key={uid}
                                className={`
                                    p-4 rounded-xl shadow-lg border transition-all duration-200 ease-in-out cursor-pointer
                                    ${isSelected 
                                        ? 'bg-blue-50 border-blue-500 shadow-xl' 
                                        : 'bg-white border-gray-200 hover:shadow-xl hover:border-blue-300'
                                    }
                                `}
                                onClick={() => setSelectedUser(uid)}
                            >
                                <div className="flex sm:flex-row justify-between items-center gap-3">
                                    {/* User Name and Status */}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-gray-800 truncate m-0">
                                            {userName}
                                        </h3>
                                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full mt-1 inline-block">
                                            Last seen: {lastSeen}
                                        </span>
                                    </div>

                                    {/* Action Button: View Timeline */}
                                    <button
                                        className="
                                            flex items-center space-x-1 px-3 py-1 text-sm font-semibold rounded-full transition-colors duration-150
                                            bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50
                                            shadow-md
                                        "
                                        onClick={(e) => {
                                            e.stopPropagation(); 
                                            setSelectedUser(uid);
                                        }}
                                    >
                                        <span>View Timeline</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default AdminMap;