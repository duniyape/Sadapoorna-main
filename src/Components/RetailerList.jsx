import React, { useState, useEffect, useCallback,useMemo } from 'react';
import debounce from 'lodash.debounce';
import { ref, onValue, get, remove, update, query, orderByChild, startAt, onChildChanged, onChildAdded, off,endAt,limitToFirst, limitToLast, equalTo, endBefore } from 'firebase/database';
import { database } from '../Database/firebase';
import { useNavigate } from 'react-router-dom';
import { useLoader } from '../loader/LoaderContext';
import DownloadPdf from './DownloadPdf';
import { pdf } from '@react-pdf/renderer';
import Swal from 'sweetalert2';
import Return_Download from './PDF/Return_Download';
import { updateStockMovement } from './operations/updateStockMovement';
import {useSmartPagination} from '../api/useSmartPagination';
import Pagination from '../api/Pagination';

const RetailerList = ({user,role}) => {

  const PAGE_SIZE = 50;
  // const RetailerList = ({ user, role }) => {
  const Access = role === 'admin';
  const navigate = useNavigate();
  const [retailers, setRetailers] = useState([]);
  const [list, setlist] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('');
  const [filterdate, setFilterDate] = useState({ from: '', to: '' });
  const [status, setStatus] = useState('Pending');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [lastKey, setLastKey] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [firstKey, setFirstKey] = useState(null); // For previous page
  const [hasPrev, setHasPrev] = useState(false);  // For previous page
  const { showLoader, hideLoader } = useLoader();

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearchText(searchText), 200);
    return () => clearTimeout(handler);
  }, [searchText]);

  // Fetch users once
  useEffect(() => {
    const fetchUsers = async () => {
      showLoader();
      try {
        const snapshot = await get(ref(database, 'users'));
        if (snapshot.exists()) {
          const allUsers = Object.values(snapshot.val());
          setUsers(allUsers.filter(item=>item.approved===true&&item.role!=='admin'));
        }
      } finally {
        hideLoader();
      }
    };
    fetchUsers();
  }, []);

  const fetchRetailers = async (reset = false) => {
  if (!hasMore && !reset) return;
  showLoader();
  try {
    let retailersRef = ref(database, 'retailers');
    // Default last 20 days + Pending/Confirmed
    if (status === 'Pending' || status === 'Confirmed'||status==='Cancelled') {
      retailersRef = query(ref(database, 'retailers'), orderByChild('status'), equalTo(status));
    }else{
          // Date filter
    retailersRef = query(ref(database, 'retailers'), orderByChild('billingdate'));
    if (filterdate.from && filterdate.to) {
      const from = new Date(filterdate.from).toISOString();
      const to = new Date(filterdate.to);
      to.setHours(23, 59, 59, 999)
      const toISOString = to.toISOString();
      if (lastKey && !reset) {
        retailersRef = query(retailersRef, startAt(lastKey), endAt(toISOString));
      } else {
        retailersRef = query(retailersRef, startAt(from), endAt(toISOString));
      }
    }else{
      // TO date → today end
      const to = new Date();
      to.setHours(23, 59, 59, 999);
      const toISOString = to.toISOString();

      // FROM date → 5 days ago start
      const from = new Date();
      from.setDate(from.getDate() - 4); // last 5 days INCLUDING today
      from.setHours(0, 0, 0, 0);
      const fromISOString = from.toISOString();

      // Firestore query
      retailersRef = query(
        retailersRef,
        startAt(fromISOString),
        endAt(toISOString)
      );
    }
    }

    // retailersRef = query(retailersRef, limitToFirst(PAGE_SIZE + 1));
    const snapshot = await get(retailersRef);
    if (snapshot.exists()) {
      let items = Object.values(snapshot.val());
      console.log('Fetched items:', items);

        // Pagination keys
      if (items.length > PAGE_SIZE) {
        setLastKey(items[items.length - 2]?.billingdate);
        setFirstKey(items[0]?.billingdate);
        setHasMore(true);
        setHasPrev(true);
      } else {
        setHasMore(false);
        setHasPrev(reset ? false : true);
      }

      // Access filtering
      if (!Access) {
        const userEmail = users.find(u => u.uid === user)?.email;
        items = items.filter(item => item.associate === user || item.associate === userEmail);
      }

      // Search filtering
      if (debouncedSearchText) {
        const lower = debouncedSearchText.toLowerCase();
        items = items.filter(item =>
          ['shop', 'contact', 'owner', 'invoiceNo', 'cid', 'id'].some(f =>
            item[f]?.toString().toLowerCase().includes(lower)
          )
        );
      }
      setlist(reset ? items : [...list, ...items]);
    } else if (reset) {
      setlist([]);
      setHasMore(false);
      setHasPrev(false);
    }
  } finally {
    hideLoader();
  }
};

