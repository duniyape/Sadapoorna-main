import React, { useState,useEffect } from "react";
import { ref, get, push, set, update,getDatabase } from "firebase/database";
import moment from "moment";
import { useParams } from "react-router-dom";
import Swal from "sweetalert2";
import QRcode from "../Pages/QRcode";
import { useLoader } from "../../loader/LoaderContext";
import axios from "axios";
import Denomination from "./Denomination";

const database=getDatabase()
const phoneNumberId=670517682822062
const accessToken='EAA6rtuUkSgIBOw1ZBKc0daGfX8SSbt86QetCckUtCodtMy2ZA44d9e0nrEUhZAsxaroHpX1217ROdLpkDRD1RwKa0VWMzgy5eMfIBv4WN1CYhXnAfXx7psCzgZB2xJkEZABscWDYYsKRwBHXMnfBdT905ZCLklGOnXS8tCaqsDGpoK7s5XlkOxgh4udFz67qw5aQZDZD'
    

const Payment = ({user,name}) => {
  const {id,orderid,amt}=useParams()
  const [customerId, setCustomerId] = useState("");
  const [customerData, setCustomerData] = useState(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [QR, setQR] = useState(false);
  const [show, setshow] = useState(true);
  const [transactions, setTransactions] = useState([]);
const {showLoader, hideLoader } = useLoader();
   const [formData, setFormData] = useState({
      amount: '',
      mode: 'CASH',
      reference: '',
    });
    const [totals, setTotals] = useState({ totalNotes: 0, totalAmount: 0 });

  const handleSearch = async (customerId) => {

    if (!customerId) return;

    const customerRef = ref(database, `customers/${customerId}`);
    const snapshot = await get(customerRef);

    if (snapshot.exists()) {
      setCustomerData(snapshot.val());
    } else {
      Swal.fire({
          title: "Error",
          text: 'Customer Not Found',
          icon: "error"
        });
      setCustomerData(null);
    }
  };

  const sendInvoice = async () => {
  const number=customerData.contact||null
  const bal=customerData.balance*1-formData.amount*1 
  // console.log(bal<0?0:bal,formData.amount,customerData.balance<0?0:customerData.balance)
  if(!number) return
    showLoader();
    try {
  let messagePayload={};
  // If mediaUrl is provided, send image message  
  if(formData.mode==="CHEQUE"){
     messagePayload = {
    messaging_product: "whatsapp",
    to: `91${number}`,
    type: "template",
    template: {
      name: "cheque_payment", // Your approved template name
      language: {
        code: "hi"
      },
      components: [
        {
          type: "body",
          parameters: [
          {
            type: "text",
            text: customerData.balance<0?0:customerData.balance 
          },
          {
            type: "text",
            text: formData.amount // parameter 1
          },
          {
            type: "text",
            text: bal<0?0:bal // parameter 1
          },
          {
            type: "text",
            text: formData.reference||'' // parameter 1
          },
          {
            type: "text",
            text: new Date(formData.Cq_date).toLocaleDateString("en-GB")||'' // parameter 1
          },
          {
            type: "text",
            text: name // parameter 1
          },
          ]
        },
      
      ]
    }
  };
}else{
   messagePayload = {
    messaging_product: "whatsapp",
    to: `91${number}`,
    type: "template",
    template: {
      name: "cash_payment", // Your approved template name
      language: {
        code: "hi"
      },
      components: [
        {
          type: "body",
          parameters: [
          {
            type: "text",
            text: customerData.balance<0?0:customerData.balance 
          },
          {
            type: "text",
            text: formData.amount // parameter 1
          },
          {
            type: "text",
            text: bal<0?0:bal // parameter 1
          },
          {
            type: "text",
            text: formData.mode // parameter 1
          },
          {
            type: "text",
            text: name // parameter 1
          },
          ]
        },
      
      ]
    }
  };
}
      await axios.post(
        `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`,
        messagePayload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      console.log(`Message sent to ${number}`);
    } catch (error) {
      console.error(`Failed to send message to ${number}:`, error.response?.data || error.message);
    } finally {
      hideLoader();
      return
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerData || !formData.amount) return;
    if(formData.mode==="CASH"&&formData.amount*1!==totals.totalAmount*1){
      return Swal.fire({
          title: "Error",
          text: `Denomination total ₹${totals.totalAmount} is not Equal to payment amount ₹${formData.amount}`,
          icon: "error"
        });
    }

    setLoading(true);
    const payment = parseFloat(formData.amount);
    const ledgerRef = push(ref(database, "ledgers"));
    const balance = parseFloat(customerData.balance || 0);          
    const ledgerData = {
      id: ledgerRef.key,
      mode:formData.mode,
      status:'pending',
      reference:formData.reference,
      cq_date:formData.Cq_date||'',
      date: new Date().toISOString(),
      dr: [{ ledger: "A13", particular: `Payment Received - ${customerId}`, amt: payment }],
      cr: [
        // { ledger: "A12", particular: `Advance Payment Received - ${name}`, amt: advanceAmt },
        { ledger: "A3", particular: `Payment Received - ${name}`, amt: payment}
      ],
      customer_id: customerId,
      total_amount: payment,
      createdby:user
    };

    try {
      await set(ledgerRef, ledgerData);
      const updatedBalance = (customerData.balance || 0) - payment;
      await update(ref(database, `customers/${customerId}`), { balance: updatedBalance });
      console.log(orderid)
      // if(orderid){
      //     await update(ref(database, `retailers/${orderid}`), { advance: advanceAmt });
      // }
      await sendInvoice()
      // setshow(false)
        Swal.fire({
          title: "Successful!",
          text: "✅ Payment received successfully",
          icon: "success"
        });
      setCustomerData('');
      setAmount("");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to record payment.");
    }
    setLoading(false);
  };

const calculateLedgerWithDateRangeAndCustomer = async (ledgerId) => {
  showLoader()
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
  hideLoader()
};

  useEffect(() => {
    if(id){
     handleSearch(id)
     setCustomerId(id)
    }
  }, [id])

    
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // if(QR){
  //  return(
  //   <div onClick={()=>setQR(false)} style={{display:'flex',alignItems:"center",flexDirection:'column'}}>
  //     <QRcode/>
  //     <button style={{padding:"3px 10px",marginBottom:20}} onClick={()=>setQR(false)}>Back</button>
  //   </div>
  //  )
  // }


  return (
    <div style={{ maxWidth: 800, margin: "20px auto", padding: 10, fontFamily: "sans-serif",fontSize:14 }}>
      <h2 style={{ textAlign: "center", marginBottom: 30 }}>💵 Customer Payment</h2>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Enter Customer ID"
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
          <h3 style={{ marginBottom: 10 }}>👤 Customer Details</h3>
          <p><strong>Shop:</strong> {customerData.shop}</p>
          <p><strong>Name:</strong> {customerData.owner}</p>
          <p><strong>Contact:</strong> {customerData.contact}</p>
          <p>
            <strong>Due Amt: </strong>
            <span style={{ color:"red" }}><strong>₹{customerData.balance > 0?Math.abs(customerData.balance)||0:0}</strong></span> 
            <span onClick={()=>calculateLedgerWithDateRangeAndCustomer('A3')} style={{ marginLeft:10,color:'blue',textDecoration:'underline',cursor:'pointer'}}>View</span> 
        </p>
          <p >
            <strong >Advance Amt: </strong>
            <span style={{ color: "green"}}><strong>₹{customerData.balance < 0?Math.abs(customerData.balance)||0:0}</strong></span> 
            <span onClick={()=>calculateLedgerWithDateRangeAndCustomer('A12')} style={{ marginLeft:10,color:'blue',textDecoration:'underline',cursor:'pointer'}}>View</span> 
        </p>
          {/* <button style={{padding:'5px 10px',margin:"5px 0"}}>View Transaction History</button> */}
        </div>
      )}

      {customerData && (
       <>
        {amt&&<label style={{ display: "block", marginBottom: 8 }}>💰 Order Amount : <strong>{amt}/-</strong></label>}
        <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
           {/* Basic fields */}
        {[
          // { label: 'Date', name: 'billingdate', type: 'date' },
          { label: 'Payment Mode', name: 'mode' },
          { label: formData.mode==="CHEQUE"?'Cheque No':"Reference No", name: 'reference' },
          { label: 'Date  ', name: 'Cq_date',type:"date" },
          { label: 'Amount', name: 'amount',type:"number" },
        ].map((field, idx) =>{
             if(formData.mode!=="CHEQUE"&&field.name==='Cq_date') return null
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
      { formData.mode==="CASH"&& <div style={{ flex: '1 1 100%', margin: '10px', minWidth: '280px' }}>
         <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>Denomination</label>
        <Denomination onTotalChange={setTotals}/>
        </div>}

         {show&&<button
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
          </button>}
          {/* <button
          onClick={()=>setQR(true)}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#28a745",
              color: "#fff",
              marginTop:10,
              fontSize: 16,
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
           <i className="fa fa-qrcode"/> Show QR Code
          </button> */}
        </form>
          {/* Ledger Table */}
<div style={{ border: "1px solid #ccc", borderRadius: "10px", overflow: "auto",marginBottom:30,marginTop:20,fontSize:12 }}>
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
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{new Date(item.date).toLocaleDateString("en-GB")}</td>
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

export default Payment;
