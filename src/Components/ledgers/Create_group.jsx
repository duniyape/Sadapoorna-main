import React, { useEffect, useState } from 'react'
import { Link} from "react-router";
import { getDatabase, ref, onValue ,get , update} from "firebase/database";

const db=getDatabase()
const Create_group = () => {
    const [list, setlist] = useState([])
     const intialstate={
    groupname: '',
    grouptype: '',
  }
const [formData, setFormData] = useState(intialstate);

useEffect(() => {
  const groupRef = ref(db, "accounting/Groups");

  const unsubscribe = onValue(groupRef, (snapshot) => {
    if (snapshot.exists()) {
      console.log(snapshot.val())
      setlist(Object.values(snapshot.val()));
    } else {
      setlist({});
    }
  });

  // Optional: cleanup listener on component unmount
  return () => unsubscribe();
}, []);
    
const handleChange = (e) => {
const { name, value } = e.target;
setFormData(prev => ({ ...prev, [name]: value }));
};

const handleSubmit = async (e) => {
  e.preventDefault(); // Correct capitalization
    const groupRef = ref(db, "accounting/Groups");
    const snapshot = await get(groupRef);
    const existing = snapshot.exists() ? snapshot.val() : null;

    let mcode;
    if (existing) {
      const count = Object.keys(existing).length + 1;
      mcode = "G" + count;
    } else {
      mcode = "G1";
    }

    const newGroupRef = ref(db, `accounting/Groups/${mcode}`);
    await update(newGroupRef, {
      Pushkey: mcode,
      GroupName: formData.groupname,
      GroupType: formData.grouptype,
    });
    setFormData(intialstate)
};

  return (<>
<Link to={'/'}><div style={{
    background:'#249CA2',
    height:50,
    width:'100%',
    display:'flex',
    alignItems:'center',
    color:'white',
    gap:10,
    marginBottom:10
    }}> <i style={{paddingLeft:20}} class="fa-solid fa-arrow-left"></i>
    <label style={{fontWeight:700,fontSize:12,color:'white'}}>Back</label>
</div>
</Link>
<div style={{ maxWidth: 960, fontFamily: "Arial" ,fontSize:12,margin:'auto'}}>
 <h2 style={{ textAlign: "center" }}>CREATE GROUP</h2>

   <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between',borderRadius:5 ,margin:"10px 0"}}>
        
        {/* Basic fields */}
        {[
          { label: 'Group Type', name: 'grouptype' },
          { label: 'Group Name', name: 'groupname' },
        ].map((field, idx) => (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'grouptype' ? (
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
            ><option value={''} >select</option>
              <option >Income</option>
              <option >Assets</option>
              <option >Expenditure</option>
              <option >Liabilities</option>
            </select>
          ) : (
            <input
              required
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
        <div style={{ width: '100%', textAlign: 'center',display:'grid',placeItems:'center'}}>
          <button
            type="submit"
            style={{
              backgroundColor: '#249CA2',
              color: 'white',
              padding: '8px 30px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            SUBMIT
          </button>
        </div>
</form>
        {/* Ledger Table */}
<div style={{ border: "1px solid #ccc", borderRadius: "10px", overflow: "hidden" }}>
  <table style={{ width: "100%", borderCollapse: "collapse" }}>
    <thead>
      <tr style={{ background: "#f4f4f4", fontWeight: "bold" }}>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>S No</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Group Name</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Group Type</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Edit</th>
      </tr>
    </thead>
    <tbody>
      {list.length > 0 ? (
        list.map((item, index) => (
          <tr
            key={index}
            style={{
              background: index % 2 === 0 ? "#fff" : "#f9f9f9",
            }}
          >
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{index + 1}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.GroupName}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.GroupType}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>
              <i className="fa fa-pen" />
            </td>
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan="4" style={{ padding: "10px", textAlign: "center" }}>No Products found</td>
        </tr>
      )}
    </tbody>
  </table>
</div>


</div>
</>)
}

export default Create_group