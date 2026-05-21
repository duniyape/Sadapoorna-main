import React, { useEffect, useState } from 'react'
import { database } from '../Database/firebase'
import { get, onValue, ref, remove, update } from 'firebase/database'
import { useNavigate } from 'react-router-dom'
import { useLoader } from '../loader/LoaderContext'
import Swal from 'sweetalert2'


const Stocks = () => {

    const navigate=useNavigate()
    const { showLoader, hideLoader } = useLoader();
const [outlet, setoutlet] = useState([])
const [products, setProducts] = useState([])
const [activetab, setactivetab] = useState('main stock')
    useEffect(() => {
      const getData = async () => {
        showLoader();
        try {
          const userRef = ref(database, 'products');
          const outletRef = ref(database, 'outlets/inventory/OUT001');
          const snapshot = await get(userRef);
          const snapshot1 = await get(outletRef);
          if (snapshot.exists()) {
            setProducts(Object.values(snapshot.val()));
          }
          if (snapshot1.exists()) {
            setoutlet(Object.values(snapshot1.val()))
            console.log(snapshot1.val());
          }
        } catch (error) {
          console.error(error);
        } finally {
          hideLoader();
        }
      }
      getData();
    }, []);

    const toggleSwitch = async(id,toggle) => {
      const userRef = ref(database, `products/${id}`);
      await update(userRef, { status: !toggle });
      Swal.fire({
                title: "Updated!",
                text: "Status Updated successfully!",
                icon: "success",
                timer:1000
              });
    };

    
  return (
    <div style={{ maxWidth: 1400, margin: '0px auto', padding: '20px',background:"white",borderRadius:5 }}>
          <h2 className='uppercase text-center'>Stock</h2>
          <div style={{display:'flex',justifyContent:'center',marginBottom:20,gap:10}}>
            <button
              onClick={() => setactivetab('main stock')}
              style={{
                padding: '10px 20px',
                fontWeight:'bold',
                backgroundColor: activetab === 'main stock' ? '#2d3748' : '#e2e8f0',
                color: activetab === 'main stock' ? '#fff' : '#000',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Main Stock
            </button>
            <button
              onClick={() => setactivetab('outlet stock')}
              style={{
                padding: '10px 20px',
                fontWeight:'bold',
                backgroundColor: activetab === 'outlet stock' ? '#2d3748' : '#e2e8f0',
                color: activetab === 'outlet stock' ? '#fff' : '#000',
                border: 'none', 
                borderRadius: '5px',
                cursor: 'pointer'
              }}  
            >
              Outlet Stock
            </button>
          </div>
          <div style={{overflow:"auto"}}>
         {activetab==="main stock"&&<table width="100%" border={1} style={{ borderCollapse: "collapse" }}>
            <colgroup>
              <col style={{ backgroundColor: "#f9fafb" }} /> {/* S.No */}
              <col style={{ backgroundColor: "#f9fafb" }} /> {/* Description */}
              <col span="2" style={{ backgroundColor: "#e6f4ea" }} /> {/* Purchased */}
              <col span="2" style={{ backgroundColor: "#fdecea" }} /> {/* Sold */}
              <col span="2" style={{ backgroundColor: "#fff4e5" }} /> {/* Returned */}
              <col style={{ backgroundColor: "#e8f0fe" }} /> {/* Bag Opened */}
              <col span="2" style={{ backgroundColor: "#eef2f7" }} /> {/* Current */}
            </colgroup>

            <thead>
              <tr style={{ backgroundColor: "#2d3748", color: "#fff" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6 }}>Description</th>
                <th style={{ padding: 6 }}>Purchased Stock (BAGS)</th>
                <th style={{ padding: 6 }}>Purchased Stock (IN KG)</th>
                <th style={{ padding: 6 }}>Sold Stock (BAGS)</th>
                <th style={{ padding: 6 }}>Sold Stock (IN KG)</th>
                <th style={{ padding: 6 }}>Return Stock (BAGS)</th>
                <th style={{ padding: 6 }}>Return Stock (IN KG)</th>
                <th style={{ padding: 6 }}>Bag Opened</th>
                <th style={{ padding: 6 }}>Current Stock (BAGS)</th>
                <th style={{ padding: 6 }}>Current Stock (IN KG)</th>
              </tr>
            </thead>

            <tbody>
            
                {products.flatMap((product, productIndex) => {
            // 👉 Calculate total purchased and sold in KG
            let totalPurchasedKg = 0;
            let totalSoldKg = 0;
            let totalReturnKg = 0;
            let totalcurrentKg = 0;

            Object.values(product.variants||{}).forEach(variant => {
                const size = variant.size || 0;
                totalPurchasedKg += (variant.purchase_stock || 0) * size;
                totalSoldKg += (variant.sold_stock || 0) * size;
                totalReturnKg += (variant.return_stock || 0) * size;
                totalcurrentKg += (variant.current_stock || 0) * size;
            });

            const expectedLooseStock = (totalPurchasedKg+totalReturnKg) - (totalSoldKg+totalcurrentKg);
            const actualLooseStock = product.loose_stock || 0;
            const isMismatch = expectedLooseStock !== actualLooseStock;

            return [
                // 🔸 Product header row with loose stock
                <tr key={`product-${product.product_id}`} style={{ background: "#f5f5f5", fontWeight: 'bold' }}>
                <td colSpan="1" style={{ padding: 6,textAlign:'center' }}>{productIndex + 1}</td>
                <td colSpan="8" style={{ padding: 6}}>
                  <div style={{display:'flex',alignItems:'center'}}>
                       <div
                      className={`switch ${product.status ? 'on' : ''}`}
                      onClick={() => toggleSwitch(product.product_id, product.status)}
                      style={{ marginRight: 10 }}
                    >
                      <div className="slider"></div>
                    </div>
                    <span>{product.name}</span>
                    <i
                    onClick={() => navigate(`/edit_product/${product.product_id}`)}
                    style={{ marginLeft: 10, fontSize: 12, cursor: 'pointer' }}
                    className='fa fa-pen'
                    />
                    <span style={{marginLeft:20,fontSize:12,color:'gray'}}> (GST: {product.gst}% )</span>
                  </div>

                  
                   
                </td>
                <td colSpan="1" style={{ padding: 6 }}>Loose</td>
                <td colSpan="1" style={{ padding: 6, textAlign: "center",backgroundColor:"yellow", color:'inherit' }}>
                    {actualLooseStock} kg
                </td>
                </tr>,

                // 🔸 Variant rows
                ...Object.entries(product.variants||{})
                .sort((a, b) => parseFloat(a[1].size) - parseFloat(b[1].size)) // ascending by size
                .map(([variantKey, variantData], variantIndex) => (
                    <tr key={`${product.product_id}-${variantKey}`} style={{ textAlign: "center" }}>
                    <td style={{ padding: 6 }}>{productIndex + 1}.{variantIndex + 1}</td>
                    <td
                        onClick={() => navigate(`/transaction/${product.product_id}/${variantData.size}`)}
                        style={{ padding: 6, cursor: "pointer" }}
                    >
                        {product.name} - {variantKey} <span className={`w-2.5 h-2.5 rounded-full inline-block ${variantData.status ? "bg-green-300" : "bg-red-300"}`}></span>
                    </td>
                    <td style={{ padding: 6 }}>{variantData.purchase_stock || 0}</td>
                    <td style={{ padding: 6 }}>{(variantData.purchase_stock || 0) * variantData.size || 0} Kg</td>
                    <td style={{ padding: 6 }}>{variantData.sold_stock || 0}</td>
                    <td style={{ padding: 6 }}>{(variantData.sold_stock || 0) * variantData.size || 0} Kg</td>
                    <td style={{ padding: 6 }}>{variantData.return_stock || 0}</td>
                    <td style={{ padding: 6 }}>{(variantData.return_stock || 0) * variantData.size || 0} Kg</td>
                    <td style={{
                        background: '#bcfeff',
                        padding: 6
                    }}>
                        {variantData.open_stock || 0}
                    </td>
                    <td style={{ padding: 6 }}>{variantData.current_stock}</td>
                    <td style={{ padding: 6 }}>{(variantData.current_stock || 0) * variantData.size || 0} Kg</td>
                    </tr>
                ))
            ];
            })}


            </tbody>
            </table>

} 

{
          activetab==="outlet stock"&& <table width="100%" border={1} style={{ borderCollapse: "collapse",maxWidth: '960px', margin: '20px auto' }}>
            <thead>
                <tr style={{ background: "#eee" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6,textAlign:'left' }}>Product</th>
                <th style={{ padding: 6 }}>Qty (Bags)</th>
                <th style={{ padding: 6,textAlign:'right' }}>Availabel (KG)</th>
                </tr>
            </thead>
            <tbody>
            {outlet.flatMap((product, index) =>{
                return [
                 <tr className='bg-slate-200'>
                    <td style={{ padding: 6 ,textAlign:'center' }}>{index+1}</td>
                    <td style={{ padding: 6,textAlign:'left' }}>{product.name}</td>
                    <td style={{ padding: 6,textAlign:'center',fontWeight:'bold'}}>Loose Stock </td>
                    <td style={{ padding: 6,textAlign:'right', color: (product.current_stock ?? 0) === 0 ? "red" : "green" }}>{product.loose_stock?? 0} Kg</td>
                 </tr>,
                   ...Object.entries(product.variants||{})
                   .sort((a, b) => parseFloat(a[1].size) - parseFloat(b[1].size)) // ascending by size
                .map(([variantKey, variantData], variantIndex) => (
                    <tr key={variantIndex} style={{ textAlign: "center",background: variantIndex % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: 6 }}>{index + 1}.{variantIndex + 1}</td>
                    <td style={{ padding: 6,textAlign:'left' }}>{product.name} ({variantKey})</td>
                    <td style={{ padding: 6,textAlign:'center' }}>{variantData.current_stock}</td>
                    <td style={{ padding: 6,textAlign:'right', color: (variantData.current_stock || 0) === 0 ? "red" : "green" }}>{variantData.current_stock*variantData.size|| 0} Kg</td>
                </tr>))]
                })}
            </tbody>
            </table>
}
             </div>
    
        </div>
  )
}

export default Stocks

  