import React, { useEffect, useState } from 'react';
import { database } from '../Database/firebase';
import { child, get, push, ref, update } from 'firebase/database';
import { useLoader } from '../loader/LoaderContext';
import Swal from 'sweetalert2';

const Profile = ({user}) => {
     const intialstate={
        name: '',
        email: '',
        address: '',
        state: '',
        contact: '',
        aadhar: '',
        pan: '',
        bank: '',
        account: '',
        ifsc: '',
        branch: '',
      }
    const [formData, setFormData] = useState(intialstate);
    const { showLoader, hideLoader } = useLoader();

    
    const getuserById = async () => {
      showLoader()
      try {
        const dbRef = ref(database);
        const snapshot = await get(child(dbRef, `users/${user}`));
        if (snapshot.exists()) {
          let e=snapshot.val()
          console.log("User Data:", snapshot.val());
          setFormData({...formData,...snapshot.val()})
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

    useEffect(() => {
     getuserById()
    }, [user])
    

    const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async(e) => {
      e.preventDefault();
      console.log(formData)
      showLoader()
      try {
          await update(ref(database, `users/${user}/`),{...formData})
          Swal.fire({
            title: "Successful!",
            text: "Updated successfully!",
            icon: "success"
          });
        } catch (error) {
          console.error('Error in placing order:', error);
        }finally{
          hideLoader()
        }
    };
    
  return (
    <div style={{maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 ,fontSize:12}}>
       <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
       <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
        <div style={{ width: '100%', margin: '10px' }}>
         <h2>Personal Details :</h2>
        </div>
        {[
          { label: 'Name', name: 'name' },
          { label: 'Email ID', name: 'email',type:"email" },
          { label: 'Contact', name: 'contact',type:"tel" },
          { label: 'Aadhar No', name: 'aadhar'},
          { label: 'PAN', name: 'pan'},
          { label: 'Address', name: 'address' },
          { label: 'District', name: 'district' },
          { label: 'State', name: 'state' },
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
                type={field.type||'text'}
                maxLength={
                    field.name === 'aadhar'
                    ? 12
                    : field.name === 'pan'
                    ? 10
                    : undefined
                }
                pattern={
                    field.name === 'tel'
                    ? '[6-9]{1}[0-9]{9}'
                    : field.name === 'aadhar'
                    ? '^[2-9]{1}[0-9]{11}$'
                    : field.name === 'pan'
                    ? '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
                    : undefined
                }
                name={field.name}
                disabled={field.name === 'email'}
                value={formData[field.name]}
                onChange={handleChange}
                style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                    backgroundColor: field.name === 'email' ? '#f0f0f0' : '#fff',
                    cursor: field.name === 'email' ? 'not-allowed' : 'text',
                }}
                />

          </div>
        ))}
        <div style={{ width: '100%', margin: '10px' }}>
         <h2>Account Details :</h2>
        </div>
        {[
          { label: 'Bank', name: 'bank' },
          { label: 'Account No.', name: 'account',type:"number" },
          { label: 'IFSC Code', name: 'ifsc'},
          { label: 'Branch', name: 'branch'},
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
              pattern={field.type === "tel" ? "[6-9]{1}[0-9]{9}" : undefined}
              name={field.name}
              disabled={field.name==="email"}
              value={formData[field.name]}
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor:
                    field.name === 'email' ? '#f0f0f0' : '#fff',
                cursor:
                    field.name === 'email'? 'not-allowed' : 'text',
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
            SUBMIT
          </button>
        </div>
    </form>
    </div>
  )
}

export default Profile