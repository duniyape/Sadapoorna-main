import React, { useEffect, useState } from 'react';
import { database } from '../Database/firebase';
import { child, get, push, ref, update } from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import useApi from '../api/useApi';
import { useLoader } from '../loader/LoaderContext';
import Purchase_Invoice from './PDF/Purchase_Invoice';
const Purchase = () => {
  const { showLoader, hideLoader } = useLoader();
  const {id}=useParams()
  const location = useLocation();
  const navigate=useNavigate()
  const [edit, setedit] = useState(false)
  const [customerId, setCustomerId] = useState("");
  
  const intialstate={
    owner: '',
    address: '',
    state: '',
    contact: '',
    date: new Date(),
    weightagetype: 'Kg',
    items: [
        {
            description: '',
            hsn: '',
            bags: '',
            pkg: '',
            qty: '',
            rate: '',
            per: '',
            amount: '',
            product_id:'',
          }
    ],
    total:0,
    count:1,
    balance:'',
    advance:0,
    gstType:'exclusive',
    remark:'',
    status:'Pending',
    order:false,
    associate:Cookies.get("user"),
    invoiceNo:Math.floor(Date.now() / 1000),
  }
const [formData, setFormData] = useState(intialstate);
const [show, setshow] = useState(false)


useEffect(() => {
  if(id){
    if (location.pathname.includes('/edit')) {
      console.log('Edit page');
      setedit(true)
      getRetailerById(id,"edit")
    } else if (location.pathname.includes('/repeat')) {
      getRetailerById(id,"repeat")
      console.log('Repeat page');
    }
  }
}, [id])

const [list, setlist] = useState([])
useEffect(() => {
  const getData=async()=>{
    showLoader()
    try {
      const userRef = ref(database, 'products');
      const snapshot = await get(userRef);
      console.log(Object.values(snapshot.val()))
      setlist(Object.values(snapshot.val()))
    } catch (error) {
      console.error(error)
    }finally{
        hideLoader()
    }
  }
  getData()
}, [])


const getRetailerById = async (retailerId,type) => {
  try {
    const dbRef = ref(database);
    const snapshot = await get(child(dbRef, `retailers/${retailerId}`));
    if (snapshot.exists()) {
      let e=snapshot.val()
      console.log("Retailer Data:", snapshot.val());
      if(type==="edit"){
        setFormData(snapshot.val())
      }else{
        setFormData({...formData,shop:e.shop,owner:e.owner,address:e.address,state:e.state,contact:e.contact})
      }
     
      return snapshot.val();
    } else {
      console.log("No data available");
      return null;
    }
  } catch (error) {
    console.error("Error fetching retailer:", error);
    return null;
  }
};
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    let balance=formData.total-formData.advance
    setFormData(prev => ({ ...prev, balance:parseFloat(balance.toFixed(2)) }));
  }, [formData.advance,formData.total])
  

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index][field] = value;
    if(field==="product_id"){
      updatedItems[index]["description"] = list.find(item=>item.product_id===value)?.name||" ";
      updatedItems[index]["hsn"] = list.find(item=>item.product_id===value)?.hsn||" ";
      updatedItems[index]["gst"] = list.find(item=>item.product_id===value)?.gst||" ";
    }
  
    // Recalculate quantities and amounts
    let total = 0;
    let totalbags = 0;
    let totalqty = 0;
  
    const recalculatedItems = updatedItems.map(item => {
      const bags = parseFloat(item.bags) || 0;
      const pkg = parseFloat(item.pkg) || 0;
      const rate = parseFloat(item.rate) || 0;
      const per = parseFloat(item.per) || 1;
      const qty = bags * pkg;
      const amount = (qty * rate) / per;
  
      total += amount;
      totalbags += bags;
      totalqty += qty;
  
      return {
        ...item,
        qty: qty ? qty: '',
        amount: amount ? parseFloat(amount.toFixed(2)) : ''
      };
    });
  
    setFormData(prev => ({
      ...prev,
      items: recalculatedItems,
      total: parseFloat(total.toFixed(2)),
      totalbags,
      totalqty
    }));
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      count:prev.count+1,
      items: [...prev.items, {
        description: '',
        qty: '',
        rate: '',
        per: '',
        amount: ''
      }]
    }));
  };

  const removeItem = (index) => {
    const updatedItems = [...formData.items];
    updatedItems.splice(index, 1);
    setFormData(prev => ({ ...prev,count:updatedItems.length, items: updatedItems }));
  };

  const handleSearch = async () => {
      if (!customerId) return;
      showLoader()
      try {
       const customerRef = ref(database, `vendors/${customerId}`);
      const snapshot = await get(customerRef);
  
      if (snapshot.exists()) {
        console.log(snapshot.val())
        const e = snapshot.val();
        setFormData({...formData,owner:e.owner,address:e.address,state:e.state,contact:e.contact,gstin:e.gstin});
      } 
      } catch (error) {
        console.error(error)
      }finally{
        hideLoader()
      }
      
    };

      const [show2, setshow2] = useState(false)
      const handleSubmit = (e) => {
        e.preventDefault();
        setshow2(true)
      };
  
      if(show2){
        return <Purchase_Invoice parentdata={formData}  close={()=>{setshow2(false)}}/>
      }
  return (
    <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
        <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>{edit?"EDIT":""} PURCHASE ORDER</h2>
      
       <div style={{ display: "flex", gap: 10, marginBottom: 20,padding:"0 10px"  }}>
        <input
          type="text"
          placeholder="Enter Customer ID"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          style={{
            flex: 1,
            padding: "10px",
            fontSize: 16,
            borderRadius: 8,
            border: "1px solid #ccc",
          }}
        />
        <button
          onClick={handleSearch}
          style={{
            padding: "10px 20px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          Search
        </button>
      </div><form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
        {[
          { label: 'Date', name: 'date', type: 'date' },
          { label: 'GST Type', name: 'gstType' },
          { label: 'Seller Name', name: 'owner' },
          { label: 'Invoice No', name: 'invoiceNo' },
          { label: 'Contact', name: 'contact',type:"tel" },
          { label: 'Address', name: 'address' },
          { label: 'State', name: 'state' },
          { label: 'GST', name: 'gstin' },
          { label: 'Remark', name: 'remark' },
        ].map((field, idx) => (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'gstType' ? (
            <select
              required
              name={field.name}
              value={formData[field.name]}
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              {/* <option value="inclusive">Inclusive</option> */}
              <option value="exclusive">Exclusive</option>
            </select>
          ) : (
            <input
              required
              type={field.type || 'text'}
              pattern={field.type === "tel" ? "[6-9]{1}[0-9]{9}" : undefined}
              name={field.name}
              value={formData[field.name]}
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            />)}
          </div>
        ))}

     
        {/* <div style={{ width: '100%', margin: '10px' }}>
        <label>
            <input
              type="checkbox"
              name="sameAsPermanent"
              checked={show}
              onChange={()=>(setshow(!show),setFormData({...formData,order:!formData.order}))}
              style={{ marginRight: 8,marginBottom:25 }}
            />
            Want to Place Order
          </label>
        </div> */}
    <div style={{ width: '100%', margin: '10px' }}>
            <h3>Items</h3>
          </div>

        {formData.items.map((item, index) => (
          <div key={index} style={{
            width: '100%',
            marginBottom: '15px',
            border: '1px solid #ccc',
            padding: '8px',
            borderRadius: '5px',
            margin:10,
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {[
        { label: 'Description', name: 'product_id',},
        { label: 'Package', name: 'pkg',type:'number'},
        { label: 'Bags', name: 'bags',type:'number'},
        { label: 'Rate (Per Kg)', name: 'rate',type: 'number' },
         { label: 'Quantity(In kg)', name: 'qty',type: 'number' },
         { label: 'Amount', name: 'amount' }
      ].map((field, i) => (
        <div
          key={i}
          style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            marginBottom: '10px',
            minWidth: '120px',
            marginRight: '10px'
          }}
        >
          <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            {field.label}
          </label>
          {field.name === 'pkg'|| field.name === 'product_id'? (
            <select
              value={item[field.name]}
              required
              // disabled={field.name==="per"}
              onChange={(e) =>
                handleItemChange(index, field.name, e.target.value)
              }
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: '#fff',
                cursor:'text',
              }}
            >
              <option value="">Select</option>
              {field.name === 'product_id'&&list.map((items,idx)=>(<option key={idx} value={items.product_id}>{items.name}</option>))}
              {field.name !== 'product_id' && (() => {
                const item = list.find(item => item.product_id === formData.items[index]?.product_id);
                const variants = item?.variants ? Object.values(item.variants) : [];
                // console.log(item,variants,formData.items[index],i)
                return variants.map((variant, idx) => (
                  <option key={idx} value={variant.size}>
                    {variant.size}Kg
                  </option>
                ));
              })()}
            </select>
          ) : (
            <input
              required
              type={field.type || 'text'}
              value={item[field.name]}
              onChange={(e) =>
                handleItemChange(index, field.name, e.target.value)
              }
              disabled={field.name === 'amount'||field.name==="qty"}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: field.name === 'amount'||field.name==="qty"? '#f0f0f0' : '#fff',
                cursor: field.name === 'amount'||field.name==="qty" ? 'not-allowed' : 'text',
              }}
            />)}
              </div>
            ))}

            </div>
            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => removeItem(index)}
                style={{
                  backgroundColor: '#f44336',
                  color: 'white',
                  padding: '6px 12px',
                  fontSize: '12px',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  margin:10,
                  marginTop: '10px'
                }}
              >
                Remove Item
              </button>
            </div>
          </div>
        ))}

        <div style={{ width: '100%', textAlign: 'left',margin:10, marginBottom: '20px' }}>
          <button
            type="button"
            onClick={addItem}
            style={{
              backgroundColor: '#2196F3',
              color: 'white',
              padding: '8px 16px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            + Add Item
          </button>
        </div>

        {/* <div style={{display:'flex',flexWrap:'wrap'}}> */}
        {[
          { label: 'No of Items', name: 'count',type:"number" },
          { label: 'Total', name: 'total',type:"number" },
          // { label: 'Advance', name: 'advance',type:"number" },
          // { label: 'Balance', name: 'balance',type:"number" },
         
        ].map((field, idx) => (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            <input
              required
              type={field.type || 'text'}
              name={field.name}
              value={formData[field.name]}
              onChange={handleChange}
              // disabled={field.name !== 'advance'}
              disabled
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                // backgroundColor: field.name !== 'advance' ? '#f0f0f0' : '#fff',
                // cursor: field.name !== 'advance' ? 'not-allowed' : 'text',
                backgroundColor: '#f0f0f0',
                cursor:'not-allowed',
              }}
            />
          </div>
        ))}
        {/* </div> */}
        


        <div style={{ width: '100%', textAlign: 'center', marginTop: '30px' }}>
          <button
            type="submit"
            style={{
              backgroundColor: '#4CAF50',
              color: 'white',
              padding: '12px 30px',
              fontSize: '16px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            GENERATE PDF
          </button>
        </div>
      </form>
    </div>
  );
}

export default Purchase