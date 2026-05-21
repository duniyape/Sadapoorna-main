import React, { useCallback, useEffect, useState,useMemo } from "react";
import { getDatabase, ref ,get, query, orderByChild, equalTo, update } from "firebase/database";
import { Link, useNavigate } from "react-router-dom";
import { useLoader } from "../../loader/LoaderContext";
import debounce from "lodash.debounce";
import {useSmartPagination} from '../../api/useSmartPagination';
import Pagination from "../../api/Pagination";
// const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");

const database=getDatabase()

const CustomerList = ({user,role}) => {
  const ACCESS = ['admin','supervisor','stock keeper']
  const [customers, setCustomers] = useState([]);
   const navigate=useNavigate()
    const [list, setlist] = useState([]);
    const [users, setusers] = useState([]);
   const [filter, setfilter] = useState('');
    const [filterdate, setfilterdate] = useState({from:'',to:''});
    const [status, setstatus] = useState('Pending');
    const {showLoader, hideLoader } = useLoader();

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

  useEffect(() => {
    const fetchCustomers = async() => {
      showLoader()
    const db = getDatabase();
    let customerRef = ref(db, "customers");
    if(!ACCESS.includes(role)){
      customerRef= query(customerRef, orderByChild('createdBy'), equalTo(user));
    }
    await get(customerRef).then((snapshot) => {
      const data = snapshot.val();
      if (data) {
        const formatted = Object.entries(data).map(([id, val]) => ({
          id,
          ...val,
        }));
        if(ACCESS.includes(role)){
          setCustomers(formatted);
        }else{
          let associate_email=users.find(item=>item.uid === user)?.email
          setCustomers(formatted.filter(item=>item.createdBy === user||item.createdBy === associate_email));
        }
      }else{
        setCustomers([]);
      }
      hideLoader()
    }).catch((error) => {
      console.error("Error fetching customers:", error);
      hideLoader()  
    }
    );
    };

    fetchCustomers();
  }, []);

  
    const [debouncedSearchText, setDebouncedSearchText] = useState('');
    const [searchText, setSearchText] = useState('');
  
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
 const [beats, setBeats] = useState([]);


  useEffect(() => {
    if(customers.length<1) return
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
    
      const searchFields = ['shop', 'contact', 'owner','id'];
    
      if (debouncedSearchText !== '') {
        const lowerSearch = debouncedSearchText.toLowerCase();
        filteredList = filteredList.filter(item =>
          searchFields.some(field => 
            item[field]?.toString().toLowerCase().includes(lowerSearch)
          )
        );
      }

      console.log(filteredList)
      setlist(filteredList);
    }, [filter, debouncedSearchText,filterdate,customers]);

    const tableHeaderStyle = {
  padding: '12px 15px',
  textAlign: 'left',
  fontWeight: '600',
  color: '#333',
  fontSize: '1em',
};
  useEffect(() => {
  const fetchBeats = async () => {
    try {
      const snapshot = await get(ref(database, "beats"));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const beatsArray = Object.values(data);
        setBeats(beatsArray);
      } else {
        setBeats([]);
      }
    } catch (error) {
      console.error("Error fetching beats:", error);
    }
  };
  if(role==='admin') fetchBeats();
}, []);

  const [pendingUpdates, setPendingUpdates] = useState({});
  const updateVisitDayLocal = (customerId, newBeatId) => {
  const beat = beats.find(b => b.beatId === newBeatId);
  if (!beat) return;

  const beatDay = beat.beatDay;
  // Update UI immediately
  setCustomers(prev =>
    prev.map(c =>
      c.id === customerId
        ? { ...c, beatID: newBeatId, visitWeekday: beatDay }
        : c
    )
  );

  // Store pending update
  setPendingUpdates(prev => ({
    ...prev,
    [customerId]: {
      beatID: newBeatId,
      visitWeekday: beatDay
    }
  }));
};

