import React, { useEffect, useState } from "react";
import { getDatabase, ref, onValue } from "firebase/database";

const StockAvailable = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const db = getDatabase();
    const productsRef = ref(db, "products");

    const unsubscribe = onValue(productsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const productList = Object.entries(data).map(([id, value]) => ({
          id,
          ...value
        }));
        setProducts(productList);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <div style={{maxWidth:800, padding: 20,margin:'auto' }}>
      <h2 style={{textAlign:'center'}}>📦 Stock Available</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead style={{ background: "#f2f2f2" }}>
          <tr>
            <th style={cell}>S No</th>
            <th style={cell}>Product</th>
            {/* <th style={cell}>Purchase</th>
            <th style={cell}>Sold</th> */}
            <th style={cell}>Current</th>
            {/* <th style={cell}>Variants</th> */}
          </tr>
        </thead>
        <tbody>
          {products.map((p,index) => (
            <tr key={p.id}>
              <td style={cell}>{index+1}</td>
              <td style={cell}>{p.name}</td>
              {/* <td style={cell}>{p.purchase_stock ?? 0} kg</td>
              <td style={cell}>{p.sold_stock ?? 0} kg</td> */}
              <td style={{ ...cell,textAlign:'right', color: (p.current_stock ?? 0) <= 60 ? "red" : "green" }}>
                {p.current_stock ?? 0} kg
              </td>
              {/* <td style={cell}>
                <ul style={{ margin: 0, padding: 0 }}>
                  {p.variants &&
                    Object.entries(p.variants).map(([variant, v]) => (
                      <li key={variant}>
                        {variant}: {v.purchase_stock ?? 0} bags
                      </li>
                    ))}
                </ul>
              </td> */}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const cell = {
  padding: "8px",
  border: "1px solid #ddd",
  textAlign: "left"
};

export default StockAvailable;
