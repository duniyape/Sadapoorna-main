import React, { useState,useEffect } from "react";
import { ref, get, push, set, update,getDatabase } from "firebase/database";
import moment from "moment";
import { useParams } from "react-router-dom";
import Swal from "sweetalert2";
const database=getDatabase()

const Vendor_Payment = () => {
  const {id,orderid}=useParams()
  const [customerId, setCustomerId] = useState("");
  const [customerData, setCustomerData] = useState(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [cash, setcash] = useState(0);
  const [formData, setFormData] = useState({
    amount: '',
    mode: 'CASH',
    reference: '',
    bal: '',
  });




  const handleSearch = async (customerId) => {

    if (!customerId) return;

    const customerRef = ref(database, `vendors/${customerId}`);
    const snapshot = await get(customerRef);
    getClosingBalance("A2")
    if (snapshot.exists()) {
      setCustomerData(snapshot.val());
    } else {
      alert("❌ Customer not found.");
      setCustomerData(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerData ) return;
    const payment = parseFloat(formData.amount);
    const bal = parseFloat(formData.bal);
    console.log(formData)
    if(bal<payment){
        Swal.fire({
            title: "Error!",
            text: "Insufficient Balance", 
            icon: "error"
        });
        return
    }
    setLoading(true);
    
    const ledgerRef = push(ref(database, "ledgers"));
    const balance = parseFloat(customerData.balance || 0);          
    const balanceAmt = balance > 0 ? Math.min(payment, balance) : 0;
    const advanceAmt = payment - balanceAmt; 


    const ledgerData = {
      id: ledgerRef.key,
      mode:formData.mode,
      reference:formData.reference,
      date: new Date().toISOString(),
      dr: [
          { ledger: "A6", particular: `Payment Done - ${customerId}`, amt: balanceAmt},
          { ledger: "A11", particular: `Advance Payment - ${customerId}`, amt: advanceAmt },
        ],
      cr: [
        { ledger:formData.mode==="CASH"?"A2":"A1", particular: `Payment Done - ${customerId}`, amt: payment },
      ],
      customer_id: customerId,
      total_amount: payment,
    };

    try {
      await set(ledgerRef, ledgerData);
      const updatedBalance = (customerData.balance || 0) - payment;
      await update(ref(database, `vendors/${customerId}`), { balance: updatedBalance });
      await update(ref(database, `purchase/${orderid}`), { advance: advanceAmt });
      Swal.fire({
            title: "Successful!",
            text: "✅ Payment recorded successfully", 
            icon: "success"
        });
      setCustomerData((prev) => ({ ...prev, balance: updatedBalance }));
      setAmount("");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to record payment.");
    }

    setLoading(false);
  };

const calculateLedgerWithDateRangeAndCustomer = async (ledgerId) => {
  const ledgerRef = ref(database, "ledgers");
  const snapshot = await get(ledgerRef);
  if (!snapshot.exists()) return null;

  const entries = Object.values(snapshot.val());
  const startDate = new Date('2025-05-01');
  const endDate = new Date();

  let opening_balance = 0;
  let running_balance = 0;
  let transactions = [];
  let table_rows = [];

  for (let entry of entries) {
    if (entry.customer_id !== customerId) continue;

    let entryDateStr = entry.date;
    if (!entryDateStr) continue;

    let entryDate;
    try {
      entryDate = new Date(entryDateStr);
    } catch {
      continue;
    }

    // DR (debit)
    for (let dr of entry?.dr || []) {
      if (dr.ledger === ledgerId) {
        let amt = parseFloat(dr.amt || 0);
        if (entryDate < startDate) {
          opening_balance += amt;
        } else if (entryDate >= startDate && entryDate <= endDate) {
          transactions.push({
            date: entryDate,
            particular: dr.particular || "other",
            dr_amt: amt,
            cr_amt: 0,
          });
        }
      }
    }

    // CR (credit)
    for (let cr of entry?.cr || []) {
      if (cr.ledger === ledgerId) {
        let amt = parseFloat(cr.amt || 0);
        if (entryDate < startDate) {
          opening_balance -= amt;
        } else if (entryDate >= startDate && entryDate <= endDate) {
          transactions.push({
            date: entryDate,
            particular: cr.particular || "other",
            dr_amt: 0,
            cr_amt: amt,
          });
        }
      }
    }
  }

  // Sort transactions by date
  transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

  // Add Opening Balance
  table_rows.push({
    date: moment(startDate).format("YYYY-MM-DD"),
    particular: "Opening Balance",
    dr_amt: opening_balance > 0 ? opening_balance : 0,
    cr_amt: opening_balance < 0 ? -opening_balance : 0,
    balance: opening_balance,
  });

  // Running balance
  running_balance = opening_balance;
  for (let tx of transactions) {
    if(tx.dr_amt===0&&tx.cr_amt===0) continue
    running_balance += tx.dr_amt;
    running_balance -= tx.cr_amt;

    table_rows.push({
      date: moment(tx.date).format("YYYY-MM-DD"),
      particular: tx.particular,
      dr_amt: tx.dr_amt,
      cr_amt: tx.cr_amt,
      balance: running_balance,
    });
  }
  console.log({
    opening_balance,
    closing_balance: running_balance,
    transactions: table_rows,
  })
  setTransactions(table_rows)
};

  useEffect(() => {
    if(id){
     handleSearch(id)
     setCustomerId(id)
    }
  }, [id])

  const getClosingBalance = async (ledgerId) => {
  const ledgerRef = ref(database, "ledgers");
  const snapshot = await get(ledgerRef);
  if (!snapshot.exists()) return 0;

  const entries = Object.values(snapshot.val());
  let closing_balance = 0;

  for (let entry of entries) {
    // DR (add to balance)
    for (let dr of entry?.dr || []) {
      if (dr.ledger === ledgerId) {
        closing_balance += parseFloat(dr.amt || 0);
      }
    }

    // CR (subtract from balance)
    for (let cr of entry?.cr || []) {
      if (cr.ledger === ledgerId) {
        closing_balance -= parseFloat(cr.amt || 0);
      }
    }
  }
  console.log(closing_balance)
  setFormData(prev=>({...prev,bal:closing_balance.toFixed(2)}))
  return closing_balance;
};

 const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if(name==="mode"){
      value==='CASH'?getClosingBalance('A2'):getClosingBalance("A1");
    }
  };



  return (
    <div style={{ maxWidth: 800, margin: "40px auto", padding: 20, fontFamily: "sans-serif" }}>
      <h2 style={{ textAlign: "center", marginBottom: 30 }}>💵 Vendor Payment</h2>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Enter Vendor ID"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          style={{
            flex: 1,
            padding: "10px",
            fontSize: 16,
            borderRadius: 8,
            border: "1px solid #ccc",
          }}
        />
        <button
          onClick={()=>handleSearch(customerId)}
          style={{
            padding: "10px 20px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          Search
        </button>
      </div>

      {customerData && (
        <div
          style={{
            backgroundColor: "#f9f9f9",
            padding: 20,
            borderRadius: 10,
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            marginBottom: 20,
          }}
        >
          <h3 style={{ marginBottom: 10 }}>👤 Vendor Details</h3>
          <p><strong>Name:</strong> {customerData.owner}</p>
          <p><strong>Contact:</strong> {customerData.contact}</p>
          <p>
            <strong>Due Amt: </strong>
            <span style={{ color:"red" }}><strong>₹{customerData.balance > 0?Math.abs(customerData.balance)||0:0}</strong></span> 
            <span onClick={()=>calculateLedgerWithDateRangeAndCustomer('A6')} style={{ marginLeft:10,color:'blue',textDecoration:'underline',cursor:'pointer'}}>View</span> 
        </p>
          <p >
            <strong >Advance Amt: </strong>
            <span style={{ color: "green"}}><strong>₹{customerData.balance < 0?Math.abs(customerData.balance)||0:0}</strong></span> 
            <span onClick={()=>calculateLedgerWithDateRangeAndCustomer('A11')} style={{ marginLeft:10,color:'blue',textDecoration:'underline',cursor:'pointer'}}>View</span> 
        </p>
          {/* <button style={{padding:'5px 10px',margin:"5px 0"}}>View Transaction History</button> */}
        </div>
      )}

      {customerData && (
       <>
        <p>Available Balance:<strong>₹{cash}</strong></p>
        <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
           {/* Basic fields */}
        {[
          // { label: 'Date', name: 'billingdate', type: 'date' },
          { label: 'Payment Mode', name: 'mode' },
          { label: 'Available Bal', name: 'bal',type:"number" },
          { label: 'Reference No', name: 'reference' },
          { label: 'Amount', name: 'amount',type:"number" },
        ].map((field, idx) =>{
          if(field.name === 'reference' &&formData.mode ==='CASH') return null
          return (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            // gap:10,
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'mode' ? (
            <select
              name={field.name}
              value={formData[field.name]}
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="CASH">CASH</option>
              <option value="UPI">UPI</option>
              <option value="CHEQUE">CHEQUE</option>
            </select>
          ) : (
            <input
              type={field.type || 'text'}
              name={field.name}
              value={formData[field.name]}
              required
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            />)}
          </div>
        )
        })}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#28a745",
              color: "#fff",
              fontSize: 16,
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            {loading ? "Processing..." : "Submit Payment"}
          </button>
        </form>
       {/* <button
            type="button"
            onClick={()=>calculateLedgerWithDateRangeAndCustomer()}
            // disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#28a745",
              color: "#fff",
              fontSize: 16,
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              margin:"10px 0"
            }}
          >
            View Transactions
          </button> */}
          {/* Ledger Table */}
<div style={{ border: "1px solid #ccc", borderRadius: "10px", overflow: "hidden",marginBottom:30,marginTop:20 }}>
  <table style={{ width: "100%", borderCollapse: "collapse" }}>
    <thead>
      <tr style={{ background: "#f4f4f4", fontWeight: "bold" }}>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>S No</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Date</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Particular</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Dr</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Cr</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Balance</th>
      </tr>
    </thead>
    <tbody>
      {transactions.length > 0 ? (
        transactions.map((item, index) => (
          <tr
            key={index}
            style={{
              background: index % 2 === 0 ? "#fff" : "#f9f9f9",
            }}
          >
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{index + 1}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.date}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.particular}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", }}>{item.dr_amt}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", }}>{item.cr_amt}</td>
           <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", fontWeight: "bold" }}>
            {item.balance >= 0
                ?item.balance === 0 ?0: `${item.balance.toFixed(2)} Dr`
                : `${Math.abs(item.balance).toFixed(2)} Cr`}
            </td>

         
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan="6" style={{ padding: "10px", textAlign: "center" }}>No Products found</td>
        </tr>
      )}
    </tbody>
  </table>
</div>
       </> 
      )}
      
    </div>
  );
};

export default Vendor_Payment;