const saveAllUpdates = async () => {
  if (Object.keys(pendingUpdates).length === 0) {
    Swal.fire("No changes", "Nothing to update", "info");
    return;
  }

  const updates = {};
  showLoader();

  Object.entries(pendingUpdates).forEach(([customerId, data]) => {
    updates[`customers/${customerId}/beatID`] = data.beatID;
    updates[`customers/${customerId}/visitWeekday`] = data.visitWeekday;
  });

  try {
    // ✅ ONE SINGLE RTDB CALL
    await update(ref(database), updates);

    Swal.fire({
      icon: "success",
      title: "Updated",
      text: "All changes saved successfully",
      timer: 1500,
      showConfirmButton: false
    });

    setPendingUpdates({}); // clear buffer
  } catch (error) {
    console.error(error);

    Swal.fire({
      icon: "error",
      title: "Failed",
      text: "Could not save changes"
    });
  }finally{
    hideLoader();
  }
};


  // 1. Core State
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 100;
  const TOTAL_ITEMS = list.length;
  const MAX_PAGE_NUMBERS_TO_SHOW = 5;


  // 2. Smart Pagination Hook
  const { totalPages, pageNumbers } = useSmartPagination(
    TOTAL_ITEMS,
    ITEMS_PER_PAGE,
    currentPage,
    MAX_PAGE_NUMBERS_TO_SHOW
  );

  // 3. Data Slicing Logic (client-side pagination)
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return list.slice(startIndex, endIndex);
  }, [currentPage,list]);


  // 4. Handle Page Change
  const handlePageChange = (page) => {
    if (typeof page === 'number' && page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // 5. Keyboard Navigation (Bonus feature for accessibility)
  useEffect(() => {
    const handleKeyDown = (e) => {
        if (e.key === 'ArrowLeft' && currentPage > 1) {
            handlePageChange(currentPage - 1);
        } else if (e.key === 'ArrowRight' && currentPage < totalPages) {
            handlePageChange(currentPage + 1);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, totalPages]);


const filteredbeats=filter?beats.filter(item=>item.area===filter):beats;


  return (
    <div style={{ padding: 10, margin: "auto",fontSize:14}}>
      <h2 style={{ textAlign: "center",margin:0 }}>Customer List</h2>
           {/* --- Filter Section --- */}
      <div className="flex flex-wrap gap-4 mb-2 p-4 bg-white rounded-lg shadow-md">
        
        {/* Associate Filter */}
        {ACCESS.includes(role) && (
          <div className="flex flex-col flex-1 min-w-[200px] sm:min-w-[280px]">
            <label className="font-bold mb-1 text-sm text-gray-700">
              Associates
            </label>
            <select
              name={filter}
              value={filter}
              onChange={(e) => setfilter(e.target.value)}
              className="p-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Associate</option>
              {users.length > 0 && users.map(item => (
                <option key={item.uid} value={item.uid}>{item.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Search Bar */}
        <div className="flex flex-col flex-2 min-w-[280px] self-end">
          <div className="flex items-center rounded-md border border-gray-300 bg-gray-50 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="p-2 flex-1 bg-transparent border-none outline-none text-sm"
              placeholder="Search..."
            />
            <i className='fa fa-magnifying-glass text-gray-500 p-2'/>
          </div>
        </div>
      </div>

       {/* {ACCESS.includes(role)&&<Link to="/dashboard" style={{ display: "block", marginBottom: 20 }}>View Associate Dashboard</Link>} */}
      <div style={{
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 10
}}>
  <header className="p-4 text-center sm:text-left">
        <p className="text-sm text-indigo-600 mt-1">
          {TOTAL_ITEMS} Results Found | Page {currentPage} of {totalPages}
        </p>
      </header>

 {role==='admin'&&<button
    onClick={() => Object.keys(pendingUpdates).length === 0?downloadExcel(list, users): saveAllUpdates()}
    style={{
      padding: "8px 16px",
      fontSize: 14,
      cursor: "pointer",
      backgroundColor: '#28a745',
      color: 'white',
      border: 'none',
      borderRadius: 4,
      marginLeft: 'auto',  
      display:'flex' 
    }}
  >
   {Object.keys(pendingUpdates).length > 0 ?<SaveAll className="mr-2" size={20} /> :<Download className="mr-2" size={20} />} {Object.keys(pendingUpdates).length > 0 ? "Save Changes" : " Download Excel"}
  </button>}
</div>

<div style={{overflowX:'auto', width:'100%'}}>

{paginatedData.length === 0 ? (
  <p>No Customers found.</p>
) : (
  <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10}}>
    <thead>
      <tr style={{ borderBottom: '2px solid #333', backgroundColor: '#f0f0f0' }}>
        {/* <th style={tableHeaderStyle}>S.No</th> */}
        <th style={tableHeaderStyle}>Shop</th>
        <th style={tableHeaderStyle}>Address</th>
        <th style={tableHeaderStyle}>Contact</th>
        {role==='admin'&&<th style={tableHeaderStyle}>Visit Day(Beat)</th>}
      </tr>
    </thead>
    <tbody>
      {/* Sorting the list by createdAt date in descending order */}
      {paginatedData.map((cust,index) => (
        <tr
          key={cust.id}
          // Highlight the row if a follow-up is needed
          style={{
            borderBottom: '1px solid #eee',
            backgroundColor: cust.followUp ? '#fff3f3' : '#ffffff', // Light red for follow-up
            transition: 'background-color 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = cust.followUp ? '#ffe5e5' : '#f5f5f5'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = cust.followUp ? '#fff3f3' : '#ffffff'}
        >
           <td  onClick={()=>navigate('/customer-profile/' + cust.id)} className="px-4 py-2 text-sm text-blue-500 cursor-pointer hover:underline">
              <p className="font-semibold truncate max-w-xs">{cust.shop || 'N/A'}</p>
              <p className="text-xs text-slate-500">{cust.owner || 'N/A'}</p>
          </td>
           <td className="px-4 py-2 text-xs text-gray-600 max-w-xs truncate">{cust.address || 'N/A'}</td>
           <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700">{cust.contact || 'N/A'}</td>
           {role==='admin'&&<td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700"> <div className="flex items-center gap-3 w-full md:w-auto">
              <select 
                className="bg-slate-50 border-none rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:bg-slate-100 transition-colors"
                value={cust.beatID || ""}
                onChange={(e) => updateVisitDayLocal(cust.id, e.target.value)}
              >
                <option value="" disabled>Choose Day</option>
                {filteredbeats.map(day => <option key={day.beatId} value={day.beatId}>{day.beatName}</option>)}
              </select>
            </div></td>}
        </tr>
      ))}
    </tbody>
  </table>
)}
</div>
      <Pagination 
        totalItems={TOTAL_ITEMS}
        itemsPerPage={ITEMS_PER_PAGE}
        currentPage={currentPage}
        totalPages={totalPages}
        pageNumbers={pageNumbers}
        onPageChange={handlePageChange}
        maxPagesToShow={MAX_PAGE_NUMBERS_TO_SHOW}
      />
      <div className="mt-8 text-xs text-gray-500 text-center">
        * Keyboard Navigation Enabled: Use <span className="font-semibold text-gray-700">Left</span> / <span className="font-semibold text-gray-700">Right</span> arrow keys to quickly switch pages.
      </div>
    </div>
  );
};

export default CustomerList;


import * as XLSX from "xlsx";
import { Download, SaveAll } from "lucide-react";
import Swal from "sweetalert2";

const downloadExcel = (data,users, fileName = "Customer_list") => {
  const formattedData = data
  .map((customer) => {
    return {
      associate:
        users.find((u) => u.uid === customer?.createdBy)?.name ||
        customer?.createdBy,
      shop: customer.shop || "-",
      owner: customer.owner || "-",
      CustomerID: customer.id || "-",
      contact: customer.contact || "-",
      createdAt: customer.createdAt
        ? new Date(customer.createdAt).toLocaleDateString("en-GB")
        : "-",
      address: customer.address || "-",
      city: customer.city || "-",
      state: customer.state || "-",
      pincode: customer.pincode || "-",
      location: customer.location?'yes':'no',
      lastVisit: customer.visit
        ? new Date(customer.visit).toLocaleDateString("en-GB")
        : "Not visited yet"
    };
  })
  .filter(Boolean); // to remove null rows
 console.log(formattedData);
  if (formattedData.length === 0) {
    console.error("No data available for Excel export.");
    console.log(data,users);
    return;
  }

  try {
    // Convert JS object array → worksheet
    const worksheet = XLSX.utils.json_to_sheet(formattedData);

    // Create a new workbook
    const workbook = XLSX.utils.book_new();
       const keys = Object.keys(data[0] || {});
    const columnWidths = keys.map((key) => {
      const maxLength = Math.max(
        key.length,
        ...data.map((row) => String(row[key] ?? "").length)
      );
      return { wch: maxLength + 2 }; // +2 for spacing
    });
    worksheet["!cols"] = columnWidths;

    // Append sheet
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

    // Generate and download Excel file
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  } catch (error) {
    console.error("Excel Download Error:", error);
  }
};