useEffect(() => {
  // Reset pagination state
  setLastKey(null);
  setFirstKey(null);
  setHasMore(true);
  setHasPrev(false);

  // Fetch first page (latest items)
  fetchRetailers(true);
}, [users, status]);

  useEffect(() => {
    showLoader()
    let filteredList = [...list];
    console.log('Applying filters on list:', filteredList);

    if(filterdate.from&&filterdate.to){
      const fromDate = new Date(filterdate.from);
      const toDate = new Date(filterdate.to).setHours(23, 59, 59, 999);
      filteredList = filteredList.filter(item => {
        let billingDate = new Date(item.billingdate);
        if (status==="Pending"||status==='Cancelled') {
          billingDate = new Date(item.date);
        } 
        return billingDate >= fromDate && billingDate <= toDate;
      });
    }

    if (filter !== '') {
      const user_email=users.find(item=>item.uid===filter)?.email
      filteredList = filteredList.filter(item => item.associate === filter||item.associate===user_email);
    }
    
    
    if (status !== '') {
      filteredList = filteredList.filter(item => item.status === status);
    }
    const searchFields = ['shop', 'contact', 'owner', 'invoiceNo','cid','id'];
  
    if (debouncedSearchText !== '') {
      const lowerSearch = debouncedSearchText.toLowerCase();
      filteredList = filteredList.filter(item =>
        searchFields.some(field => 
          item[field]?.toString().toLowerCase().includes(lowerSearch)
        )
      );
    }
    if(status==='Pending'||status==='Cancelled'||status===''){
      filteredList = filteredList.sort((a, b) => new Date(b.date) - new Date(a.date));
    }else{
    const normalizeInvoice = (num) => {
      const parsed = parseInt(num);
      return parsed > 1700000000 ? parsed - 1700000000 : 100000000 + parsed;
    };
    filteredList = filteredList.sort((a, b) =>normalizeInvoice(b.invoiceNo || 0) - normalizeInvoice(a.invoiceNo || 0));
    }
    setRetailers(filteredList);
    hideLoader()  
  }, [filter,debouncedSearchText,list,filterdate]);
  
  const Cancelorder = async(retailer) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true, 
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, Cancel it!"
    }).then((result) => {
      if (result.isConfirmed) {
       (async () => {
        showLoader()
          try {
            !retailer.outlet && await updateStockMovement(retailer.items, "reverse", "cancel");
            console.log('cancel')
            const retailerRef = ref(database, `retailers/${retailer.id}`);
           await update(retailerRef, {status:"Cancelled"});
            Swal.fire({
          title: "Successful!",
          text: "Order has been Cancelled.",
          icon: "success"
        });
          } catch (error) {
            console.error('Error deleting:', error);
          }finally{
            hideLoader()
          }
        })();
      }
    }); 
   };
  const editorder = async(retailer) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true, 
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, Edit it!"
    }).then((result) => {
      if (result.isConfirmed) {
       (async () => {
        showLoader()
          try {
            navigate(`/${retailer.outlet?"edit-outlet-order":"edit_order"}/${retailer.id}`)
          } catch (error) {
            console.error('Error deleting:', error);
          }finally{
            hideLoader()
          }
        })();
      }
    }); 
   };
   
  const updateRetailer = async (retailer,status) => {
    showLoader()
    try {
      const retailerRef = ref(database, `retailers/${retailer.id}`);
      await update(retailerRef, {status,updated_by:user});
       Swal.fire({
          title: "Updated!",
          text: "Your order is Updated.",
          icon: "success"
        });
    } catch (error) {
      console.error("Error updating retailer:", error);
    }finally{
      hideLoader()
    }
  };

  const handleDownload = async (invoicedata) => {
    const blob = await pdf(invoicedata.status==="Returned"?<Return_Download data={invoicedata} />:<DownloadPdf data={invoicedata} type="sale" />).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // 1. Core State
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 10;
  const TOTAL_ITEMS = retailers.length;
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
    return retailers.slice(startIndex, endIndex);
  }, [currentPage,retailers]);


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

  

 return (
    <div className="mx-auto p-4 bg-gray-50 min-h-screen">
      <h2 className="text-3xl font-bold mb-2 text-gray-800">📋 Orders</h2>
      
      {/* --- Filter Section --- */}
      <div className="flex flex-wrap gap-4 mb-2 p-4 bg-white rounded-lg shadow-md">
        
        {/* Associate Filter */}
        {Access && (
          <div className="flex flex-col flex-1 min-w-[200px] sm:min-w-[280px]">
            <label className="font-bold mb-1 text-sm text-gray-700">
              Associates
            </label>
            <select
              name={filter}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="p-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Associate</option>
              {users.length > 0 && users.map(item => (
                <option key={item.uid} value={item.uid}>{item.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Date Filters (From Date & To Date) */}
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
                setFilterDate((prev) => ({
                  ...prev,
                  [e.target.name]: e.target.value,
                }))
              }
              className="p-2 border border-gray-300 rounded-md text-sm bg-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        ))}
        
        {/* Status Filter */}
        <div className="flex flex-col flex-1 min-w-[120px]">
          <label className="font-bold mb-1 text-sm text-gray-700">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="p-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select Status</option>
            {["Pending", "Confirmed", "Completed", 'Returned', "Cancelled"].map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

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
  
       <header className="p-4 text-center sm:text-left">
        <p className="text-sm text-indigo-600 mt-1">
          {TOTAL_ITEMS} Results Found | Page {currentPage} of {totalPages}
           {(filterdate.from&&filterdate.to&&status!=="Pending") && (
          <button 
            className='ml-5 bg-blue-500 hover:bg-blue-600 text-white font-medium py-1 px-3 rounded-full text-sm transition duration-150' 
            onClick={() =>(setHasMore(true), fetchRetailers(true))}
          >
           Apply Date Filter
          </button>
        )}
        </p>
      </header>

      {/* --- Order List --- */}
      {paginatedData.length === 0 ? (
        <div className="p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded-lg">
          <p className="font-medium">No orders found.</p>
        </div>
      ) : (
        paginatedData.map((retailer, idx) => (
          <div 
            key={idx} 
            className="flex flex-wrap border border-gray-200 rounded-xl p-4 mb-6 bg-white shadow-lg transition-shadow duration-300 hover:shadow-xl"
          >
            
            {/* Order Info Column */}
            <div className="flex-1 basis-full md:basis-1/4 min-w-[280px] p-2 md:border-r md:border-gray-100">
              {[
                { label: "Order No", res: retailer.id },
                { label: "Invoice", res: retailer.invoiceNo ? `INV/${retailer.invoiceNo}` : null },
                { label: "Ref Invoice", res: retailer.ref_invoice ? `INV/${retailer.ref_invoice}` : null },
                { label: "Customer ID", res: retailer.cid || retailer.contact },
                { label: "Shop", res: retailer.shop },
                { label: "Owner", res: retailer.owner },
                { label: "Phone", res: retailer.contact },
                { label: "Address", res: retailer.address },
                { label: "Order Date", res: new Date(retailer.date).toLocaleString('en-IN') },
                { label: "Billing Date", res: retailer?.billingdate ? new Date(retailer.billingdate).toLocaleString('en-IN') : "" },
                { label: "Remark", res: retailer.remark },
                { label: "Total Amount", res: <span className="text-green-600 font-semibold">{`${retailer.total}/-`}</span> },
                { label: "Received Amount", res: `${retailer.advance || 0}/-` },
                { label: "Balance Amount", res: <span className="text-red-600 font-semibold">{`${retailer.total - retailer.advance}/-`}</span> },
                { label: "Status", res: <span className={`font-bold ${
                    retailer.status === 'Pending' ? 'text-yellow-600' :
                    retailer.status === 'Confirmed' ? 'text-blue-600' :
                    retailer.status === 'Completed' ? 'text-green-600' :
                    retailer.status === 'Returned' ? 'text-purple-600' :
                    retailer.status === 'Cancelled' ? 'text-red-600' : 'text-gray-600'
                  }`}>{retailer.status}</span> 
                },
                { 
                  label: "Location", 
                  res: retailer.Location && (
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&destination=${retailer.Location.lat},${retailer.Location.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-700 transition duration-150"
                    >
                      <i className='fa fa-route mr-1'/> Map
                    </a>
                  )
                },
              ].map((item, index) => {
                if (!item.res) return null;
                return (
                  <div key={index} className="flex items-center text-sm mb-1">
                    <div className="font-bold w-32 min-w-32 text-gray-700">
                        {item.label}
                    </div>
                    <div className="ml-2 text-gray-600 wrap-break-words">
                      :
                      {item.label === "Customer ID" ? (
                        <span
                          onClick={() => navigate('/customer-profile/' + item.res)}
                          className='ml-1 text-blue-500 cursor-pointer hover:underline font-medium'
                        >
                          {item.res}
                        </span>
                      ) : (
                        <span className="ml-1">{item.res}</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 mt-4">
                
                {/* Cancel Button */}
                {(Access && retailer.status === "Pending" && (retailer.advance === 0 || retailer.advance === "")) && (
                  <button onClick={() => Cancelorder(retailer)} className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-full text-sm shadow-md transition duration-150">
                    <i className='fa fa-times mr-1'/> Cancel
                  </button>
                )}
                
                {/* Edit Button */}
                {(retailer.status === "Pending" && (retailer.advance === 0 || retailer.advance === "")) && (
                  <button onClick={() => editorder(retailer)} className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-full text-sm shadow-md transition duration-150">
                    <i className='fa fa-edit mr-1'/> Edit
                  </button>
                )}
                
                {/* Return Button */}
                {(Access &&!retailer.outlet && (retailer.status === "Confirmed" || retailer.status === "Completed")) && (
                  <button onClick={() => navigate(`/billing/return/${retailer.id}`)} className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white rounded-full text-sm shadow-md transition duration-150">
                    <i className='fa fa-undo mr-1'/> Return
                  </button>
                )}
                
                {/* Confirm Button */}
                {(Access && retailer.status === "Pending") && (
                  <button onClick={() => navigate(`/billing/sale/${retailer.id}`)} className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded-full text-sm shadow-md transition duration-150">
                    <i className='fa fa-check mr-1'/> Confirm
                  </button>
                )}
                
                {/* Complete Button */}
                {(Access && retailer.status === "Confirmed") && (
                  <button onClick={() => updateRetailer(retailer, 'Completed')} className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-full text-sm shadow-md transition duration-150">
                    <i className='fa fa-flag-checkered mr-1'/> Completed
                  </button>
                )}

                {/* Download Invoice Button */}
                {(retailer.status !== "Pending" && retailer.status !== "Cancelled") && (
                  <button
                    onClick={() => handleDownload(retailer)}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-sm shadow-md transition duration-150"
                  >
                    <i className='fa fa-download mr-1'/> Invoice
                  </button>
                )}
              </div>
            </div>
            
            {/* Order Details Table Column */}
            <div className="flex-1 basis-full md:basis-3/4 min-w-[280px] p-2 mt-4 md:mt-0">
              <div className="font-bold text-lg mb-2 text-gray-700">Order Details:</div>
              <div className="overflow-x-auto border border-gray-300 rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-200">
                    <tr>
                      {["S.No", "Description", "Package", "Bags", "Qty (Kg)", "Rate", "Amount"].map(header => (
                        <th key={header} className="p-3 text-left font-semibold text-gray-700 whitespace-nowrap">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {retailer.items && retailer.items.map((item, index) => (
                      item.description && (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="p-3 text-center">{index + 1}</td>
                          <td className="p-3">{item.description}</td>
                          <td className="p-3 text-center">{item.pkg}kg</td>
                          <td className="p-3 text-center">{item.bags}</td>
                          <td className="p-3 text-center">{item.qty}</td>
                          <td className="p-3 text-center">{item.rate}</td>
                          <td className="p-3 text-right font-medium text-green-600">{item.amount}/-</td>
                        </tr>
                      )
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))
      )}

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

export default RetailerList;