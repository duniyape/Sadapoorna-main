import React, { useState, useEffect } from "react";
import { ref, get, query, orderByChild, equalTo } from "firebase/database";
import Swal from "sweetalert2";
import { database } from "../../Database/firebase";
import { useLoader } from "../../loader/LoaderContext";
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");

// Utility function to format timestamp
const formatTime = (timestamp) => {
  if (!timestamp) return "N/A";
  return new Date(timestamp).toDateString();
};

// Utility to get customer full name
const getCustomerName = (customer) => {
  if (!customer) return "Unknown";
  return customer.owner
};

export default function InActiveCustomer({user,role}) {
  const ACCESS = ['admin']
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
      const [users, setusers] = useState([]);
      const [record, setrecord] = useState({});
     const [filter, setfilter] = useState('');
      const {showLoader, hideLoader } = useLoader();
     
        useEffect(() => {
           const fetchUsers = async () => {
             showLoader()
             try {
               const userRef = ref(database, 'users');
               const snapshot = await get(userRef);
               if (snapshot.exists()) {
                 let associates=Object.values(snapshot.val())
                 setusers(associates.filter(item=>item.approved===true));
                 console.log(associates);
               } else {
                 console.log('No users found');
               }
             } catch (error) {
               console.error('Error fetching users:', error);
             }finally{
               hideLoader()
             }
           };
         
           fetchUsers();
         }, []);

// 🔹 Replace your loadInactiveCustomers with this
const loadInactiveCustomers = async () => {
  setLoading(true);
  try {
    const ordersRef = ref(database, "retailers");   // your current path
    let customersRef = ref(database, "customers");
    if(!ACCESS.includes(role)){
          customersRef= query(customersRef, orderByChild('createdBy'), equalTo(user));
      }

    const [ordersSnap, customersSnap] = await Promise.all([
      get(ordersRef),
      get(customersRef),
    ]);

    if (!ordersSnap.exists()) {
      console.warn("No retailers/orders found at /retailers");
      setCustomers([]);
      return;
    }
    let ordersTree = ordersSnap.val();
    let allCustomers = customersSnap.exists() ? customersSnap.val() : {};
    console.log("Total customers fetched:", Object.keys(allCustomers).length);

    
    
    // --- helpers ---
    const toMs = (v) => {
      if (v == null) return null;
      if (typeof v === "number") return v;
      if (typeof v === "string") {
        const ms = Date.parse(v);
        return Number.isNaN(ms) ? null : ms;
      }
      try {
        const ms = new Date(v).getTime();
        return Number.isNaN(ms) ? null : ms;
      } catch {
        return null;
      }
    };
    const normId = (id) => String(id ?? "").trim();

    const flattenOrders = (node, acc = []) => {
      if (!node || typeof node !== "object") return acc;
      const hasDate = Object.prototype.hasOwnProperty.call(node, "billingdate");
      const hasCustomer =
        "cid" in node || "contact" in node || "customerId" in node;
      if (hasDate && hasCustomer) {
        acc.push(node);
      } else {
        for (const child of Object.values(node)) {
          flattenOrders(child, acc);
        }
      }
      return acc;
    };

    let allOrders = flattenOrders(ordersTree);
     if(!ADMIN_UIDS.includes(user)){
        console.log('Filtering for user:', user);
          let associate_email=users.find(item=>item.uid === user)?.email
          allOrders=allOrders.filter(item=>item.associate === user||item.associate === associate_email);
    }
      if(filter!==''){
          allOrders=allOrders.filter(item=>item.associate === filter);
      }
    console.log(`Total orders found: ${allOrders.length}`);
    // Build latest order per customer
    const lastByCustomer = new Map();
    const orderCountByCustomer = new Map();
    let totalScanned = 0;
    let skippedNoDate = 0;
    let skippedNoCustomer = 0;

    for (const order of allOrders) {
      totalScanned++;
      const cid = normId(order.cid ?? order.contact ?? order.customerId);
      if (!cid) {
        skippedNoCustomer++;
        continue;
      }
      const t = toMs(order.billingdate ?? order.createdAt ?? order.date);
      if (t == null) {
        skippedNoDate++;
        continue;
      }
       // ✅ Count all orders (lifetime)
      orderCountByCustomer.set(cid, (orderCountByCustomer.get(cid) ?? 0) + 1);

      const existing = lastByCustomer.get(cid);
      if (!existing || t > existing.t) {
        lastByCustomer.set(cid, { t, order });
      }
    }

    // 5+ days cutoff
    const cutoff = Date.now() - 5 * 24 * 60 * 60 * 1000;

    const result = [];
    lastByCustomer.forEach(({ t, order }, cid) => {
      // if (t < cutoff) {
        const gapInDays = Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
        result.push({
          customerId: cid,
          address: order.address ?? null,
          orderId: order.orderId ?? order.id ?? null,
          lastOrderDate: new Date(t).toISOString(),
          totalAmount: order.total ?? 0,
          customer: allCustomers[cid] ?? null,
          gapInDays,
          totalOrders: orderCountByCustomer.get(cid) ?? 0, // lifetime orders
        });
      // }
    });

    // Sort by longest gap first
    result.sort((a, b) => b.gapInDays - a.gapInDays);

    // Useful diagnostics in console
    console.log({
      totalOrdersScanned: totalScanned,
      uniqueCustomersSeen: lastByCustomer.size,
      withOldLastOrders: result.length,
      skippedNoDate,
      skippedNoCustomer,
    });
    setrecord({
      totalOrdersScanned: totalScanned,
      uniqueCustomersSeen: lastByCustomer.size,
      withOldLastOrders: result.length,
      skippedNoDate,
      skippedNoCustomer,
    })
    console.log(result); // show first 20
    setCustomers(result);
  } catch (error) {
    console.error("Failed to load inactive customers:", error);
    Swal.fire("Error", "Could not load customer data.", "error");
    setCustomers([]);
  } finally {
    setLoading(false);
  }
};


  // useEffect(() => {
  //   loadInactiveCustomers();
  // }, []);

  // Inline Styles
  const pageStyle = {
    fontFamily: 'Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, sans-serif',
    padding: '20px',
    backgroundColor: '#f9fafa',
    color: '#333',
    maxWidth: '100%',
    margin: '0 auto',
    lineHeight: '1.7',
    fontSize: '14px',
  };

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '16px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
  };

  const thStyle = {
    backgroundColor: '#3498da',
    color: '#fff',
    padding: '12px',
    textAlign: 'left',
    fontSize: '14px',
  };

  const tdStyle = {
    padding: '12px',
    borderBottom: '1px solid #eee',
    fontSize: '14px',
    color: '#555',
  };

  const statusBadge = (days) => ({
    display: 'inline-block',
    padding: '4px 8px',
    borderRadius: '12px',
    textAlign: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
    backgroundColor: days > 10 ? '#fdeaea' : days > 7 ? '#fff9e6' : '#e8f8f5',
    color: days > 10 ? '#c0392b' : days > 7 ? '#f39c12' : '#1abc9c',
    border: `1px solid ${days > 10 ? '#e74c3c' : days > 7 ? '#f39c12' : '#1abc9c'}`,
  });

  const loadingStyle = {
    textAlign: 'center',
    color: '#7f8c8d',
    fontStyle: 'italic',
    padding: '20px',
  };

  const emptyStyle = {
    textAlign: 'center',
    color: '#95a5a6',
    padding: '20px',
    fontStyle: 'italic',
  };

   const filterGroupStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center',
  };
   const labelStyle = {
    fontWeight: '600',
    color: '#2c3e50',
    fontSize: '14px',
    whiteSpace: 'nowrap',
  };
  const selectStyle = {
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #ccc',
    borderRadius: '6px',
    backgroundColor: '#fff',
    outline: 'none',
    minWidth: '200px',
  };
    const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    backgroundColor: '#f0f2f5',
    borderRadius: '8px',
    flexWrap: 'wrap',
  };

  const titleStyle = {
    fontSize: '1.2rem',
    fontWeight: '600',
    color: '#333',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  };

  const badgeStyle = {
    backgroundColor: '#1890ff',
    color: '#fff',
    borderRadius: '16px',
    padding: '4px 12px',
    fontSize: '0.9rem',
    fontWeight: 'bold',
  };

    const [filteredlist, setfilteredlist] = useState([])
    useEffect(()=>{
      loadInactiveCustomers()
    } ,[filter])


  return (
    <div style={pageStyle}>
         <div style={headerStyle}>
      <h4 style={titleStyle}>
        Total Counters
        {customers.length > 0 && (
          <span style={badgeStyle}>
            {record.uniqueCustomersSeen}
          </span>
        )}
      </h4>
      <h4 style={titleStyle}>
        InActive Customers
        {customers.length > 0 && (
          <span style={badgeStyle}>
            {record.withOldLastOrders}
          </span>
        )}
      </h4>
          {/* Associate Filter */}
        <div style={filterGroupStyle}>
         {ADMIN_UIDS.includes(user)&&<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select value={filter} onChange={e=>setfilter(e.target.value)} style={selectStyle}>
              <option value="">filter by Associates</option>
              {users.map((ass) => (
                <option key={ass.uid} value={ass.uid}>
                  {ass.name}
                </option>
              ))}
            </select>
          </div>}
        {/* <button onClick={handleRefresh} style={buttonStyle}>
          🔄 Refresh
        </button> */}
        </div>
      
      </div>

      <p style={{ color: '#7f8c8d', fontSize: '13px' }}>
        Customers whose last order was more than <strong>5 days ago</strong>.
        <button
          onClick={()=>downloadExcel(customers,users)}
          className="bg-teal-700 text-white px-4 py-2 rounded hover:bg-teal-800 transition m-1.5"
        >
          Download Excel
        </button>

      </p>
      {loading ? (
        <p style={loadingStyle}>Loading customer data...</p>
      ) : customers.length === 0 ? (
        <p style={emptyStyle}>🎉 All customers are active! No inactive customers found.</p>
      ) : (
        <div style={{overflow:'auto'}}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Customer</th>
              {/* <th style={thStyle}>Contact</th> */}
              <th style={thStyle}>Address</th>
              <th style={thStyle}>Orders</th>
              <th style={thStyle}>Last Order</th>
              <th style={thStyle}>Amount</th>
              <th style={thStyle}>Inactive For</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((item, index) => (
              <tr key={index}>
                {/* <td style={tdStyle}>
                  <div style={{ fontWeight: '600' }}>
                    {getCustomerName(item.customer)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>
                    ID: {item.customerId}
                  </div>
                </td> */}
               
                 <td onClick={()=>navigate('/customer-profile/' + item.customerId)} className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:underline  border-b border-gray-200">
                    <p className="font-semibold truncate max-w-xs">{item.customer?.shop || 'N/A'}</p>
                    <p className="text-xs text-slate-500">{item.customer?.owner || 'N/A'}</p>
                </td>
                 {/* <td style={tdStyle}>
                  <div style={{ fontSize: '12px' }}>{item.customer?.contact || 'N/A'}</div>
                </td> */}
                <td style={tdStyle}>{item.address}</td>
                <td style={tdStyle}>{item.totalOrders}</td>
                <td style={tdStyle}>{formatTime(item.lastOrderDate)}</td>
                <td style={tdStyle}>₹{item.totalAmount?.toFixed(2)}</td>
                <td style={tdStyle}>
                  <span style={statusBadge(item.gapInDays)}>
                    {item.gapInDays} day{item.gapInDays !== 1 ? 's' : ''}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}

import * as XLSX from "xlsx";

const downloadExcel = (data,users, fileName = "Active_Counters") => {
  const formattedData = data
  .map((t) => {
    if (!t.customer) return null;

    return {
      associate:
        users.find((u) => u.uid === t.customer?.createdBy)?.name ||
        t.customer?.createdBy,

      shop: t.customer.shop || "-",
      owner: t.customer.owner || "-",
      CustomerID: t.customerId,
      contact: t.customer.contact || "-",
      gapInDays: t.gapInDays || "-",
      totalOrders: t.totalOrders || "-",

      lastOrderDate:
        t.lastOrderDate
          ? new Date(t.lastOrderDate).toLocaleDateString("en-GB")
          : "-",

      Amount: t.totalAmount || "-",
      gstin: t.gstin || "-",
      address: t.customer.address || "-",
      state: t.customer.state || "-",
    };
  })
  .filter(Boolean); // to remove null rows

  try {
    // Convert JS object array → worksheet
    const worksheet = XLSX.utils.json_to_sheet(formattedData);

    // Create a new workbook
    const workbook = XLSX.utils.book_new();
       const keys = Object.keys(data[0] || {});
    const columnWidths = keys.map((key) => {
      const maxLength = Math.max(
        key.length,
        ...data.map((row) => String(row[key] ?? "").length)
      );
      return { wch: maxLength + 2 }; // +2 for spacing
    });
    worksheet["!cols"] = columnWidths;

    // Append sheet
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

    // Generate and download Excel file
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  } catch (error) {
    console.error("Excel Download Error:", error);
  }
};
