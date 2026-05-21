import React, { useEffect, useState } from 'react';
import { database } from '../Database/firebase';
import { child, get, push, ref, set, update } from 'firebase/database';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLoader } from '../loader/LoaderContext';
import Swal from 'sweetalert2';


const Add_product = () => {
  const navigate=useNavigate()
  const {id}=useParams()
  const location = useLocation();
  const [edit, setedit] = useState(false)
  const intialstate={
    name: '',
    hsn: '',
    B2B: '',
    B2C: '',
    gst: '',
    loose:true,
    variants:{} 
  }
const [formData, setFormData] = useState(intialstate);
const { showLoader, hideLoader } = useLoader();


useEffect(() => {
  if(id){
    if (location.pathname.includes('/edit_product')) {
      console.log('Edit page');
      setedit(true)
      getproduct(id,"edit")
    }
  }
}, [id])

const getproduct=async()=>{
    showLoader()
    const ProductRef=ref(database,`products/${id}`)
    const res=await get(ProductRef)
    console.log(res.val())
    setFormData(res.val())
    setVariants(res.val().variants)
    hideLoader()
}



  
  const handleChange = (e) => {
  const { name, value } = e.target;
  setFormData(prev => ({
    ...prev,
    [name]: name === 'name' ? value.toUpperCase() : value
  }));
};
  const handlevariant = (e) => {
    const { name, value } = e.target;
    setNewVariant(prev => ({ ...prev, [name]: value }));
  };
  const [variants, setVariants] = useState({});

  const [newVariant, setNewVariant] = useState({ size: "1", current_stock: "0", price: "" });

  const handleAddVariant = () => {
    if (!newVariant.size) return alert("Size is required");
    if (variants[newVariant.size]) return alert("Variant already exists");
    
    setVariants(prev => ({
      ...prev,
      [`${newVariant.size}kg`]: {
        size: newVariant.size,
        current_stock: parseInt(newVariant.current_stock || 0),
        price: parseFloat(newVariant.price || 0)
      }
    }));

    setNewVariant({ size: "1", current_stock: "0", price: "" });
  };

  const handleRemoveVariant = (key) => {
    const variant = variants[key];
    if (variant.current_stock > 0) {
      alert(`Cannot remove '${variant.size}kg' variant — stock must be 0.`);
     Swal.fire({
                    title: "Error!",
                    text: `Cannot remove '${variant.size}kg' variant — stock must be 0.`,
                    icon: "error"
                  }); 
      return;
    }
    const newVariants = { ...variants };
    delete newVariants[key];
    setVariants(newVariants);
  };

  const handleSubmit = async(e) => {

    e.preventDefault();
    showLoader()
    try {

        const newPostKey = edit?id:push(child(ref(database), 'products/')).key;
        await update(ref(database, 'products/'+ newPostKey+'/'),{...formData,variants,product_id:newPostKey})
           Swal.fire({
                    title: "Successful!",
                    text: "Product is Added Successfullly.",
                    icon: "success"
                  });
        setFormData(intialstate)
        setVariants({})
        edit&&navigate('/stock')
        console.log('updated')
      } catch (error) {
        console.error('Error adding retailer:', error);
      }finally{
        hideLoader()
      }
  };

  const handlePriceChange = (key, field, value) => {
    setVariants(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: field === 'price'? Number(value) : value
      }
    }));
  };



  return (
    <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
       <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:180}} src='/logo.png' alt='logo'/>
      </div>
      <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>{edit?"EDIT":"ADD"} PRODUCTS</h2>
      <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        
        {/* Basic fields */}
        {[
          { label: 'Product Name', name: 'name' },
          { label: 'HSN', name: 'hsn' },
          { label: 'B2B', name: 'B2B',type:'number' },
          { label: 'B2C', name: 'B2C',type:'number' },
          { label: 'GST', name: 'gst',type:'number' },
          { label: 'IF', name: 'loose' },
        ].map((field, idx) => {
          if(edit&&field.name==="loose") return

          return(
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
             {field.name === 'loose' ? (
             <label style={{ fontWeight: 'bold',padding:'10px 0px'}}> 
             <input
                type="checkbox"
                name={field.name}
                checked={Boolean(formData[field.name])}
                onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  [field.name]: e.target.checked, // true or false
                }))
                }
                style={{
                  width: '14px',
                  height: '14px',
                  cursor: 'pointer',
                  marginRight:10
                }}
              />Want To Sell Loose</label>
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
        )})}
        <div style={{ width: '100%', margin: '10px' }}>
          <h3>Variants</h3>
        </div>
        {[
          { label: 'Size', name: 'size' },
          { label: 'Price', name: 'price' },
        ].map((field, idx) => (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'size' ? (
            <select
              name={field.name}
              value={newVariant[field.name]}
              onChange={handlevariant}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              {['1','5','10','25','26','30','50'].map((item,idx)=>(<option key={idx} value={item}>{item} Kg</option>))}
              
            </select>
          ) : (
            <input 
              type={field.type || 'text'}
              name={field.name}
              value={newVariant[field.name]}
              onChange={handlevariant}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            />)}
          </div>
        ))}
        <div style={{ width: '100%', textAlign: 'left', marginBottom: '20px' }}>
          <button
            type="button"
            onClick={handleAddVariant}
            style={{
              backgroundColor: '#2196F3',
              color: 'white',
              padding: '8px 16px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              margin:10
            }}
          >
            + Add Variant
          </button>
          </div>

        <div style={{width:'100%',margin: '10px' }}>
      <h3>Manage Variants</h3>
      <table border={1} style={{ borderCollapse: 'collapse', width: '100%',textAlign:"center" }}>
        <thead>
          <tr style={{ background: '#eee' }}>
            <th style={{padding:5}}>Size</th>
            <th style={{padding:5}}>Stock</th>
            <th style={{padding:5}}>Price</th>
            <th style={{padding:5}}>Action</th>
            {!edit&&<th style={{padding:5}}>Remove</th>}
          </tr>
        </thead>
        <tbody>
          {variants&&Object.entries(variants).map(([key, variant]) => (
            <tr key={key}>
              <td style={{padding:5}}>{variant.size} Kg</td>
              <td style={{padding:5}}>{variant.current_stock}</td>
              <td style={{ width: '1%', whiteSpace: 'nowrap' }}>
                <input
                    type="number"
                    value={variant.price}
                    style={{ padding: 5, maxWidth: 190,textAlign:'center' }}
                    onChange={e => handlePriceChange(key, 'price', e.target.value)}
                />
                </td>
              <td style={{padding:3,textAlign:'center'}}>
                  <div style={{ display: 'flex', alignItems: 'center',justifyContent:'center' }}>
                <div
                  className={`switch ${variant.status ? 'on' : ''}`}
                  onClick={() => handlePriceChange(key, 'status', !variant.status)}
                  style={{ marginRight: 10 }}
                >
                  <div className="slider"></div>
                </div>
              </div>
              </td>
              {!edit&&<td style={{padding:3,textAlign:'center'}}>
                <button type='button' style={{padding:2}} onClick={() => handleRemoveVariant(key)}>Remove</button>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>

      {/* <pre style={{ background: '#f9f9f9', padding: 10, marginTop: 20 }}>
        {JSON.stringify(variants, null, 2)}
      </pre> */}
    </div>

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

export default Add_product


