import React, { useEffect, useState } from 'react';
import { child, get, push, ref, set, update,runTransaction, query, orderByChild, equalTo,} from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

const Add_customer = ({role}) => {
  const {id}=useParams()
  const location = useLocation();
  const navigate=useNavigate()
  const [edit, setedit] = useState(false)
  let user=Cookies.get("user")
  
  const intialstate={
    shop: '',
    owner: '',
    address: '',
    outlet: 'Main',
    state: '',
    contact: '',
    gstin:'',
    type: 'Retailer',
    date: new Date(),
    remark:'',
    associate:Cookies.get("user")
  }
const [formData, setFormData] = useState(intialstate);
const [show, setshow] = useState(false)
const { showLoader, hideLoader } = useLoader();
const [locat, setLocat] = useState(null);
const [error, setError] = useState('');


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

const getRetailerById = async (retailerId,type) => {
  showLoader()
  
  try {
    const dbRef = ref(database);
    const snapshot = await get(child(dbRef, `customers/${retailerId}`));
    if (snapshot.exists()) {
      let e=snapshot.val()
      console.log("Retailer Data:", snapshot.val());
      setFormData(snapshot.val())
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

  // useEffect(() => {
  //   let balance=formData.total-formData.advance
  //   setFormData(prev => ({ ...prev, balance:parseFloat(balance.toFixed(2)) }));
  // }, [formData.advance,formData.total])



async function getNewCustomerId(database) {
  const counterRef = ref(database, "counter/customer_counter");

  let newId = "";

  await runTransaction(counterRef, (currentCounter) => {
    if (currentCounter === null) {
      return 748; // initialize if counter doesn't exist
    }
    return currentCounter + 1; // increment
  }).then((result) => {
    if (result.committed) {
      const newCounterValue = result.snapshot.val();
      newId = `CUST${String(newCounterValue).padStart(3, "0")}`;
    } else {
      throw new Error("Transaction not committed");
    }
  });

  return newId;
}

// Usage:
 // e.g. CUST001, CUST002, ...

 
const saveCustomer = async (userData) => {
  const {
    contact,
    owner,
    shop,
    type,
    address,
    outlet,
    state,
    Location,
    associate,
    gstin,
    remark,
  } = userData;

  if (!contact) return;

  // 🧹 Normalize contact (remove spaces & make consistent)
  const normalizedContact = contact.toString().trim();

  const customersRef = ref(database, "customers");

  // 🔍 Query Firebase for existing contact
  const contactQuery = query(
    customersRef,
    orderByChild("contact"),
    equalTo(normalizedContact)
  );

  const snapshot = await get(contactQuery);

  if (snapshot.exists()) {
    Swal.fire({
      title: "Warning!",
      text: `⚠️ Customer with contact ${normalizedContact} already exists.`,
      icon: "warning"
    });
    return; // Stop execution
  }

  // Generate new ID
  const customerId = await getNewCustomerId(database);

  const customerRef = ref(database, `customers/${customerId}`);

  try {
    await set(customerRef, {
      id: customerId,
      owner: owner?.trim(),
      shop: shop?.trim(),
      address,
      contact: normalizedContact, // ✅ Save normalized contact
      state,
      outlet: outlet==="OUT001"?'OUT001':null,
      type,
      gstin,
      remark,
      location: Location || null,
      createdBy: associate,
      createdAt: new Date().toISOString()
    });

    Swal.fire({
      title: "Successful!",
      text: `✅ Customer ${customerId} saved.`,
      icon: "success"
    });
    setFormData(intialstate);
  } catch (err) {
    console.error("❌ Error saving customer:", err);
  }
};

  const handleSubmit = async(e) => {
    e.preventDefault();
    showLoader()
    try {
       if(edit){ await update(ref(database, 'customers/'+ id),{...formData,id})
        Swal.fire({
          title: "Successful!",
          text: "Updated successfully!",
          icon: "success"
        });
        setFormData(intialstate);
        edit&&navigate('/customers_list')
      }else{
        await saveCustomer({...formData,Location:locat})
      }
      } catch (error) {
        console.error('Failed to save customer:', error);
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


  return (
     <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
      <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>{edit?"EDIT":"ADD"} CUSTOMER</h2>
      <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
       {[
  { label: 'Type', name: 'type',options:['Retailer','Customer'] },
  { label: 'Inventory', name: 'outlet',options:["Main",'OUT001'] },
  { label: formData.type==="Retailer"?'Shop Name':"Firm Name", name: 'shop' },
  { label: 'Name', name: 'owner' },
  { label: 'Contact', name: 'contact', type: 'tel' },
  { label: 'Address', name: 'address' },
  { label: 'State', name: 'state' },
  { label: 'GST', name: 'gstin' },
  { label: 'Remark', name: 'remark' },
].map((field, idx) => {
  if (field.name === 'shop' && formData.type === 'Customer') {
    return null;
  }
  if (field.name === 'outlet' && role!=='admin') {
    return null;
  }

  return (
    <div
      key={idx}
      style={{
        flex: '1 1 45%',
        display: 'flex',
        flexDirection: 'column',
        margin: '10px',
        minWidth: '280px',
      }}
    >
      <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>

      {field.options ? (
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
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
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
            SUBMIT
          </button>
        </div>
      </form>
    </div>
  );
}

export default Add_customer