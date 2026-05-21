import React, { useEffect, useState } from 'react';
import { database } from '../Database/firebase';
import { child, get, push, ref, runTransaction, set, update } from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLoader } from '../loader/LoaderContext';
import Swal from 'sweetalert2';
import { updateStockMovement } from './operations/updateStockMovement';
const Addretailer = ({user}) => {
  const {id}=useParams()
  const location = useLocation();
  const [customerId, setCustomerId] = useState(id||'');
  const navigate=useNavigate()
  const [edit, setedit] = useState(false)
  const [edit_items, setedit_items] = useState([]);
  
  const intialstate={
    shop: '',
    owner: '',
    address: '',
    state: '',
    gstin: '',
    contact: '',
    type: 'Retailer',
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
    advance:'',
    remark:'',
    status:'Pending',
    order:false,
    associate:Cookies.get("user")
  }
const [formData, setFormData] = useState(intialstate);
const [show, setshow] = useState(true)
const {showLoader, hideLoader } = useLoader();
const [locat, setLocat] = useState(null);
const [error, setError] = useState('');
const [customerData, setCustomerData] = useState(null);


useEffect(() => {
  if(id){
    if (location.pathname.includes('/edit_order')) {
      console.log('Edit page');
      setedit(true)
      getRetailerById(id,"edit")
    } else if (location.pathname.includes('/new-order')) {
      handleSearch();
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
      // console.log(Object.values(snapshot.val()))
      setlist(Object.values(snapshot.val()).filter(item=>item.status))
    } catch (error) {
      console.error(error)
    }finally{
      hideLoader()
    }
  }
  getData()
}, [])



const handleSearch = async () => {
  // await addStockFieldsToOldProducts(true);   //Do not touch it This update the stock
  console.log("Enter")
    if (!customerId) return;
    showLoader()

    const customerRef = ref(database, `customers/${customerId}`);
    const snapshot = await get(customerRef);

    if (snapshot.exists()) {
      console.log(snapshot.val())
      const e = snapshot.val();
      setFormData({...formData,type:e.type||"Retailer",shop:e.shop,owner:e.owner,address:e.address,state:e.state,contact:e.contact,gstin:e.gstin||'',cid:e.id,Location:e.location||locat});
    }else{
      Swal.fire({
          title: "Error",
          text: 'Customer Not Found',
          icon: "error"
        });
    }
    hideLoader()
  };

const getRetailerById = async (retailerId,type) => {
  showLoader()
  try {
    const dbRef = ref(database);
    const snapshot = await get(child(dbRef, `retailers/${retailerId}`));
    if (snapshot.exists()) {
      let e=snapshot.val()
      console.log("Retailer Data:", snapshot.val());
      if(type==="edit"){
        setFormData(snapshot.val())
        setedit_items(snapshot.val()?.items)
        setshow(true)
      }else{
        setFormData({...formData,type:e.type,shop:e.shop,owner:e.owner,address:e.address,state:e.state,contact:e.contact})
      }
      return snapshot.val();
    } else {
      console.log("No data available");
      return null;
    }
  } catch (error) {
    console.error("Error fetching retailer:", error);
    return null;
  }finally{
    hideLoader()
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
      let product=list.find(item=>item.product_id===value)
      let loose=product?.loose??true
      console.log(product)
      updatedItems[index]["description"] = product?.name||" ";
      updatedItems[index]["hsn"] = product?.hsn||" ";
      updatedItems[index]["gst"] = product?.gst||0;
      updatedItems[index]["loose"] = loose
      if(loose){
        updatedItems[index]["stock"] = product?.current_stock||0
      }
    }
    if(field==="pkg"){
      let product=list.find(item=>item.product_id===updatedItems[index]['product_id'])
      let variants=product?.variants
      let loose=product?.loose??true
      if(!loose){
        updatedItems[index]["stock"] = variants[`${value}kg`]?.order_stock||0
        updatedItems[index]["price"] = variants[`${value}kg`]?.price||0
      }else{
        updatedItems[index]["stock"] = product?.current_stock||0
        updatedItems[index]["price"] = product?.B2C||0
      }

    }
    console.log(updatedItems)
  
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
      total:parseFloat(total.toFixed(2)),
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
    setFormData(prev => ({ ...prev,count:updatedItems.length,
      items: recalculatedItems,
      total:parseFloat(total.toFixed(2)),
      totalbags,
      totalqty }));
  };

  async function generateOrderCounterKey() {
  const counterRef = ref(database, 'counter/orderCounter'); // store last used order number here
  const newCounter = await runTransaction(counterRef, (currentValue) => {
    return (currentValue || 800) + 1; // increment counter atomically
  });
  return `ORD-${newCounter.snapshot.val()}`;
}
 
  const handleSubmit = async(e) => {
    e.preventDefault();
    if(formData.items.length===0){
      Swal.fire({
          title: "Error!",
          text: 'Add at least one item to proceed.',
          icon: "error"
        });
        return;
    }
    showLoader()
    try {
       const action = e.nativeEvent.submitter?.value;
       console.log(action)
       console.log(formData)
       if(edit){
         await updateStockMovement(edit_items, "reverse", id);
       }
       // Function to generate order key using a counter
        const newPostKey = edit?id:await generateOrderCounterKey();
        await updateStockMovement(formData.items, "sale", newPostKey);
        await update(ref(database, 'retailers/'+ newPostKey+'/'),{...formData,id:newPostKey})
         // ✅ Follow-up allowed
        const data = {
        associateId: user,
        status:'Interested',
        notes:"Order Placed",
        location: null,
        date: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
        };

        await push(ref(database, `followups/${customerId}`), data);
        
        if (action === "payment") {
          navigate(`/payment/${customerId}/${newPostKey}/${formData.total}`)
        }else{
          Swal.fire({
          title: "Successful!",
          text: edit?"Updated successfully!":'Order Placed Successfully!',
          icon: "success",
          timer: 1500,
        });
        setFormData(intialstate);
        }
        edit?navigate('/orders'):navigate('/')
      } catch (error) {
        console.error('Error in placing order:', error);
         Swal.fire({
          title: "Error!",
          text: error.message,
          icon: "error"
        });
      }finally{
        hideLoader()
      }
  };

  

    
  
    useEffect(() => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
          console.log(pos)
            setLocat({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
          },
          (err) => {
            if (err.code === 1) {
              alert("Please enable location to use this site.");
            } else {
              setError("Unable to retrieve your location. " + err.message);
            }
          },
          { enableHighAccuracy: true }
        );
      } else {
        setError('Geolocation not supported.');
        console.log('Geolocation not supported.');
      }
    }, []);
  
    // Helper function to get min value
