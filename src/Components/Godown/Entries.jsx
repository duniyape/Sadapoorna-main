import { get, orderByChild, query, ref, startAt } from "firebase/database";
import React, { useEffect, useState } from "react";
import { database } from "../../Database/firebase";

const OrdersList = () => {
const [orders, setorders] = useState([])
const [list, setlist] = useState([])
const [show, setshow] = useState(false)
const [consolidated, setConsolidated] = useState([])

useEffect(() => {
  const fetchOrders = async () => {
    try {
      const today = new Date();
      const lastWeek = new Date();
      lastWeek.setDate(today);
      const lastWeekISO = lastWeek.toISOString();

      // Fetch retailers/orders
      const retailersRef = ref(database, "retailers");
      const retailQuery = query(
        retailersRef,
        orderByChild("billingdate"),
        startAt(lastWeekISO)
      );
      const snapshotRetail = await get(retailQuery);

      let deliveredAggregated = {};
      if (snapshotRetail.exists()) {
        const dataRetail = Object.values(snapshotRetail.val());
        const filteredList = dataRetail.filter(
          item => item.status === "Completed" || item.status === "Returned"
        );

        const allItems = filteredList.flatMap(order =>
          order.items.map(item => ({ ...item, status: order.status }))
        );

        deliveredAggregated = allItems.reduce((acc, item) => {
          if (!item.product_id || !item.pkg) return acc;

          const key = `${item.product_id}${item.pkg}`;
          if (!acc[key]) {
            acc[key] = {
              product_id: item.product_id,
              description: item.description,
              pkg: item.pkg,
              delivered_bags: 0,
              returned_bags: 0,
              warehouse_out: 0,
              warehouse_in: 0,
            };
          }
            if (item.status === "Completed") {
              acc[key].delivered_bags += Number(item.bags || 0);
            } else {
              acc[key].returned_bags += Number(item.bags || 0);
            }
         
          return acc;
        }, {});
      }

      // Fetch warehouse orders
      const ordersRef = ref(database, "warehouses/orders");
      const warehouseQuery = query(
        ordersRef,
        orderByChild("created_at"),
        startAt(lastWeekISO)
      );
      const snapshotWarehouse = await get(warehouseQuery);

      if (snapshotWarehouse.exists()) {
        const dataWarehouse = Object.values(snapshotWarehouse.val());
        console.log(dataWarehouse)
        setorders(dataWarehouse.sort((a,b)=>new Date(b.created_at)- new Date(a.created_at)))
        const allItems = dataWarehouse.flatMap(order =>
          order.products.map(item => ({ ...item, mode: order.mode }))
        );
       
          allItems.forEach(item => {
            const key = item.uniqueKey;
            if (!deliveredAggregated[key]) {
              deliveredAggregated[key] = {
                product_id: item.itemCode,
                description: item.name,
                pkg: item.weight,
                delivered_bags: 0,
                returned_bags: 0,
                warehouse_out: 0,
                warehouse_in: 0,
              };
            }
            if(item.mode==='OUT'){
              deliveredAggregated[key].warehouse_out += Number(item.quantity || 0);
            }else {
              deliveredAggregated[key].warehouse_in += Number(item.quantity || 0);
            }
          });
      }


      // Compute difference
      const consolidated = Object.values(deliveredAggregated).map(item => ({
        ...item,
        diff_bags:  (item.warehouse_out-item.warehouse_in) - (item.delivered_bags-item.returned_bags),
      }));

      console.log("Consolidated Report:", consolidated);
      console.log(deliveredAggregated)
      // Optionally save in state
      setConsolidated(consolidated);

    } catch (error) {
      console.error("Error fetching last week data:", error);
    }
  };

  fetchOrders();
}, []);


  if(show) return <InlineCssProductTable productData={consolidated} back={setshow}/>

  return (
    <div style={containerStyle}>
      <h2 style={{ marginBottom: '1.5rem', color: '#2d3748' }}>Warehouse Orders - <button
            onClick={() => setshow(true)}
            style={{
              padding: '6px 12px',
              backgroundColor: '#007BFF',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              margin:10
            }}
          >Track Stock
          </button></h2>
      {orders.length>0&&orders.map((order) => (
        <div key={order.id} style={cardStyle}>
          {/* Order Header */}
          <div style={headerStyle}>
            <div>
              {/* <h3 style={orderIdStyle}>Order ID: {order.id}</h3> */}
              <p style={detailStyle}>
                <strong>Created At:</strong> {new Date(order.created_at).toLocaleString("en-IN")}
              </p>
              <p style={detailStyle}>
                <strong>Associate:</strong> {order.name}
              </p>
              <p style={detailStyle}>
                <strong>{order.mode==="IN"?"From":"To"}:</strong> {order.over}
              </p>
               <p style={detailStyle}>
                <strong>Remark:</strong> {order.remark || "N/A"}
              </p>
            </div>
            <span style={statusBadgeStyle(order.mode)}>{order.mode}</span>
          </div>

          {/* Products Table */}
          <div style={{ overflow: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr style={tableHeaderStyle}>
                <th style={cellStyle}>Name</th>
                <th style={cellStyle}>Package</th>
                <th style={cellStyle}>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {order?.products?.map((product) => (
                <tr key={product.uniqueKey}>
                  <td style={cellStyle}>{product.name}</td>
                  <td style={cellStyle}>{product.weight} kg</td>
                  <td style={cellStyle}>{product.quantity} Bags</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      ))}
    </div>
  );
};


 // Centralized Inline CSS styles
  const containerStyle = {
    fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    backgroundColor: '#f5f7fa',
    padding: '2rem',
    minHeight: '100vh',
  };

  const cardStyle = {
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
    marginBottom: '20px',
    padding: '20px',
    transition: 'transform 0.2s ease-in-out',
    // Hover effect
    ':hover': {
      transform: 'translateY(-5px)',
    },
  };

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
    borderBottom: '1px dashed #e2e8f0',
    paddingBottom: '1rem',
  };

  const orderIdStyle = {
    fontSize: '1.4rem',
    fontWeight: '600',
    color: '#1a202c',
    margin: 0,
  };

  const detailStyle = {
    fontSize: '0.9rem',
    color: '#718096',
    margin: '4px 0',
  };

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.8rem',
  };

  const tableHeaderStyle = {
    backgroundColor: '#edf2f7',
    color: '#4a5568',
    textAlign: 'left',
  };

  const cellStyle = {
    padding: '12px 15px',
    borderBottom: '1px solid #e2e8f0',
  };
  
  const statusBadgeStyle = (mode) => ({
    padding: '4px 12px',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '0.8rem',
    color: '#fff',
    backgroundColor: mode === 'IN' ? '#38a169' : '#e53e3e',
  });

export default OrdersList;


const InlineCssProductTable = ({productData,back}) => {
  // Styles are defined as JavaScript objects for inline use
  const containerStyle = {
    fontFamily: 'Arial, sans-serif',
    padding: '20px',
    maxWidth: '1100px',
    margin: '0 auto',
  };

  const headingStyle = {
    color: '#2c3e50',
    borderBottom: '2px solid #3498db',
    paddingBottom: '10px',
    marginBottom: '20px',
  };

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse', // Ensures table lines are single
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
    borderRadius: '8px',
    overflow: 'hidden', // Hides overflow for rounded corners
  };

  const thTdStyle = {
    padding: '12px 15px',
    textAlign: 'left',
    borderBottom: '1px solid #ddd',
  };

  const thStyle = {
    ...thTdStyle,
    backgroundColor: '#3498db',
    color: 'white',
    fontWeight: 'bold',
    position: 'sticky', // Simple attempt at making header sticky
    top: 0,
  };

  const trEvenStyle = {
    backgroundColor: '#f9f9f9',
  };

  const trHoverStyle = {
    backgroundColor: '#f1f1f1', // Note: Inline CSS cannot easily handle true ':hover' states without using event handlers
  };

  const diffAlertStyle = {
    color: '#e74c3c', // Red color for non-zero differences
    fontWeight: 'bold',
  };

  return (
    <div style={containerStyle}>
      <h2 style={headingStyle}>Stock Tracking </h2>
      <table style={tableStyle}>
        <thead>
          <tr style={{...trEvenStyle, ...trHoverStyle}}> {/* Apply styles to header row */}
            {/* <th style={thStyle}>ID</th> */}
            <th style={thStyle}>Description</th>
            {/* <th style={{...thStyle, textAlign: 'center'}}>Pkg</th> */}
            <th style={{...thStyle, textAlign: 'center'}}>Delivered</th>
            <th style={{...thStyle, textAlign: 'center'}}>Returned</th>
            {/* <th style={{...thStyle, textAlign: 'center'}}>Delivered Qty</th> */}
            <th style={{...thStyle, textAlign: 'center'}}>OUT</th>
            <th style={{...thStyle, textAlign: 'center'}}>IN</th>
            <th style={{...thStyle, textAlign: 'center'}}>Diff Bags</th>
            {/* <th style={{...thStyle, textAlign: 'center'}}>Diff Qty</th> */}
            {/* <th style={{...thStyle, textAlign: 'center'}}>WH Qty</th> */}
          </tr>
        </thead>
        <tbody>
          {productData.map((item, index) => {
            const rowStyle = index % 2 === 0 ? {} : trEvenStyle; // Alternate row background

            return (
              <tr key={index} style={rowStyle}>
                {/* <td style={{...thTdStyle, fontSize: '0.8em'}}>{item.product_id}</td> */}
                <td style={thTdStyle}>{item.description}- <strong>({item.pkg} Kg)</strong></td>
                {/* <td style={{...thTdStyle, textAlign: 'center'}}>{item.pkg} Kg</td> */}
                <td style={{...thTdStyle, textAlign: 'center'}}>{item.delivered_bags}</td>
                <td style={{...thTdStyle, textAlign: 'center'}}>{item.returned_bags}</td>
                {/* <td style={{...thTdStyle, textAlign: 'center'}}>{item.delivered_qty}</td> */}

                <td style={{...thTdStyle, textAlign: 'center'}}>{item.warehouse_out}</td>
                <td style={{...thTdStyle, textAlign: 'center'}}>{item.warehouse_in}</td>
                {/* Conditional style for Diff Bags */}
                <td style={{...thTdStyle, textAlign: 'center', ...(item.diff_bags !== 0 && item.diff_bags !== 'N/A' ? diffAlertStyle : {})}}>
                  {item.diff_bags}
                </td>

                {/* Conditional style for Diff Qty */}
                {/* <td style={{...thTdStyle, textAlign: 'center', ...(item.diff_qty !== 0 && item.diff_qty !== 'N/A' ? diffAlertStyle : {})}}>
                  {item.diff_qty}
                </td> */}

                {/* <td style={{...thTdStyle, textAlign: 'center'}}>{item.warehouse_qty}</td> */}
              </tr>
            );
          })}
        </tbody>
      </table>
       <div style={{display:"flex",justifyContent:'center'}}>
       <button
            onClick={() => back(false)}
            style={{
              padding: '6px 12px',
              backgroundColor: 'red',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              margin:10,
            }}
          >Back
          </button>
    </div>
    </div>
  );
};

