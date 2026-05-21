import React, { useEffect, useState } from 'react'
import { get, onValue, ref, remove, update } from 'firebase/database'
import { useNavigate } from 'react-router-dom'
import { useLoader } from '../../loader/LoaderContext'
import Swal from 'sweetalert2'
import { database } from '../../Database/firebase'


const Stocks = () => {
    const navigate=useNavigate()
    const { showLoader, hideLoader } = useLoader();
const [products, setProducts] = useState([])
      useEffect(() => {
    const userRef = ref(database, 'products');
    const unsubscribe = onValue(userRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setProducts(Object.values(data));
        console.log(Object.values(data));
      } else {
        setProducts([]);
      }
    }, (error) => {
      console.error('Firebase error:', error);
    });

    // Cleanup the listener on unmount
    return () => unsubscribe();
  }, []);

    
  return (
    <div style={{ maxWidth: 840, margin: '0px auto',paddingBottom:40,background:"white",borderRadius:5 }}>
          {/* <h2 style={{textAlign:'center'}}>Stock List</h2> */}
          <div style={{overflow:"auto"}}>
          <table width="100%" border={1} style={{ borderCollapse: "collapse",fontSize:14 }}>
          

            <thead>
              <tr style={{ backgroundColor: "#2d3748", color: "#fff" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6 }}>Description</th>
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
                <td colSpan="2" style={{ padding: 6}}>
                  <div style={{display:'flex',alignItems:'center'}}>
                       {/* <div
                      className={`switch ${product.status ? 'on' : ''}`}
                      onClick={() => toggleSwitch(product.product_id, product.status)}
                      style={{ marginRight: 10 }}
                    >
                      <div className="slider"></div>
                    </div> */}
                    <span>{product.name}</span>
                    {/* <i
                    onClick={() => navigate(`/edit_product/${product.product_id}`)}
                    style={{ marginLeft: 10, fontSize: 12, cursor: 'pointer' }}
                    className='fa fa-pen'
                    /> */}
                    <span style={{marginLeft:20,fontSize:12,color:'gray'}}> (GST: {product.gst}% )</span>
                  </div>
                </td>
                {/* <td colSpan="1" style={{ padding: 6 }}>Loose</td> */}
                <td colSpan="1" style={{ padding: 6, textAlign: "center",backgroundColor:"yellow", color:'inherit' }}>
                    {actualLooseStock} kg (L)
                </td>
                </tr>,

                // 🔸 Variant rows
                ...Object.entries(product.variants||{})
                .sort((a, b) => parseFloat(a[1].size) - parseFloat(b[1].size)) // ascending by size
                .map(([variantKey, variantData], variantIndex) => (
                    <tr key={`${product.product_id}-${variantKey}`} style={{ textAlign: "center",fontSize:13,background: variantIndex % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: 6 }}>{productIndex + 1}.{variantIndex + 1}</td>
                    <td
                        // onClick={() => navigate(`/transaction/${product.product_id}/${variantData.size}`)}
                        style={{ padding: 6, cursor: "pointer",textAlign:'left' }}
                    >
                        {product.name} - {variantKey} <span className={`w-2.5 h-2.5 rounded-full inline-block ${variantData.status ? "bg-green-300" : "bg-red-300"}`}></span>
                    </td>
                    <td style={{ padding: 6 }}>{variantData.current_stock}</td>
                    <td style={{ padding: 6 }}>{(variantData.current_stock || 0) * variantData.size || 0} Kg</td>
                    </tr>
                ))
            ];
            })}


            </tbody>
            </table>

              </div>
    
        </div>
  )
}

export default Stocks

  