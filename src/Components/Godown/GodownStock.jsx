import React, { useEffect, useState } from 'react'
import { get, ref } from 'firebase/database';
import { useLoader } from '../../loader/LoaderContext';
import { database } from '../../Database/firebase';

const GodownStock = () => {
     const { showLoader, hideLoader } = useLoader();
    const [products, setproducts] = useState([])
        useEffect(() => {
            (async() => {
                showLoader()
                try{
                    const userref=ref(database,'warehouses/warehouse_inventory')
                    const res=await get(userref)
                    console.log(Object.values(res.val()))
                    setproducts(Object.values(res.val()))
                }catch(err){
                    console.error("Error fetching warehouse inventory:", err);
                }   finally{
                    hideLoader()
                }
            })()
        }, [])

  return (
    <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
          <h2 style={{textAlign:'center'}}>📦 Godown Stock Available</h2>
          <div style={{overflow:"auto"}}>
          <table width="100%" border={1} style={{ borderCollapse: "collapse" }}>
            <thead>
                <tr style={{ background: "black" ,textAlign:'center',color:'white'}}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6,textAlign:'left' }}>Product</th>
                <th style={{ padding: 6 }}>Availabel</th>
                </tr>
            </thead>
            <tbody>
            {products.flatMap((product, index) =>{
                const looseStock = product?.loose_stock || 0;
               
                return (
                <>
                <tr
                            key={`${index}-0`}
                            style={{
                            textAlign: "center",
                            background: '#f2f2f2',
                            }}
                        >
                            <td style={{ padding: 6 }}>
                            {index + 1}.0
                            </td>

                            <td style={{ padding: 6, textAlign: "left" }}>
                            {product.name} {product.loose&&<strong>(Loose)</strong>}
                            </td>

                            <td
                            style={{
                                padding: 6,
                                textAlign: "center",
                                color:looseStock  === 0 ? "red" : "green",
                                fontWeight: "bold",
                            }}
                            >
                            {looseStock} Kg
                            </td>
                        </tr>
                    {Object.entries(product?.variants || {}).map(
                    ([variantKey, variant], variantIndex) => {
                        const bags = variant?.stock || 0;
                        return (
                        <tr
                            key={`${index}-${variantIndex}`}
                            style={{
                            textAlign: "center",
                            background:"#fff"
                            }}
                        >
                            <td style={{ padding: 6 }}>
                            {index + 1}.{variantIndex + 1}
                            </td>

                            <td style={{ padding: 6, textAlign: "left" }}>
                            {product.name} <strong>({variantKey})</strong>
                            </td>

                            <td
                            style={{
                                padding: 6,
                                textAlign: "center",
                                color: bags === 0 ? "red" : "green",
                                fontWeight: "bold",
                            }}
                            >
                            {bags} Bags 
                            </td>
                        </tr>
                        );
                        
                    }
                    
                    )
                    }
                    
                </>
                );
            })}
            </tbody>
            </table>  
    </div>
    </div>
  )
}

export default GodownStock