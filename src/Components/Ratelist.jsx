import React, { useEffect, useState } from 'react'
import { useLoader } from '../loader/LoaderContext';
import { get, ref } from 'firebase/database';
import { database } from '../Database/firebase';

const Ratelist = () => {
     const { showLoader, hideLoader } = useLoader();
    const [products, setproducts] = useState([])
        useEffect(() => {
            (async() => {
                const userref=ref(database,'products')
                const res=await get(userref)
                console.log(Object.values(res.val()))
                    setproducts(Object.values(res.val()))
            })()
        }, [])
  return (
    <div style={{ maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 }}>
          <h2 style={{textAlign:'center'}}>📦 Stock Available</h2>
          <div style={{overflow:"auto"}}>
          <table width="100%" border={1} style={{ borderCollapse: "collapse" }}>
            <thead>
                <tr style={{ background: "#eee" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6 }}>Product</th>
                <th style={{ padding: 6 }}>B2B</th>
                <th style={{ padding: 6 }}>B2C</th>
                <th style={{ padding: 6 }}>Availabel</th>
                </tr>
            </thead>
            <tbody>
            {products.filter(item=>item.status).flatMap((product, index) =>{
            let loose = product?.loose??true
            if(loose){ 
                return(
                <tr key={index} style={{ textAlign: "center",background: index % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: 6 }}>{index+1}</td>
                    <td style={{ padding: 6,textAlign:'left' }}>{product.name}</td>
                    <td style={{ padding: 6 }}>{product.B2B||"NA"}/-</td>
                    <td style={{ padding: 6 }}>{product.B2C||"NA"}/-</td>
                    <td style={{ padding: 6,textAlign:'right', color: (product.current_stock ?? 0) <= 60 ? "red" : "green" }}>{product.current_stock?? 0} Kg</td>
                </tr>
                )
            }else{
                  return Object.entries(product.variants||{})
                   .sort((a, b) => parseFloat(a[1].size) - parseFloat(b[1].size)) // ascending by size
                   .filter(item=>item[1].status)
                .map(([variantKey, variantData], variantIndex) => (
                    <tr key={variantIndex} style={{ textAlign: "center",background: index % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: 6 }}>{index + 1}.{variantIndex + 1}</td>
                    <td style={{ padding: 6,textAlign:'left' }}>{product.name} ({variantKey})</td>
                    <td style={{ padding: 6 }}>{variantData.price||"NA"}/-</td>
                    <td style={{ padding: 6 }}>{variantData.price+5||"NA"}/-</td>
                    <td style={{ padding: 6,textAlign:'right', color: (variantData.order_stock ?? 0) <= 60 ? "red" : "green" }}>{variantData.order_stock?? 0} Kg</td>
                </tr>))
                }
          
                
                })}
            </tbody>
            </table>  
    </div>
    </div>
  )
}

export default Ratelist