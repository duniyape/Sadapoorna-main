import React, { useState, useEffect, useCallback } from 'react';
import debounce from 'lodash.debounce';
import { ref, onValue, get, remove, update } from 'firebase/database';
import { database } from '../Database/firebase';
import Cookies from 'js-cookie';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';
import useApi from '../api/useApi';
import { useLoader } from '../loader/LoaderContext';
import DownloadPdf from './DownloadPdf';
import { pdf } from '@react-pdf/renderer';
import Swal from 'sweetalert2';
import Download_purchase from './PDF/Download_purchase';

const PurchaseOrder = ({user}) => {
  const {postData} = useApi()
  const navigate=useNavigate()
  const [retailers, setRetailers] = useState([]);
  const [list, setlist] = useState([]);
  const [users, setusers] = useState([]);
  const [filterdate, setfilterdate] = useState({from:'',to:''});
  const [filter, setfilter] = useState('');
  const [status, setstatus] = useState('Pending');
  const { showLoader, hideLoader } = useLoader();

//   useEffect(() => {
//     const retailersRef = ref(database, 'retailers');
//     const unsubscribe = onValue(retailersRef, (snapshot) => {
//       const data = Object.values((snapshot.val()));
//       console.log(data)
//       if (data) {
//         if(user==="8lhkM4TnmubQb0GMKyXlhlJxFv52"||user==="PY9LAOKTdycFyjEEKdR3KB1sXxb2"){
//           setlist(data);
//         }else{
//           setlist(data.filter(item=>item.associate === user));
//         }
//       } else {
//         setRetailers([]);
//       }
//     });

//     return () => unsubscribe();
//   }, []);
  useEffect(() => {
    const retailersRef = ref(database, 'Purchase');
    const unsubscribe = onValue(retailersRef, (snapshot) => {
      const data = Object.values((snapshot.val()));
      console.log(data)
      if (data) {
        setlist(data);
      } else {
        setRetailers([]);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      showLoader()
      try {
        const userRef = ref(database, 'users');
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          let associates=Object.values(snapshot.val())
          setusers(associates); // ✅ This is your users object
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

  const [consolidated, setconsolidated] = useState([]);

  useEffect(() => {
    let filteredList = [...list];

    if (filterdate.from !== '' && filterdate.to !== '') {
        const fromDate = new Date(filterdate.from);
        const toDate = new Date(filterdate.to);

        // Set full-day time range
        fromDate.setHours(0, 0, 0, 0);
        toDate.setHours(23, 59, 59, 999);

        filteredList = filteredList.filter(item => {
          const createdAtDate = new Date(item.date);
          return createdAtDate >= fromDate && createdAtDate <= toDate;
        });
      }
    
    // if (filterdate.from !== ''&&filterdate.to !== '') {
    //   filteredList = filteredList.filter(item => item.date >= filterdate.from && item.date <= filterdate.to);
    // }
  
    if (filter !== '') {
      filteredList = filteredList.filter(item => item.associate === filter);
    }
  
    // if (status !== '') {
    //   filteredList = filteredList.filter(item => item.status === status);
    // }
  
    const searchFields = ['shop', 'contact', 'owner','invoiceNo'];
  
    if (debouncedSearchText !== '') {
      const lowerSearch = debouncedSearchText.toLowerCase();
      filteredList = filteredList.filter(item =>
        searchFields.some(field => 
          item[field]?.toString().toLowerCase().includes(lowerSearch)
        )
      );
    }

    //  const result = Object.values(
    //           filteredList.flatMap(item => item.items).reduce((acc, item) => {
    //             if (!item.product_id || !item.pkg) return acc;
    //             const key = `${item.product_id}_${item.pkg}`;

    //             if (!acc[key]) {
    //               acc[key] = {
    //                 product_id: item.product_id,
    //                 description: item.description,
    //                 pkg: item.pkg,
    //                 bags: Number(item.bags || 0) ,
    //                 qty: Number(item.qty || 0),
    //                 amount: Number(item.amount || 0)
    //               };
    //             } else {
    //               acc[key].bags += Number(item.bags  || 0);
    //               acc[key].qty += Number(item.qty || 0);
    //               acc[key].amount += Number(item.amount || 0);
    //             }
                
    //             return acc;
    //           }, {})
    //         );
            
    //     console.log(result);
    //     setconsolidated(result)


  
    setRetailers(filteredList);
  }, [filter, status, debouncedSearchText, list, filterdate]);
  

  const deleteRetailer = (retailerId) => {
    const confirmed = window.confirm('Are you sure you want to delete this retailer?');
    if (confirmed) {
      const retailerRef = ref(database, 'retailers/' + retailerId);
      remove(retailerRef)
        .then(() => {
          alert('Retailer deleted successfully.');
        })
        .catch((error) => {
          console.error('Error deleting retailer:', error);
          alert('Something went wrong.');
        });
    }
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!"
    }).then((result) => {
      if (result.isConfirmed) {
        const retailerRef = ref(database, 'retailers/' + retailerId);
          remove(retailerRef).then(() => {
            Swal.fire({
          title: "Deleted!",
          text: "Your file has been deleted.",
          icon: "success"
        });
        })
        
      }
    }); 
   };

  const handleDownload = async (invoicedata) => {
    const blob = await pdf(<Download_purchase data={invoicedata} type='purchase' />).toBlob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice.pdf`;
    link.click();

    URL.revokeObjectURL(url);
  };
  

  

  return (
    <div style={styles.container}>
      <h2>Purchase Orders</h2>
     
      <div style={{display: 'flex', flexWrap: 'wrap',gap:10,margin:'10px 0'}}>
      {/* {(user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"||user ==="PY9LAOKTdycFyjEEKdR3KB1sXxb2")&&<div style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',
            minWidth: '280px',
          }}>
            <select
              name={filter}
              value={filter}
              onChange={(e)=>setfilter(e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">select</option>
              {users.length>0&&users.map(item=>(<option key={item.email} value={item.email}>{item.email}</option>))}
            </select>
          </div>} */}

      {/* <div style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',
            minWidth: '280px',
          }}>
            <select
              name={filter}
              value={status}
              onChange={(e)=>setstatus(e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">select</option>
              {["Pending","Confirmed","Completed"].map(item=>(<option key={item} value={item}>{item}</option>))}
            </select>
          </div> */}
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
          <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            {field.label}
          </label>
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

      <div style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',  
            fontSize:14,
            minWidth: '280px', }}>  
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            Search
          </label>
            <div style={{borderRadius:4 ,display:'flex',alignItems:"center",outline: "0.1px solid #858585"}}>
            <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ padding: '10px', flex: 1, background: '#eeee', border: 'none', outline: 'none' }}
            placeholder="Search..."
          />
          <i style={{padding:"0 10px"}} className='fa fa-magnifying-glass'/>
        </div>
          </div>
          </div>

    {/* <div>
     <table border="1" cellPadding="5" width={"100%"} style={{borderCollapse:"collapse",marginBottom:10}}>
  <thead>
    <tr>
      <th>S no</th>
      <th>product</th>
      <th>bags</th>
      <th>Quantity</th>
      <th>Amount</th>
      <th>Cost Price</th>
    </tr>
  </thead>
  <tbody>
    {consolidated.length>0&&consolidated.map((item, index) => (
      <tr key={index}>
        <td>{index + 1}</td>
        <td>{item.description} <strong>({item.pkg} kg)</strong></td>
        <td>{item.bags}</td>
        <td>{item.qty} kg</td>
        <td>{item.amount}</td>
        <td>{(item.amount/item.qty).toFixed(2)}/-</td>
      </tr>
    ))}
  </tbody>
</table>
    </div> */}
          
        <p style={{margin:'10px 0'}}>No of Purchase Orders : {retailers.length}</p>
      {retailers.length === 0 ? (
        <p>No retailers found.</p>
      ) : (
        retailers.sort((a, b) => new Date(b.date) - new Date(a.date))
        .map((retailer,idx) => (
          <div key={idx} style={styles.card}>
            <div style={{flex:"1 1 25%",minWidth:280}}>
             { [
            //   {label:"Shop",res:retailer.shop},
              {label:"Invoice",res:retailer.invoiceNo},
              {label:"Supplier",res:retailer.owner},
              {label:"Phone",res:retailer.contact},
              {label:"Address",res:retailer.address},
              {label:"Date",res:moment(retailer.date).format("DD/MM/YY")},
              {label:"Remark",res:retailer.remark},
              {label:"Order Amount",res:`${retailer.total}/-`},
              {label:"GST Amount",res:`${retailer.gstAmount||0}/-`},
              {label:"Balance Amount",res:`${retailer.balance}/-`},
              // {label:"Status",res:retailer.status},
             ].map((item,index)=>(
                <div key={index} style={{display:'flex',alignItems:'center'}}>
                  <div style={styles.info}><strong>{item.label}</strong> </div>
                  <div>:  {item.res} </div>
                </div>))  
            }
            {/* <div style={{display:'flex',margin:"15px 0",flexWrap:"wrap"}}>
            {(user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"&&retailer.status!=="Completed")&&<button onClick={() => deleteRetailer(retailer.id)} style={{padding:"5px 15px",margin:"0 5px",background:"red",borderRadius:15,color:'white',border:'none'}}> X Remove</button>}
            {(user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"&&retailer.status==="Pending")&&<button onClick={() => navigate(`/billing/${retailer.id}`)} style={{padding:"5px 15px",margin:"0 5px",background:"green",borderRadius:15,color:'white',border:'none'}}> Confirm</button>}
            {(user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"&&retailer.status==="Confirmed")&&<button onClick={() => updateRetailer(retailer,'Completed')} style={{padding:"5px 15px",margin:"0 5px",background:"#4596c8",borderRadius:15,color:'white',border:'none'}}> Completed</button>}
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
            {retailer.status==="Pending"&&<button onClick={() => navigate(`/edit/${retailer.id}`)} style={{padding:"5px 15px",margin:"0px 5px",background:"#6b6969",borderRadius:15,color:'white',border:'none'}}>Edit</button>}
            {retailer.status!=="Pending"&&<button onClick={() => navigate(`/repeat/${retailer.id}`)} style={{padding:"5px 15px",margin:"0px 5px",background:"#6b6969",borderRadius:15,color:'white',border:'none',fontWeight:"bold"}}><i className='fa-solid fa-repeat' style={{marginRight:5}}/>Order Again</button>}
            
            </div> */}
            <button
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
          </button>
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

export default PurchaseOrder;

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
    margin: '4px 0',
    color: '#555',
    minWidth:120,
    width:"30%"
  },
};
