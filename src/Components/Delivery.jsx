import React, { useState, useEffect, useCallback } from 'react';
import debounce from 'lodash.debounce';
import { ref,  get, push, update, child , set, orderByChild, startAt, query, onChildAdded, onChildChanged, off, endAt } from 'firebase/database';
import { database } from '../Database/firebase';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';
import DownloadPdf from './DownloadPdf';
import { pdf } from '@react-pdf/renderer';
import Swal from 'sweetalert2';
import { useLoader } from '../loader/LoaderContext';
import { hasAccess } from "../Components/admin/utils/checkAccess.jsx";

const Delivery = ({user,role,name}) => {
  const navigate=useNavigate()
  const [retailers, setRetailers] = useState([]);
  const [list, setlist] = useState([]);
  const [users, setusers] = useState([]);
  const [filter, setfilter] = useState([]);
  const [filterdate, setfilterdate] = useState({from:'',to:''});
  const [status, setstatus] = useState('Pending');
  const [show, setshow] = useState(false);
  const {showLoader, hideLoader } = useLoader();
  const [consolidated, setconsolidated] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
// filter should be an array: const [filter, setfilter] = useState([]);

const toggleUser = (uid) => {
  setfilter(prev => 
    prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
  );
};

   useEffect(() => {
    const fetchUsers = async () => {
      showLoader()
      try {
        const userRef = ref(database, 'users');
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          let associates=Object.values(snapshot.val())
          setusers(associates.filter(item=>item.approved===true&&item.role!=='admin'));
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
  const now = new Date();
  let { from, to } = filterdate||{};

 if (!from && !to) {
  from = new Date(now.getFullYear(), now.getMonth(), 1); // 1st day of current month
  to = new Date(); // today
} else {
  from = from ? new Date(from) : new Date(now.getFullYear(), now.getMonth(), 1);
  to = to ? new Date(to) : new Date();
}
  // Set full day range
  from.setHours(0, 0, 0, 0);
  to.setHours(23, 59, 59, 999);

  const retailersQuery = query(
    ref(database, "retailers"),
    orderByChild("date"), // must be ISO string in DB
    startAt(from.toISOString()),
    endAt(to.toISOString())
  );
       let items = [];
     // When new record appears
     const addListener = onChildAdded(retailersQuery, (snap) => {
       const item = snap.val();
       if (!item) return;
       items.push(item);
       setlist([...items]);
     });
   
     // When existing record changes
     const changeListener = onChildChanged(retailersQuery, (snap) => {
     const changed = snap.val();
       const index = items.findIndex(i => i.id === changed.id);
       if (index !== -1) {
         items[index] = changed;
         setlist([...items]);
       }
   });
   
   
     return () => {
       off(retailersQuery);
     };
  }, [users]);

  const ApplyedFilter = () => {
      const now = new Date();
  let { from, to } = filterdate||{};

 if (!from && !to) {
  from = new Date(now.getFullYear(), now.getMonth(), 1); // 1st day of current month
  to = new Date(); // today
} else {
  from = from ? new Date(from) : new Date(now.getFullYear(), now.getMonth(), 1);
  to = to ? new Date(to) : new Date();
}
  // Set full day range
  from.setHours(0, 0, 0, 0);
  to.setHours(23, 59, 59, 999);

  const retailersQuery = query(
    ref(database, "retailers"),
    orderByChild("date"), // must be ISO string in DB
    startAt(from.toISOString()),
    endAt(to.toISOString())
  );

  get(retailersQuery).then(snapshot => {
    if (snapshot.exists()) {
      const data = snapshot.val();
      const items = Object.values(data);
      setlist(items);
    } else {
      setlist([]);
    }
  }).catch(error => {
    console.error("Error fetching retailers:", error);
  });
  }


 

  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [searchText, setSearchText] = useState('');

  // debounce function for search input
  const debounceSearch = useCallback(
    debounce((text) => {
      setDebouncedSearchText(text);
    }, 200), // 500ms delay
    []
  );

  // whenever searchText changes, call debounce
  useEffect(() => {
    debounceSearch(searchText);
  }, [searchText, debounceSearch]);


    useEffect(() => {
      showLoader()
      let filteredList = [...list];
       if (filterdate.from !== '' && filterdate.to !== '') {
            const fromDate = new Date(filterdate.from);
            const toDate = new Date(filterdate.to);
  
            // Set full-day time range
            fromDate.setHours(0, 0, 0, 0);
            toDate.setHours(23, 59, 59, 999);
  
            filteredList = filteredList.filter(item => {
              const createdAtDate = (status!=='Pending'&&status!=='Cancelled')?new Date(item.billingdate):new Date(item.date);
              return createdAtDate >= fromDate && createdAtDate <= toDate;
            });
          }
    
  
      // if (filter !== '') {
      //   const user_email=users.find(item=>item.uid===filter)?.email
      //   filteredList = filteredList.filter(item => item.associate === filter||item.associate===user_email);
      // }
      if (filter?.length > 0) {
        // Create a Set containing both UIDs and Emails for instant lookup
        const lookupSet = new Set([
          ...filter
        ]);

        filteredList = filteredList.filter(item => lookupSet.has(item.associate));
      }
    
      if (status !== '') {
        filteredList = filteredList.filter(item => item.status === status);
      }
    
      const searchFields = ['shop', 'contact', 'owner', 'invoiceNo'];
    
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
      }else if(status==='Confirmed'||status==='Completed'||status==='Returned'){
      const normalizeInvoice = (num) => {
        const parsed = parseInt(num);
        return parsed > 1700000000 ? parsed - 1700000000 : 100000000 + parsed;
      };
      filteredList = filteredList.sort((a, b) =>normalizeInvoice(b.invoiceNo || 0) - normalizeInvoice(a.invoiceNo || 0));
      }
      hideLoader()
      console.log(filteredList)
      setRetailers(filteredList);
    }, [filter, status, debouncedSearchText, list,filterdate]);

    const aggregateProducts = async (filteredList) => {
              let VehicleInventory = {};
              try{
                  if(status==='Pending'){
                  const userRef = ref(database, 'fleet_management/Inventory/-Ofe0CF76oT3Uu6IDxyn');
                  const snapshot = await get(userRef);
                  if (snapshot.exists()) {
                      console.log("Fetched Inventory:", snapshot.val());
                      VehicleInventory = snapshot.val();
                  }}
              }catch(err){
                console.error("Error aggregating products:", err);
              }
          
              const result = Object.values(
                filteredList.flatMap(item => item.items).reduce((acc, item) => {
                  if (!item.product_id || !item.pkg) return acc;
                  const key = `${item.product_id}_${item.pkg}`;
      
                  if (!acc[key]) {
                    acc[key] = {
                      product_id: item.product_id,
                      description: item.description,
                      pkg: item.pkg,
                      bags: Number(item.bags || 0) ,
                      qty: Number(item.qty || 0),
                      amount: Number(item.amount || 0)
                    };
                  } else {
                    acc[key].bags += Number(item.bags  || 0);
                    acc[key].qty += Number(item.qty || 0);
                    acc[key].amount += Number(item.amount || 0);
                  }
                  return acc;
                }, {})
              );
          const finalResult=result.map(item=>{
            const vehicleStock = VehicleInventory?.[item.product_id]?.[`${item.pkg}kg`]?.quantity || 0;
            return {
              ...item,
              vehicleStock 
            }
          })
          setconsolidated(finalResult)
          setshow(true);
        }


  const updateRetailer = async (retailer,status) => {
    showLoader()
    try {
      const updates = {};
      const assignto = '-Ofe0CF76oT3Uu6IDxyn';
      const newPostKey = push(child(ref(database), 'fleet_management/logs/-Ofe0CF76oT3Uu6IDxyn')).key;
      const items = [];
      

        for (const item of retailer.items) {
          const variant = item.pkg + "kg";
          const vehicleSnap = await get(ref(database, `fleet_management/Inventory/${assignto}/${item.product_id}/${variant}`));
          const currentVehicleQty = vehicleSnap.exists() ? vehicleSnap.val().quantity : 0;
          updates[`fleet_management/Inventory/${assignto}/${item.product_id}/${variant}`] = {
            name: item.description,
            quantity: currentVehicleQty - item.bags,
          };
          items.push({
            productId: item.product_id,
            name: item.description,
            quantity: Number(item.bags),
            variant: variant,
          });
        }
         const payload={
              items,
              id: newPostKey,
              created_at: new Date().toISOString(),
              user,
              createdby:name, 
              AssignTo: assignto,
              remark:"Delivered",
          }
        updates[`fleet_management/logs/${assignto}/${newPostKey}`] = payload

      updates[`retailers/${retailer.id}/status`] = status;
      updates[`retailers/${retailer.id}/updated_by`] = user;
      await update(ref(database), updates);
       Swal.fire({
          title: "Updated!",
          text: "Your order is Updated.",
          icon: "success",
          timer:1000
        });
    } catch (error) {
      console.error("Error updating retailer:", error);
    }finally{
      hideLoader()
    }
  };

  const handleDownload = async (invoicedata) => {
    const blob = await pdf(<DownloadPdf data={invoicedata} type='sale' />).toBlob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice.pdf`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const sendBillRequest=(order)=> {
  const notifRef = ref(database, "notifications/admin"); // overwrite old
  set(notifRef, {
    type: "BillRequest",
    orderId:order.id,
    message: `New bill request for ${order.shop} (${order.owner})`,
    createdAt: Date.now()
  });
  Swal.fire({
          title: "Notification!",
          text: "Notification Sent.",
          icon: "success",
          timer: 2000,
        });
}
 if(show) return <ProductList products={consolidated} back={setshow}/> 

  

else return (
    <div className='text-sm' style={styles.container}>
      <h2>Delivery</h2>
      <div style={{display: 'flex', flexWrap: 'wrap',gap:10,margin:'10px 0'}}>
    
      <div className="relative flex-1 min-w-[280px]">
  {/* Trigger Button */}
  <button
    type="button"
    onClick={() => setIsOpen(!isOpen)}
    className="flex w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
  >
    <span className="truncate">
      {filter.length === 0 
        ? "Select Associates" 
        : `${filter.length} Associate${filter.length > 1 ? 's' : ''} Selected`}
    </span>
    <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'} ml-2 text-xs text-gray-400`} />
  </button>

  {/* Pop-up Menu */}
  {isOpen && (
    <>
      {/* Invisible backdrop to close when clicking outside */}
      <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
      
      <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg ring-1 ring-black ring-opacity-5">
        <div className="max-h-60 overflow-y-auto py-1">
          {/* Header / Clear Action */}
          <div className="flex items-center justify-between border-bottom px-3 py-2 bg-gray-50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Users</span>
            <button 
              onClick={() => setfilter([])}
              className="text-[11px] font-medium text-blue-600 hover:text-blue-800"
            >
              Clear All
            </button>
          </div>

          {/* User List */}
          {users.map((item) => (
            <label
              key={item.uid}
              className="flex cursor-pointer items-center px-3 py-2 transition-colors hover:bg-blue-50"
            >
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                checked={filter.includes(item.uid)}
                onChange={() => toggleUser(item.uid)}
              />
              <span className="ml-3 text-sm text-gray-700">{item.name}</span>
            </label>
          ))}
          
          {users.length === 0 && (
            <div className="px-3 py-2 text-sm text-gray-500 italic">No associates found</div>
          )}
        </div>
      </div>
    </>
  )}
</div>
           {[
            { label: 'From Date', name: 'from',type: 'date' },
            { label: 'To Date', name: 'to',type: 'date'}
         ].map((field,i)=>(<div
          key={i}
          style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            // marginBottom: '10px',
            minWidth: '120px',
            // marginRight: '10px'
          }}
        >
          {/* <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            {field.label}
          </label> */}
          <input
              required
              type={field.type || 'text'}
              name={field.name} // ✅ Add this
              value={filterdate[field.name] || ''}
              onChange={(e) =>
                setfilterdate((prev) => ({
                  ...prev,
                  [e.target.name]: e.target.value,
                }))
              }
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: '#fff',
              }}
            />

            </div>))}

  {(hasAccess(role, ['admin','supervisor','team lead','stock keeper']))&&<>
            <div style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',
            minWidth: '120px',
          }}>
             {/* <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            Status
          </label> */}
            <select
              value={status}
              onChange={(e)=>setstatus(e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">Select Status</option>
              {["Pending","Confirmed","Completed","Returned"].map(item=>(<option key={item} value={item}>{item}</option>))}
            </select>
          </div></>}
           {(filterdate.from&&filterdate.to)&& <button onClick={ApplyedFilter}
            style={{
              flex: '1 1 8%',
              padding: '2px 5px',
              backgroundColor: '#007BFF',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >Apply Filter
          </button>}

          
      <div style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',  
            fontSize:14,
            minWidth: '280px', }}>  
            <div style={{borderRadius:4 ,display:'flex',alignItems:"center",outline: "0.1px solid #858585"}}>
            <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ padding: '8px', flex: 1, background: '#eeee', border: 'none', outline: 'none' }}
            placeholder="Search..."
          />
          <i style={{padding:"0 10px"}} className='fa fa-magnifying-glass'/>
        </div>

       
          {/* <button
            onClick={() => {setfilterdate({from:'',to:''});setstatus('');setfilter([]);setSearchText('')}}
            style={{
              padding: '6px 12px',  
              backgroundColor: 'red',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >Reset Filter
          </button> */}
        
          </div>
          </div>

          <div style={{display:'flex',alignItems:"center"}}>
        <p style={{margin:'10px 0'}}>No of Orders : {retailers.length}</p>
     
       <button
            onClick={() =>aggregateProducts(retailers)}
            style={{
              padding: '6px 12px',
              backgroundColor: '#007BFF',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              margin:10
            }}
          >View for Packing
          </button></div>
         
      {retailers.length === 0 ? (
        <p>No orders found.</p>
      ) : (
       retailers.map((retailer,idx) => (
                <div key={idx} style={styles.card}>
                  <div style={{flex:"1 1 25%",minWidth:280}}>
                   { [
                    {label:"Order No",res:retailer.id},   
                    { 
                      label: "Invoice", 
                      res: retailer.invoiceNo ? `INV/${retailer.invoiceNo}` : null 
                    },
                    { 
                      label: "Ref Invoice", 
                      res: retailer.ref_invoice ? `INV/${retailer.ref_invoice}` : null 
                    },

                    {label:"Customer ID",res:retailer.cid||retailer.contact},
                    {label:"Shop",res:retailer.shop},
                    {label:"Owner",res:retailer.owner},
                    {label:"Phone",res:retailer.contact},
                    {label:"Address",res:retailer.address},
                    {label:"Order Date",res:moment(retailer.date).format("DD/MM/YY")},
                    {
                      label: "Billing Date",
                      res: retailer?.billingdate ? moment(retailer.billingdate).format("DD/MM/YY") : ""
                    },
                    {label:"Remark",res:retailer.remark},
                    {label:"Total Amount",res:`${retailer.total}/-`},
                    {label:"Recieved Amount",res:`${retailer.advance||0}/-`},
                    {label:"Balance Amount",res:`${retailer.total-retailer.advance}/-`},
                    {label:"Status",res:retailer.status},
                    {label:"Location",res:(retailer.Location&&<>
                    <a href= {`https://www.google.com/maps/dir/?api=1&destination=${retailer.Location.lat},${retailer.Location.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                      <i className='fa fa-route'/> Map
                      </a>
                      </>)},
                    // {label:"Location",res:(<><button onClick={()=>{setLocation(retailer?.Location || null),setshowmap(true)}} style={{padding:"3px 10px",borderRadius:15,cursor:"pointer"}}><i className="fa fa-location" /> Map</button></>),},
                   ].map((item,index)=>{
                    if (!item.res) return null;              
                    // if (item.label==='Ref Invoice'&&!item.res) return null;              
                    return (
                      <div key={index} style={{display:'flex',alignItems:'center'}}>
                        <div style={styles.info}><strong>{item.label}</strong> </div>
                        <div>:{item.label === "Customer ID" ? (
                        <span
                          onClick={() => navigate('/customer-profile/' + item.res)}
                          style={{marginLeft: 4 }}
                          className=' text-blue-500 cursor-pointer hover:underline'
                        >
                          {item.res}
                        </span>
                      ) : (
                        <span style={{ marginLeft: 4 }}>{item.res}</span>
                      )}</div>
                      </div>)})  
                  }
            <div style={{display:'flex',margin:"15px 0",flexWrap:"wrap"}}>
            {/* {((user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"||user ==='PY9LAOKTdycFyjEEKdR3KB1sXxb2')&&retailer.status!=="Completed")&&<button onClick={() => deleteRetailer(retailer.id)} style={{padding:"5px 15px",margin:"0 5px",background:"red",borderRadius:15,color:'white',border:'none'}}> X Remove</button>} */}
            {/* {(ADMIN_UIDS.includes(user)&&retailer.status==="Pending")&&<button onClick={() => navigate(`/billing/${retailer.id}`)} style={{padding:"5px 15px",margin:"0 5px",background:"green",borderRadius:15,color:'white',border:'none'}}> Confirm</button>} */}
            {/* {(hasAccess(role, ['admin','supervisor'])&&retailer.status==="Pending")&&<button onClick={() => sendBillRequest(retailer)} style={{padding:"5px 15px",margin:"0 5px",background:"#4596c8",borderRadius:15,color:'white',border:'none'}}> 🔔 Notification</button>} */}
            {(hasAccess(role, ['admin','supervisor','stock keeper'])&&retailer.status==="Confirmed")&&<button onClick={() => updateRetailer(retailer,'Completed')} style={{padding:"5px 15px",margin:"0 5px",background:"#4596c8",borderRadius:15,color:'white',border:'none'}}>Mark As Delivered</button>}
            {retailer.status!=="Pending"&&<button
            onClick={() => handleDownload(retailer)}
            style={{
              padding: '6px 12px',
              backgroundColor: '#007BFF',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            <i className='fa fa-download'/> Invoice
          </button>}
            {/* {retailer.status==="Pending"&&<button onClick={() => navigate(`/edit/${retailer.id}`)} style={{padding:"5px 15px",margin:"0px 5px",background:"#6b6969",borderRadius:15,color:'white',border:'none'}}>Edit</button>} */}
            {/* {retailer.status!=="Pending"&&<button onClick={() => navigate(`/repeat/${retailer.id}`)} style={{padding:"5px 15px",margin:"0px 5px",background:"#6b6969",borderRadius:15,color:'white',border:'none',fontWeight:"bold"}}><i className='fa-solid fa-repeat' style={{marginRight:5}}/>Order Again</button>} */}
            
            </div>
            </div>
            <div style={{flex:"1 1 70%",minWidth:280}}>
                 <div style={styles.info}><strong>Order Details :</strong></div>
                 <div style={{overflow:"auto"}}>
                 <table width={"100%"} border={1} style={{borderCollapse:"collapse"}}>
                  <thead>
                    <tr style={{background:'#eee'}}>
                      <th style={{padding:8}}>S.No</th>
                      <th style={{padding:8}}>Description</th>
                      <th style={{padding:8}}>Package</th>
                      <th style={{padding:8}}>Bags</th>
                      <th style={{padding:8}}>Qty (Kg)</th>
                      <th style={{padding:8}}>Rate</th>
                      <th style={{padding:8}}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {retailer.items&&retailer.items.map((item,index)=>(item.description&&<tr key={index} style={{textAlign:'center'}}>
                      <td style={{padding:8}}>{index+1}</td>
                      <td style={{padding:8}}>{item.description}</td>
                      <td style={{padding:8}}>{item.pkg}kg</td>
                      <td style={{padding:8}}>{item.bags}</td>
                      <td style={{padding:8}}>{item.qty}</td>
                      <td style={{padding:8}}>{item.rate}</td>
                      <td style={{padding:8}}>{item.amount}/-</td>
                    </tr>))}
                  </tbody>
                 </table>
              </div>
            </div>
            
          </div>
        ))
      )}
    </div>
  );
};

export default Delivery;

const styles = {
  container: {
    padding: '20px',
    fontFamily: 'sans-serif',
  },
  card: {
    border: '1px solid #ccc',
    borderRadius: '10px',
    padding: '15px',
    marginBottom: '15px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    background: '#fff',
    // display:'flex',
    gap:10,
    flexWrap: 'wrap'
  },
  title: {
    fontSize: '1.2rem',
    marginBottom: '5px',
  },
  info: {
    margin: '1px 0',
    color: '#555',
    minWidth:120,
    width:"30%"
  },
};


const ProductList = ({products,back}) => {
  const totalBags=products.reduce((sum,product)=>sum+(product.bags??0),0);
  const totalQty=products.reduce((sum,product)=>sum+product.qty,0);
  return (
    <div className='text-sm' style={{ maxWidth: '960px', margin: 'auto', padding: '10px',background:"white",borderRadius:5,}}>
          <h2 style={{textAlign:'center',marginTop:0}}>📦 Stock For Packaging</h2>
          <div style={{overflow:"auto"}}>
          <table width="100%" border={1} style={{ borderCollapse: "collapse" }}>
            <thead>
                <tr style={{ background: "#eee" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6 }}>Product</th>
                <th style={{ padding: 6 }}>Quantity</th>
                <th style={{ padding: 6 }}>Bags</th>
                 <th style={{ padding: 6 }}>Vehicle Stock</th>
                <th style={{ padding: 6 }}>Required</th>
                </tr>
            </thead>
            <tbody>
            {products.map((product, index) =>(
                <tr key={index} style={{ textAlign: "center",background: index % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: 6 }}>{index+1}</td>
                    <td style={{ padding: 6,textAlign:'left' }}>{product.description} - <strong>({product.pkg} Kg)</strong></td>
                    <td style={{ padding: 6,textAlign:'center'}}>{product.qty} Kg</td>
                    <td style={{ padding: 6,textAlign:'center'}}>{product.bags??0}</td>
                    <td style={{ padding: 6,textAlign:'center'}}>{product.vehicleStock}</td>
                    <td style={{ padding: 6,textAlign:'center'}}>{product.bags - product.vehicleStock}</td>
                </tr>
                ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 'bold', background: '#eee', textAlign: 'center' }}>
                <td style={{ padding: 6 }} colSpan={2}>Total</td>
                <td style={{ padding: 6 }}>{totalQty} Kg</td>
                <td style={{ padding: 6 }}>{totalBags}</td>   
                <td style={{ padding: 6 }}></td>
                <td style={{ padding: 6 }}></td>
              </tr>
            </tfoot>
            </table>  
    </div>
    <div style={{display:"flex",justifyContent:'center'}}>
       <button
            onClick={() => back(false)}
            style={{
              padding: '6px 12px',
              backgroundColor: 'red',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              margin:10,
            }}
          >Back
          </button>
    </div>
    
    </div>
  )
}



