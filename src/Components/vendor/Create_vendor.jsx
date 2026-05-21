import React, { useEffect, useState } from 'react';
import { child, get, push, ref, set, update } from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

const Create_vendor = () => {
  const {id}=useParams()
  const location = useLocation();
  const navigate=useNavigate()
  const [edit, setedit] = useState(false)
  let user=Cookies.get("user")
  
  const intialstate={
    owner: '',
    address: '',
    state: '',
    contact: '',
    gstin:'',
    date: new Date(),
    remark:'',
    associate:Cookies.get("user")
  }
const [formData, setFormData] = useState(intialstate);
const { showLoader, hideLoader } = useLoader();


// useEffect(() => {
//   if(id){
//     if (location.pathname.includes('/edit')) {
//       console.log('Edit page');
//       setedit(true)
//       getRetailerById(id,"edit")
//     } else if (location.pathname.includes('/repeat')) {
//       getRetailerById(id,"repeat")
//       console.log('Repeat page');
//     }
//   }
// }, [id])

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
  }finally{
    hideLoader()
  }
};
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  const saveCustomer = async (userData) => {
  console.log(userData)
    if (!userData.contact) return;
  
    const customerRef = ref(database, `vendors/${userData.contact}`);
  
    try {
      const snapshot = await get(customerRef);
      if (!snapshot.exists()) {
        await set(customerRef,userData);
        console.log();
         Swal.fire({
          title: "Successful!",
          text: `✅ Vendor ${userData.contact} saved.`,
          icon: "success"
        });
      } else {
        console.log(`⚠️ vendor ${userData.contact} already exists.`);
      }
    } catch (err) {
      console.error("❌ Error saving customer:", err);
    }finally {return}
  };
  const handleSubmit = async(e) => {
    e.preventDefault();
    showLoader()
    try {
        await saveCustomer(formData)
        setFormData(intialstate);
      } catch (error) {
        console.error('Error in placing order:', error);
      }finally{
        hideLoader()
      }
  };
  


  return (
     <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
    <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>{edit?"EDIT":""}CREATE VENDOR</h2>
      <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
        {[
        //   { label: 'Date', name: 'date', type: 'date' },
          { label: 'Seller Name', name: 'owner' },
          { label: 'Contact', name: 'contact',type:"tel" },
          { label: 'Address', name: 'address' },
          { label: 'State', name: 'state' },
          { label: 'GST', name: 'gstin' },
          { label: 'Bank Name', name: 'bankname' },
          { label: 'Branch', name: 'branch' },
          { label: 'A/c Number', name: 'acnumber',type:'number' },
          { label: 'IFSC Code', name: 'ifsc' },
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
              {(user ==="8lhkM4TnmubQb0GMKyXlhlJxFv52"||user ==="PY9LAOKTdycFyjEEKdR3KB1sXxb2")&&<option value="Vendor">Vendor</option>}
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

export default Create_vendor