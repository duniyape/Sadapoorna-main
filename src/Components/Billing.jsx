import React, { useEffect, useState } from 'react';
import Invoice from './Invoice';
import { useLoader } from '../loader/LoaderContext';
import { useNavigate, useParams } from 'react-router-dom';
import { child, get, ref } from 'firebase/database';
import { database } from '../Database/firebase';
import ReturnInvoice from './PDF/ReturnInvoice';

const InvoiceForm = () => {
  const [formData, setFormData] = useState({
    shop: '',
    address: '',
    state: '',
    contact: '',
    gstin: '',
    invoiceNo: '',
    billingdate: new Date().toISOString(),
    truckNumber: '',
    driverName: '',
    driverLicense: '',
    truckOwner: '',
    garage: '',
    driverContact: '',
    ownerContact: '',
    mandiAnugya: '',
    permitNo: '',
    insDecNo: '',
    broker: '',
    frightAmount: 0,
    lessAdvance: '',
    balanceAmount: '',
    weightagetype: '1',
    items: [
      {
        description: '',
        hsn: '',
        bags: '',
        pkg: '',
        qty: '',
        rate: '',
        per: '',
        amount: ''
      }
    ],
    total:0,
    count:1,
    advance:'',
    balance:'',
  });
  const { showLoader, hideLoader } = useLoader();
    const {id,type}=useParams()
    const navigate=useNavigate()
  

  useEffect(() => {
    if(id){
        getRetailerById(id)
        console.log(type)
    }
  }, [id])
  
  const [orderData, setorderData] = useState({})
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

 useEffect(() => {
  (async () => {
    try {
      const counterRef = ref( database,
                            type === 'return' ? 'counter/return_invoice_counter' : 'counter/invoice_counter'
                          );
const counterSnap = await get(counterRef);

      let last_number = 100; // Start from 100 so the first becomes 101
      if (counterSnap.exists()) {
        last_number = counterSnap.val();
      }

      const new_invoice_number = last_number*1 + 1;
      console.log("Generated Invoice ID:", new_invoice_number);
      setFormData(prev=>({...prev,invoiceNo:new_invoice_number}));

    } catch (error) {
      console.error("Invoice generation error:", error);
    }
  })();
}, [formData.contact]);  
  
  const getRetailerById = async (retailerId) => {
    showLoader()
    try {
      const dbRef = ref(database);
      const snapshot = await get(child(dbRef, `retailers/${retailerId}`));
      if (snapshot.exists()) {
        let e=snapshot.val()
        console.log("Retailer Data:", {...formData,...e});
        setFormData({...formData,...e,billingdate: new Date().toISOString()})
        setorderData(e)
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
        hsn: '',
        bags: '',
        pkg: '',
        qty: '',
        rate: '',
        per: formData.weightagetype,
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
  
    setFormData(prev => ({
      ...prev,
      items: recalculatedItems,
      total: parseFloat(total.toFixed(2)),
      totalbags,
      totalqty,
      count:updatedItems.length
    }));
    setorderData(prev => ({ ...prev,items: updatedItems }));
  };

    // useEffect(() => {
    //   let balance=formData.total-formData.advance
    //   setFormData(prev => ({ ...prev, balance:parseFloat(balance.toFixed(2)) }));
    // }, [formData.advance,formData.total])

    // useEffect(() => {
    //   let balance=formData.frightAmount-formData.lessAdvance
    //   setFormData(prev => ({ ...prev, balanceAmount:parseFloat(balance.toFixed(2))}));
    // }, [formData.frightAmount,formData.lessAdvance])

    // useEffect(() => {
    //   console.log('total calculate',formData.balanceAmount*1,formData.balance*1)
    //   let balance=formData.balanceAmount*1+formData.balance*1
    //   setFormData(prev => ({ ...prev, totalbalance:parseFloat(balance.toFixed(2))}));
    //    console.log('total calculate',formData.balanceAmount*1,formData.balance*1,balance)
    // }, [formData.balanceAmount,formData.balance])

  const toNumber = (value) => {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
  };

  useEffect(() => {
    const total = toNumber(formData.total);
    const advance = toNumber(formData.advance);
    const frightAmount = toNumber(formData.frightAmount);
    const lessAdvance = toNumber(formData.lessAdvance);
    const discount = toNumber(formData.discount);

    const balance = parseFloat((total - advance - discount).toFixed(2));
    const balanceAmount = parseFloat((frightAmount - lessAdvance).toFixed(2));
    const totalbalance = parseFloat((balance + balanceAmount).toFixed(2));
    console.log(balance,
      balanceAmount,
      totalbalance)

    setFormData(prev => ({
      ...prev,
      balance,
      balanceAmount,
      totalbalance,
    }));
  }, [
    formData.total,
    formData.advance,
    formData.frightAmount,
    formData.lessAdvance,
    formData.discount,
    orderData
  ]);

  const [show, setshow] = useState(false)
  const handleSubmit = (e) => {
    e.preventDefault();
    setshow(true)
  };
  if(show){
    if(type==='return')  return <ReturnInvoice data={{...formData,ref_invoice:orderData.invoiceNo}} back={()=>setshow(false)}  close={()=>(setshow(false),navigate('/orders'))}/>
    else return <Invoice data={formData} back={()=>setshow(false)}  close={()=>(setshow(false),navigate('/orders'))}/>
  }

  return (
    <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
      <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>{type==='return'?"RETURN":"SALE"} ORDER BILLING</h2>
      <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
        {[
          // { label: 'Date', name: 'billingdate', type: 'date' },
          { label: 'To', name: 'shop' },
          { label: 'Name', name: 'owner' },
          { label: 'Address', name: 'address' },
          { label: 'State', name: 'state' },
          { label: 'Contact', name: 'contact',type:"tel" },
          { label: 'GSTIN', name: 'gstin' },
          // { label: 'Invoice No', name: 'invoiceNo' },
          // { label: 'Truck Number', name: 'truckNumber' },
          // { label: 'Driver Name', name: 'driverName' },
          // { label: 'Driver License No.', name: 'driverLicense' },
          // { label: 'Truck Owner Name', name: 'truckOwner' },
          // { label: 'Garage Name', name: 'garage' },
          // { label: 'Driver Contact', name: 'driverContact',type:"tel" },
          // { label: 'Owner Contact', name: 'ownerContact' },
          // { label: 'Mandi Anugya', name: 'mandiAnugya' },
          // { label: 'Permit No', name: 'permitNo' },
          // { label: 'Insurance Declaration No.', name: 'insDecNo' },
          // { label: 'Broker', name: 'broker' },
          // { label: 'Fright Amount', name: 'frightAmount',type:"number" },
          // { label: 'Fright Advance', name: 'lessAdvance' ,type:"number"},
          // { label: 'Balance Amount', name: 'balanceAmount',type:"number" },
          // { label: 'Weightage Type', name: 'weightagetype' },
        ].map((field, idx) => ( 
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            // gap:10,
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'weightagetype' ? (
            <select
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
              <option value="1">Kg</option>
              <option value="100">Quintal</option>
              <option value="1000">Ton</option>
            </select>
          ) : (
            <input
              type={field.type || 'text'}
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

        <div style={{ width: '100%', margin: '30px 0 10px 0' }}>
          <h3>Items</h3>
        </div>

        {formData.items.map((item, index) => (
          <div key={index} style={{
            width: '100%',
            marginBottom: '15px',
            border: '1px solid #ccc',
            padding: '8px',
            borderRadius: '5px'
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {[
        { label: 'Description', name: 'product_id'},
        { label: 'HSN', name: 'hsn' },
        { label: 'Package (In kg)', name: 'pkg',type:"number" },
        { label: 'Bags', name: 'bags',type:"number" },
        { label: 'Rate (Per Kg)', name: 'rate',type:"number" },
        { label: 'Quantity(In Kg)', name: 'qty',type:"number"},
        { label: 'Amount', name: 'amount',type:"number" }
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
              disabled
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
              name={field.name}
              type= {field.type||"text"}
              value={item[field.name]}  
              onChange={(e) =>
                handleItemChange(index, field.name, e.target.value)
              }
              // disabled={field.name === 'qty' || field.name === 'amount'}
              disabled
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor:
                  field.name === 'qty' || field.name === 'amount' ? '#f0f0f0' : '#fff',
                cursor:
                  field.name === 'qty' || field.name === 'amount' ? 'not-allowed' : 'text',
              }}
            />)}
              </div>
            ))}

            </div>
            {type==='return'&&<div style={{ textAlign: 'right' }}>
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
            </div>}
          </div>
        ))}

      {/* {!id&&<div style={{ width: '100%', textAlign: 'left', marginBottom: '20px' }}>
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
        </div>} */}
        {/* <div>
            <p>No of Items: {formData.items.length}</p>
            <p>Total Amount: {formData.items.reduce((acc, cur) => acc + Number(cur.amount || 0), 0)}</p>
        </div> */}

{[
          { label: 'No of Items', name: 'count',type:"number" },
          { label: 'Items Total', name: 'total',type:"number" },
          { label: 'Discount Amt', name: 'discount',type:"number" },
          // { label: 'Items Advance', name: 'advance',type:"number" },
          { label: 'Items Balance', name: 'balance',type:"number" },
          { label: 'Total Balance (Items + Fright) ', name: 'totalbalance',type:"number" },
         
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
              disabled={field.name !== 'advance'&&field.name!== 'discount'}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: (field.name !== 'advance'&& field.name!== 'discount') ? '#f0f0f0' : '#fff',
                cursor:( field.name !== 'advance'&&field.name!== 'discount') ? 'not-allowed' : 'text',
              }}
            />
          </div>
        ))}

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
            Generate PDF
          </button>
        </div>
      </form>
    </div>
  );
};

export default InvoiceForm;


