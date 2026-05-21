import React, { useCallback, useEffect, useState } from "react";
import { getDatabase, ref, query, orderByChild, equalTo, get, } from "firebase/database";
import { Link, useNavigate } from "react-router-dom";
import { useLoader } from "../../loader/LoaderContext";
import debounce from "lodash.debounce";
import Swal from "sweetalert2";
import axios from "axios";


const database=getDatabase()

const Due_Collection = ({user,role}) => {
    const ACCESS = ['admin','supervisor','team lead'].includes(role.toLowerCase())
    const [customers, setCustomers] = useState([]);
    const navigate=useNavigate()
    const [list, setlist] = useState([]);
    const [users, setusers] = useState([]);
    const [filter, setfilter] = useState('');
    const [filterdate, setfilterdate] = useState({from:'',to:''});
    const {showLoader, hideLoader } = useLoader();
    const [mapLink, setMapLink] = useState("");
    
       useEffect(() => {
          const fetchUsers = async () => {
            showLoader()
            try {
              const userRef = ref(database, 'users');
              const snapshot = await get(userRef);
              if (snapshot.exists()) {
                let associates=Object.values(snapshot.val())
                setusers(associates.filter(item=> item.approved && (user.role === 'admin' || item.role !== 'admin')).map(o=>({name:o.name,uid:o.uid})));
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
        (async () => {
        const db = getDatabase();
        let customerRef = ref(db, "customers");
        if(!ACCESS){
                customerRef= query(customerRef, orderByChild('createdBy'), equalTo(user));
            }
          const snapshot= await get(customerRef)
          if(snapshot.exists()){
            console.log("Customers fetched:", Object.values(snapshot.val()));
          // let filtered = []
          let data = Object.values(snapshot.val() || {}).filter(item => item.balance > 0);
          if (data) {
             data = Object.entries(data).map(([id, val]) => ({
              id,
              ...val,
            }));
            if(!ACCESS){
              let associate_email=users.find(item=>item.uid === user)?.email
              data=data.filter(item=>item.createdBy === user||item.createdBy === associate_email);
            }
          }else{
            data = [];
          }
           const fetchDueStatus = async () => {
            showLoader()
            // ✅ Create a new array with updated IsDue values
            const updatedList = await Promise.all(
              data.map(async (item) => {
                const ledgers = await Is7DayDue(item.id);
                return { ...item, ...ledgers };
              })
            );
            console.log("Updated List:", updatedList);
            setCustomers(updatedList);
            hideLoader()
          }
          if (data.length > 0) {
              fetchDueStatus(); // Call async function inside useEffect
            }
        } else {
          setCustomers([]);
        }
      }
      )();
      }, []);

const Is7DayDue = async (customerID) => {
  try {
    const db = getDatabase();
    const ledgerQuery = query(
      ref(db, "ledgers"),
      orderByChild("customer_id"),
      equalTo(customerID)
    );

    const snapshot = await get(ledgerQuery);
    if (!snapshot.exists()) return [];

    const entries = Object.values(snapshot.val());
    const today = new Date();

    let transactions = [];
    let drBills = [];
    let totalPayment = 0;

    // Step 1: Collect DR bills and total payments
    for (let entry of entries) {
      let entryDate = new Date(entry.date);
      if (isNaN(entryDate.getTime())) continue;

      for (let dr of entry?.dr || []) {
        if (dr.ledger === "A3") {
          const amt = parseFloat(dr.amt || 0);
          if (amt > 0) {
            drBills.push({
              date: entryDate,
              remaining: amt,
            });

            transactions.push({
              date: entryDate,
              particular: dr.particular || "Sale",
              dr_amt: amt,
              cr_amt: 0,
            });
          }
        }
      }

      for (let cr of entry?.cr || []) {
        if (cr.ledger === "A3") {
          const amt = parseFloat(cr.amt || 0);
          if (amt > 0) {
            totalPayment += amt;

            transactions.push({
              date: entryDate,
              particular: cr.particular || "Payment",
              dr_amt: 0,
              cr_amt: amt,
            });
          }
        }
      }
    }

    // Step 2: Sort DR bills by date (FIFO)
    drBills.sort((a, b) => a.date - b.date);

    // Step 3: Adjust payments FIFO
    let paymentLeft = totalPayment;

    for (let bill of drBills) {
      if (paymentLeft <= 0) break;

      if (paymentLeft >= bill.remaining) {
        paymentLeft -= bill.remaining;
        bill.remaining = 0;
      } else {
        bill.remaining -= paymentLeft;
        paymentLeft = 0;
      }
    }

    // Step 4: Find oldest unpaid bill
    let oldestUnpaid = drBills.find(bill => bill.remaining > 0);

    let outstanding = drBills.reduce((sum, b) => sum + b.remaining, 0);
    let dpd = 0;
    let isdue = false;

    if (oldestUnpaid) {
      dpd = Math.floor((today - oldestUnpaid.date) / (1000 * 60 * 60 * 24));
      isdue = dpd > 7;
    }

    return {IsDue:isdue, DPD:dpd, outstanding,};

  } catch (error) {
    console.error("Error checking due:", error);
    return [];
  }
};
      
        const [debouncedSearchText, setDebouncedSearchText] = useState('');
        const [searchText, setSearchText] = useState('');
   const isMobileOrTablet = window.innerWidth <= 1024; // mobile + tablets
   
        // debounce function for search input
        const debounceSearch = useCallback(
          debounce((text) => {
            setDebouncedSearchText(text);
          }, 500), // 500ms delay
          []
        );
      
        // whenever searchText changes, call debounce
        useEffect(() => {
          debounceSearch(searchText);
        }, [searchText, debounceSearch]);
    
      useEffect(() => {

        if(customers.length<1) return;
          let filteredList = [...customers];
        
          if (filterdate.from !== '' && filterdate.to !== '') {
              const fromDate = new Date(filterdate.from);
              const toDate = new Date(filterdate.to);
    
              // Set full-day time range
              fromDate.setHours(0, 0, 0, 0);
              toDate.setHours(23, 59, 59, 999);
    
              filteredList = filteredList.filter(item => {
                const createdAtDate = new Date(item.createdAt);
                return createdAtDate >= fromDate && createdAtDate <= toDate;
              });
            }
    
      
          if (filter !== '') {
            const user_email=users.find(item=>item.uid===filter)?.email
            filteredList = filteredList.filter(item => item.createdBy === filter||item.createdBy===user_email);
          }
        
        //   if (status !== '') {
        //     filteredList = filteredList.filter(item => item.status === status);
        //   }
        
          const searchFields = ['shop', 'contact', 'owner'];
        
          if (debouncedSearchText !== '') {
            const lowerSearch = debouncedSearchText.toLowerCase();
            filteredList = filteredList.filter(item =>
              searchFields.some(field => 
                item[field]?.toString().toLowerCase().includes(lowerSearch)
              )
            );
          }
          setlist(filteredList)
          // if (filter && role === "admin" && isMobileOrTablet) {
          //     fetchLocation(filteredList);
          //   }else{
          //     console.log('mobile')
          //   }
        }, [filter, debouncedSearchText,filterdate,customers]);

  const getRoute = async(lats,filtered) => {
    showLoader()
 try {
  const res= await axios.post("https://sadapoorna.in/api/get_directions",{'lat-long':lats})
  console.log(res,res.data?.maps_url)
  setMapLink(res.data?.maps_url);
  const trimmedOrder = res.data?.route_order.slice(1, -1)
  // console.log(trimmedOrder,filtered)
  const reordered = trimmedOrder.map(index => filtered[index-1]);
// console.log(reordered)
setlist(reordered)
 } catch (error) {
  console.log(error)
 }finally{
 hideLoader()
 }
  };


 const fetchLocation = async (list) => {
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
   const filtered=list.filter(item=>item.location)
  const locations =filtered.map(o => [o?.location?.lat, o?.location?.lng]);
  if(locations.length===0) return Swal.fire({
            title: "Error!",
            text: "No customer Found.",
            icon: "error",
            timer: 2000,
          });

  try {
    showLoader();
    const position = await getCurrentPosition();
    const { latitude, longitude } = position.coords;
    

    // setLocation({ lat: latitude, lng: longitude });

    const current = [[latitude, longitude], ...locations];
    getRoute(current,filtered);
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


      
  // Calculate total balance
 const totalDue = list.reduce((acc, item) => acc + (parseFloat(item.balance) || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-10 font-sans text-sm">
      {/* Header Navigation */}
      <Link to="/" className="block no-underline">
        <div className="bg-[#249CA2] h-12 w-full flex items-center text-white px-5 shadow-sm hover:brightness-105 transition-all">
          <i className="fa-solid fa-arrow-left mr-3 text-xs" />
          <span className="font-bold uppercase tracking-wider text-xs">Back</span>
        </div>
      </Link>

      <div className="max-w-7xl mx-auto px-1 md:px-3 mt-6">
        {/* Title and Summary Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="text-center md:text-left">
            <h2 className="text-xl font-extrabold text-slate-800 leading-none m-0">DUE COLLECTION LIST</h2>
            <p className="text-slate-500 mt-1">Manage and track pending collections</p>
          </div>
          
          <div className="flex gap-2 justify-center">
            <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-center min-w-[120px]">
              <p className="text-[10px] uppercase font-bold text-slate-400 leading-none mb-1">Customers</p>
              <p className="font-bold text-slate-800">{list.length}</p>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-center min-w-[140px]">
              <p className="text-[10px] uppercase font-bold text-slate-400 leading-none mb-1">Total Due</p>
              <p className="font-bold text-red-600">₹{totalDue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap items-center gap-3">
          
          {/* Associate Dropdown */}
          {ACCESS && (
            <div className="w-full md:w-56">
              <select
                value={filter}
                onChange={(e) => setfilter(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:border-[#249CA2] transition-all"
              >
                <option value="">Select Associate</option>
                {users.map(item => (
                  <option key={item.uid} value={item.uid}>{item.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Conditional Action Buttons */}
         {mapLink && (
          // <div className="flex gap-2 animate-in fade-in zoom-in duration-200">
          //   <a
          //     href={mapLink}
          //     target="_blank"
          //     rel="noopener noreferrer"
          //     className="flex items-center gap-2 bg-[#249CA2] text-white px-3 py-2 rounded-md font-semibold hover:bg-[#1e8388] transition-all active:scale-95 shadow-sm"
          //   >
          //     <i className="fa-solid fa-location-dot text-xs" />
          //     Map View
          //   </a>
          // </div>
          <div className="flex gap-2 animate-in fade-in zoom-in duration-200">
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.open(mapLink, "_blank", "noopener,noreferrer");
              }}
              className="flex items-center gap-2 bg-[#249CA2] text-white px-3 py-2 rounded-md font-semibold hover:bg-[#1e8388] transition-all active:scale-95 shadow-sm"
            >
              <i className="fa-solid fa-location-dot text-xs" />
              Open in Google Maps
            </button>
          </div>
        )}


          {/* Search Field */}
          <div className="grow flex items-center bg-slate-100 rounded-md px-3 border border-transparent focus-within:border-[#249CA2] focus-within:bg-white transition-all">
            <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="p-2 w-full bg-transparent outline-none"
              placeholder="Quick search..."
            />
          </div>
        </div>

        {/* Table List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-3 text-xs font-bold text-slate-500 uppercase w-12">#</th>
                  <th className="p-3 text-xs font-bold text-slate-500 uppercase">Shop / Owner</th>
                  <th className="p-3 text-xs font-bold text-slate-500 uppercase text-center">DPD</th>
                  <th className="p-3 text-xs font-bold text-slate-500 uppercase">Balance</th>
                  <th className="p-3 text-xs font-bold text-slate-500 uppercase">Contact & Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {list.length > 0 ? (
                  list.map((item, index) => (
                    <tr key={item.id} className={`transition-all duration-200 ease-in-out ${
                          item.DPD > 30
                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                            : item.DPD > 7
                            ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-teal-50'
                        }`}
                      >
                      {/* <tr key={item.id} className={`hover:bg-teal-50/30 transition-colors  ${item.DPD > 7 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'}`}> */}
                      <td className="p-3 text-slate-400 font-medium">{index + 1}</td>
                      <td className="p-3 cursor-pointer" onClick={() => navigate('/customer-profile/' + item.id)}>
                        <p className="font-bold text-slate-800 group-hover:text-[#249CA2]">{item.shop || 'N/A'}</p>
                        <p className="text-xs text-slate-500">{item.owner}</p>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold }`}>
                          {item.DPD || 0}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-slate-700 whitespace-nowrap">₹ {parseFloat(item.balance).toFixed(2)}</td>
                      <td className="p-3">
                        <p className="text-xs text-[#249CA2] font-bold mb-0.5 leading-none">
                          <i className="fa-solid fa-phone-flip text-[10px] mr-1" /> {item.contact}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">{item.address}</p>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="p-10 text-center text-slate-400 italic">No matching records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Due_Collection