const getMinValue = (item, product, fieldName,loose) => {
  if (fieldName === 'rate') {
    if (!loose) return item["price"];
    // If loose and small package
    return item['pkg'] < 10 ? Number(product?.B2B) + 2 : product?.B2B;
  }
  return 0; // default for other fields
};



  return (
     <div style={{ maxWidth: '960px', margin: '20px auto', padding: '10px',background:"white",borderRadius:5 }}>
        <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '10px' }}>{edit?"EDIT":""} ORDER</h2>

      {formData.contact&&<form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
         {[
  // { label: 'Type', name: 'type' },
  { label: formData.type==="Retailer"?'Shop Name':"Firm Name", name: 'shop' },
  { label: 'Owner Name', name: 'owner' },
  // { label: 'Contact', name: 'contact', type: 'tel' },
  // { label: 'Address', name: 'address' },
  // { label: 'State', name: 'state' },
  // { label: 'GST', name: 'gstin' },
  { label: 'Remark', name: 'remark' },
].map((field, idx) => {
  if (field.name === 'shop' && formData.type === 'Customer') {
    return null;
  }

  return (
    <div
      key={idx}
      style={{
        flex: '1 1 45%',
        display: 'flex',
        flexDirection: 'column',
        margin: '6px',
        minWidth: '280px',
      }}
    >
      <label style={{ fontWeight: 'bold', marginBottom: '3px' }}>{field.label}</label>

      {field.name === 'type' ? (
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
          <option value="Retailer">Retailer</option>
          <option value="Customer">Customer</option>
        </select>
      ) : (
        <input
          required
          type={field.type || 'text'}
          pattern={field.type === 'tel' ? '[6-9]{1}[0-9]{9}' : undefined}
          name={field.name}
          value={formData[field.name]}
          onChange={handleChange}
          style={{
            padding: '8px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        />
      )}
    </div>
  );
})}

        {show&&<><div style={{ width: '100%',}}>
            <h3>Items</h3>
          </div>

        {formData.items&&formData.items.map((item, index) => {
                const product = list.find(item => item.product_id === formData.items[index]?.product_id);
                const variants = product?.variants ? Object.values(product.variants) : [];
                const loose = Boolean(product?.loose??true)
                const price = item.price||0
                const stock = item.stock||0
          return (
          <div key={index} style={{
            width: '100%',
            marginBottom: '15px',
            border: '1px solid #ccc',
            padding: '8px',
            borderRadius: '5px'
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {[
       { label: 'Description', name: 'product_id',},
       { label: 'Package', name: 'pkg'},
       { label: 'Bags', name: 'bags',type:'number'},
       { label: `Rate (Per Kg) ${price}/-`, name: 'rate',type: 'number' },
        { label: `Qty(In kg) Av- ${stock} kg`, name: 'qty',type: 'number' },
        { label: 'Amount', name: 'amount' }
      ].map((field, i) => (
        <div
          key={i}
          style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            marginBottom: '5px',
            minWidth: '120px',
            marginRight: '10px'
          }}
        >
          <label style={{ fontWeight: 'bold', marginBottom: '3px' }}>
            {field.label}
          </label>
          {field.name === 'pkg'|| field.name === 'product_id'? (
            <select
              value={item[field.name]}
              required
              onChange={(e) =>
                handleItemChange(index, field.name, e.target.value)
              }
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              //   backgroundColor:
              //   field.name === 'per' ? '#f0f0f0' : '#fff',
              // cursor:
              //   field.name === 'per'? 'not-allowed' : 'text',
                backgroundColor: '#fff',
                cursor:'text',
              }}
            >
              <option value="">Select</option>
              {field.name === 'product_id'&&list.map((items,idx)=>(<option key={idx} value={items.product_id}>{items.name}</option>))}
              {field.name !== 'product_id' && (() => {
                
                // console.log(item,variants,formData.items[index],i)
                return variants.filter(item=>item.status).map((variant, idx) => (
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
              min={getMinValue(item,product,field.name,loose)}
              max={
                    field.name === 'bags'?Math.floor(item['stock'] / item['pkg']):undefined
              }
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
                backgroundColor: field.name === 'amount'||field.name==="qty" ? '#f0f0f0' : '#fff',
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
                  marginTop: '10px'
                }}
              >
                Remove Item
              </button>
            </div>
          </div>
        )})}

        <div style={{ width: '100%', textAlign: 'left', marginBottom: '20px' }}>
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
            margin: '5px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '3px' }}>{field.label}</label>
            <input
              required
              type={field.type || 'text'}
              name={field.name}
              value={formData[field.name]}
              onChange={handleChange}
              disabled={field.name !== 'advance'}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: field.name !== 'advance' ? '#f0f0f0' : '#fff',
                cursor: field.name !== 'advance' ? 'not-allowed' : 'text',
              }}
            />
          </div>
        ))}
        {/* </div> */}
        
        </> }

        <div style={{ width: '100%', textAlign: 'center', marginTop: '30px',display:'flex',gap:10,justifyContent:'center' }}>
         
          {/*<button
            type="submit"
            name="action"
            value="payment"
            style={{
              backgroundColor: '#2196F3',
              color: 'white',
              padding: '12px 30px',
              fontSize: '16px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            Proceed To Payment
          </button>*/}
           <button
            type="submit"
            name="action"
            value="submit"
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
            SUBMIT
          </button>
        </div>
      </form>}
    </div>
  );
}

export default Addretailer