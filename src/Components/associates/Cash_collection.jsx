import React, { useEffect, useState } from 'react'
import { Link} from "react-router";
import { getDatabase, ref, onValue ,get , update,push, set} from "firebase/database";
import moment from 'moment';
import Swal from 'sweetalert2';
import { useLoader } from '../../loader/LoaderContext';
import { database } from '../../Database/firebase';
import Denomination from '../ledgers/Denomination';
import axios from 'axios';
// import { TransactionView } from './TransactionView';
const db=getDatabase()

const phoneNumberId=670517682822062
const accessToken='EAA6rtuUkSgIBOw1ZBKc0daGfX8SSbt86QetCckUtCodtMy2ZA44d9e0nrEUhZAsxaroHpX1217ROdLpkDRD1RwKa0VWMzgy5eMfIBv4WN1CYhXnAfXx7psCzgZB2xJkEZABscWDYYsKRwBHXMnfBdT905ZCLklGOnXS8tCaqsDGpoK7s5XlkOxgh4udFz67qw5aQZDZD'
    

const Cash_collection = ({user}) => {
    const [list, setlist] = useState([])
    const intialstate={
    ledgername: 'A13',
    fromdate: '',
    todate: '',
    associate: '',
  }
const [formData, setFormData] = useState(intialstate);
const [checkedItems, setCheckedItems] = useState([]);
const [showModal, setShowModal] = useState(false);
const [cashTotal, setCashTotal] = useState(0);
const [Totals, setTotals] = useState(0);
const [bankTotal, setBankTotal] = useState(0);
const { showLoader, hideLoader } = useLoader();

const handleChange = (e) => {
const { name, value } = e.target;
setFormData(prev => ({ ...prev, [name]: value }));
};

const handleCheck = (item) => {
    setCheckedItems((prev) => {
      const isChecked = prev.find((x) => x.txid === item.txid);
      if (isChecked) {
        // Remove item
        return prev.filter((x) => x.txid !== item.txid);
      } else {
        // Add item
        return [...prev, item];
      }
    });
  };


 const [users, setUsers] = useState([]);
 const [closing, setclosing] = useState(0);

  useEffect(() => {
  const fetchUsers = async () => {
    const usersRef = ref(db, 'users');
    const snapshot = await get(usersRef);
    const data = snapshot.val();
    if (data) {
      const loadedUsers = Object.entries(data).map(([id, user]) => ({
        uid: id,
        ...user,
      }));
      console.log(loadedUsers);
      setUsers(loadedUsers.filter(item => item.approved === true));
    }
  };
  fetchUsers(); // ✅ call the async function
}, []);


   const handlePayment = async () => {
      showLoader()
      const payment = parseFloat(cashTotal+bankTotal);
      const username=users.find(item=>item.uid===formData.associate)?.name
      const ledgerRef = push(ref(db, "ledgers"));
      const ledgerData = {
        id: ledgerRef.key,
        date: new Date().toISOString(),
        dr: [
          { ledger: "A1", particular: `Received by - ${username}`, amt: bankTotal },
          { ledger: "A2", particular: `Received by - ${username}`, amt: cashTotal }
        ],
        cr: [
          { ledger: "A13", particular:cashTotal>0 && bankTotal>0 ? 'Collection/verified' : cashTotal>0 ? 'Collection' : 'Txn Verified', amt: payment },
        ],
        total_amount: payment,
        mode: cashTotal>0 && bankTotal>0 ? 'CASH/UPI' : cashTotal>0 ? 'CASH' : 'UPI',
        createdby:formData.associate,
        verifiedby:user
      };
      try {
          console.log(checkedItems)
         await Promise.all(
            checkedItems.map((item) =>
              update(ref(database, `ledgers/${item.txid}`), { status: 'collected' })
            )
          );
        await set(ledgerRef, ledgerData);
        await sendInvoice(payment,'CASH/ONLINE')
        console.log("Payment Successful",ledgerData);
        setCheckedItems([])
        setShowModal(false)
         Swal.fire({
          title: "Successful!",
          text: "✅ Payment Collected successfully",
          icon: "success"
        });
        const res2= await calculateLedgerWithDateRange(formData.ledgername,formData.fromdate,formData.todate,formData.associate)
        setlist(res2.transactions)
        setclosing(res2.closing_balance)
      } catch (err) {
        console.error(err);
        alert("Failed To Collect")
      }finally{
        hideLoader()
      }
    };

    useEffect(() => {
      setlist([])
      setclosing(0)
    }, [formData.associate])
    


const handleSubmit = async (e) => {
  e.preventDefault(); // Correct capitalization
    const res2= await calculateLedgerWithDateRange(formData.ledgername,formData.fromdate,formData.todate,formData.associate)
    setlist(res2.transactions)
    setclosing(res2.closing_balance)
    setCheckedItems([])
    console.log(res2)
    console.log("clicked")
};

  const sendInvoice = async (amount,mode) => {
  const associateData = users.find(item => item.uid === formData.associate) || {};
  const name=associateData.name||"Customer"
  const number=associateData.contact||null
  console.log(name,number,amount,mode)
  if(!number) return
    showLoader();
    try {
  const messagePayload = {
    messaging_product: "whatsapp",
    to: `91${number}`,
    type: "template",
    template: {
      name: "receipt_bill", // Your approved template name
      language: {
        code: "hi"
      },
      components: [
        {
          type: "body",
          parameters: [
          {
            type: "text",
            text: name // parameter 1
          },
          {
            type: "text",
            text: amount // parameter 1
          },
          {
            type: "text",
            text: mode // parameter 1
          },
          ]
        },
      
      ]
    }
  };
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

const calculateLedgerWithDateRange = async (ledgerId, startDateStr, endDateStr,associate) => {
  const ledgerRef = ref(db, "ledgers");
  const snapshot = await get(ledgerRef);
  if (!snapshot.exists()) return null;

  const entries = Object.values(snapshot.val());
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

   // Set full-day time range
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  let opening_balance = 0;
  let running_balance = 0;
  let transactions = [];
  let table_rows = [];

  for (let entry of entries) {
    if (entry.createdby !== associate) continue;
    const reference=entry.reference||"-"
    const mode=entry.mode||"-"
    const chq_date=entry.cq_date||"-"
    const txid=entry.id||""
    const cid=entry.customer_id||""
    const status = 'status' in entry ? entry.status : 'collected';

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
            txid,
            chq_date,
            reference,
            mode,
            status,
            cid,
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
            reference,
            chq_date,
            txid,
            mode,
            status,
            cid,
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
    date: moment(startDate).format("DD-MM-YYYY"),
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
      date: moment(tx.date).format("DD-MM-YYYY"),
      particular: tx.particular,
      reference: tx.reference,
      txid: tx.txid,
      chq_date:tx.chq_date,
      status: tx.status,
      mode: tx.mode,
      cid: tx.cid,
      dr_amt: tx.dr_amt,
      cr_amt: tx.cr_amt,
      balance: running_balance,
    });
  }

  return {
    opening_balance,
    closing_balance: running_balance,
    transactions: table_rows,
  };
};



const handleMarkAsPaid = async () => {
  if (checkedItems.length === 0) return;
  const cashItems = checkedItems.filter(item => item.mode === "CASH");
  const bankItems = checkedItems.filter(item => item.mode === "CHEQUE" || item.mode === "UPI");
  const cashAmt = cashItems.reduce((sum, item) => sum + parseFloat(item.dr_amt || 0), 0);
  const bankAmt = bankItems.reduce((sum, item) => sum + parseFloat(item.dr_amt || 0), 0);
  console.log(cashItems,bankItems)
  setCashTotal(cashAmt);
  setBankTotal(bankAmt);
  setShowModal(true);
};

const handlecheque = async (chq) => {
      showLoader()
      const username=users.find(item=>item.uid===formData.associate)?.name
      const ledgerRef = push(ref(db, "ledgers"));
      const ledgerData = {
        id: ledgerRef.key,
        date: new Date().toISOString(),
        chq_date:chq.chq_date,
        reference:chq.reference,
        dr: [
          { ledger: "A18", particular: `Cheque No ${chq.reference} from - ${username}`, amt: chq.dr_amt },
        ],
        cr: [
          { ledger: "A13", particular: `Cheque No ${chq.reference} Collected`, amt: chq.dr_amt },
        ],
        total_amount: chq.dr_amt,
        createdby:formData.associate,
        verifiedby:user
      };
      try {
        await update(ref(database, `ledgers/${chq.txid}`), { status: 'collected' })
        const newRef = push(ref(database, "cheque_collection"));
        const data = {
            id: newRef.key,
            date: new Date().toISOString(),
            status: "Pending", // For admin to approve
            user_id: formData.associate, // if user is logged in
            name:username,
            chq_date:chq.chq_date,
            reference:chq.reference,
            particular:chq.particular,
            amt:chq.dr_amt,
            customer_id:chq.cid
        };
        await set(newRef, data);
        await set(ledgerRef, ledgerData);
        await sendInvoice(chq.dr_amt,`CHEQUE (${chq.reference})`)
        console.log("Payment Successful",ledgerData);
         Swal.fire({
          title: "Successful!",
          text: "✅ Cheque Collected successfully",
          icon: "success",
          timer:2000
        });
        const res2= await calculateLedgerWithDateRange(formData.ledgername,formData.fromdate,formData.todate,formData.associate)
        setlist(res2.transactions)
        setclosing(res2.closing_balance)
      } catch (err) {
        console.error(err);
        alert("Failed To Collect")
      }finally{
        hideLoader()
      }
    };

 const handleStatusChange = async (ledger, newStatus) => {
   await handlecheque(ledger)
  }

  const cashAmt = checkedItems.filter(item => item.mode === "CASH").reduce((sum, item) => sum + parseFloat(item.dr_amt || 0), 0);
  const bankAmt = checkedItems.filter(item => item.mode === "CHEQUE" || item.mode === "UPI").reduce((sum, item) => sum + parseFloat(item.dr_amt || 0), 0);


  return (<>
{showModal && (
  <div
    style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }}
    onClick={(e) => {
      if (e.target === e.currentTarget) {
        setShowModal(false); // Close if click outside modal
      }
    }}
    onKeyDown={(e) => {
      if (e.key === 'Escape') setShowModal(false);
    }}
    tabIndex="-1" // for accessibility
  >
    <div
      style={{
        backgroundColor: 'white',
        padding: '30px',
        borderRadius: '12px',
        boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        maxWidth: '600px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}
      onClick={(e) => e.stopPropagation()} // prevent closing when clicking inside
    >
      {/* Title */}
      <h3 style={{ margin: 0, textAlign: 'center', fontSize: '1.3rem', fontWeight: '600' }}>
        Payment Summary
      </h3>

      {/* Denomination Section (Only if cashTotal > 0) */}
      {cashTotal > 0 && (
        <div style={{ flex: '1 1 100%', padding: '10px 0' }}>
          <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
            💵 Enter Cash Denomination
          </label>
          <Denomination onTotalChange={setTotals} />
        </div>
      )}

      {/* Summary Section */}
      <div style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span>💰 Cash Total:</span>
          <strong>₹{cashTotal.toFixed(2)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span>🏦 Bank Total:</span>
          <strong>₹{bankTotal.toFixed(2)}</strong>
        </div>
        <hr style={{ margin: '12px 0', border: 'none', borderTop: '1px dashed #ccc' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
          <span>✅ Total Amount:</span>
          <strong>₹{(cashTotal + bankTotal).toFixed(2)}</strong>
        </div>
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '10px' }}>
        <button
          onClick={async () => {
            const total = cashTotal + bankTotal;
            if (total <= 0) {
              await Swal.fire({
                icon: 'warning',
                title: 'Invalid Amount',
                text: 'Total amount must be greater than ₹0 to proceed.',
                confirmButtonColor: '#249CA2',
              });
              return;
            }
            console.log(cashTotal,Totals.totalAmount)
            if (cashTotal!==0 && cashTotal !== Totals.totalAmount) {
              await Swal.fire({
                icon: 'warning',
                title: 'Invalid Denomination',
                text: 'Cash Amount Denomination is not Matching.',
                confirmButtonColor: '#249CA2',
              });
              return;
            }

            const result = await Swal.fire({
              title: 'Confirm Payment?',
              text: `You are about to receive ₹${total.toFixed(2)}. Proceed?`,
              icon: 'question',
              showCancelButton: true,
              confirmButtonColor: '#249CA2',
              cancelButtonColor: '#9e9e9e',
              confirmButtonText: 'Yes, Proceed',
              cancelButtonText: 'Cancel',
            });

            if (result.isConfirmed) {
              await handlePayment(); // Your existing payment logic
            }
          }}
          // disabled={loading} // Add `loading` state if async
          style={{
            padding: '10px 24px',
            backgroundColor: '#249CA2',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            // cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
            '✅ Proceed'
        </button>

        <button
          onClick={() => setShowModal(false)}
          // disabled={loading}
          style={{
            padding: '10px 24px',
            backgroundColor: '#f44336',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            // cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '500',
          }}
        >
          ❌ Cancel
        </button>
      </div>
    </div>
  </div>
)}

<Link to={'/'}><div style={{
    background:'#249CA2',
    height:50,
    width:'100%',
    display:'flex',
    alignItems:'center',
    color:'white',
    gap:10,
    marginBottom:10
    }}> <i style={{paddingLeft:20}} class="fa-solid fa-arrow-left"></i>
    <label style={{fontWeight:700,fontSize:12,color:'white'}}>Back</label>
</div>
</Link>
<div style={{ maxWidth: 960, fontFamily: "Arial" ,fontSize:12,margin:'auto'}}>
 <h2 style={{ textAlign: "center" }}>COLLECTION LEDGER</h2>

   <form onSubmit={handleSubmit} style={{fontSize:14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between',borderRadius:5 ,margin:"10px 0"}}>
        
        {/* Basic fields */}
        {[
          { label: 'From Date', name: 'fromdate',type:'date'},
          { label: 'To Date', name: 'todate',type:'date'},
          { label: 'Associates', name: 'associate',options:users.map(item=>({label:item.name,id:item.uid}))},
        ].map((field, idx) => (
          <div key={idx} style={{
            flex: '1 1 45%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
            {field.name === 'associate'? (
            <select
              required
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
              <option value={''} >select</option>
              {field.options.map(item=>(<option key={item.id} value={item.id} >{item.label}</option>))}
             
            </select>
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
        ))}
        <div style={{ width: '100%', textAlign: 'center',display:'grid',placeItems:'center'}}>
          <button
            type="submit"
            style={{
              backgroundColor: '#249CA2',
              color: 'white',
              padding: '8px 30px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            SEARCH
          </button>
        </div>
</form>
        {/* Ledger Table */}
<div style={{ border: "1px solid #ccc", borderRadius: "10px", overflow: "hidden",marginBottom:30 }}>
  <table style={{ width: "100%", borderCollapse: "collapse" }}>
    <thead>
      <tr style={{ background: "#f4f4f4", fontWeight: "bold" }}>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>S No</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Select</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Date</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Particular</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Mode of Payment</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Reference No</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Status</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Dr</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Cr</th>
        <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "center" }}>Balance</th>
      </tr>
    </thead>
    <tbody>
      {list.length > 0 ? (
        list.map((item, index) => (
          <tr
            key={index}
            style={{
              background: index % 2 === 0 ? "#fff" : "#f9f9f9",
            }}
          >
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{index + 1}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>
              <input
              disabled={item.dr_amt===0||item.status==='collected'||item.mode==="CHEQUE"}
              type="checkbox"
              checked={checkedItems.some((x) => x.txid === item.txid)}
              onChange={() => handleCheck(item)}
              />
            </td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.date}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.particular}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.mode}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.reference}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }} >
                      {item.mode==='CHEQUE'&&<select
                        value={item.status}
                        disabled={item.status!=='pending'}
                        onChange={(e) => handleStatusChange(item, e.target.value)}
                        style={{
                          padding: "6px",
                          borderRadius: "4px",
                          border: "1px solid #ccc",
                          fontSize: "12px",
                        }}
                      >
                        <option value="pending">Pending</option>
                        <option value="accept">Accept</option>
                       {item.status==='collected'&&(<option value="collected">Collected</option>)}
                        
                      </select>}
                    </td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", }}>{item.dr_amt}</td>
            <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", }}>{item.cr_amt}</td>
           <td style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "right", fontWeight: "bold" }}>
            {item.balance >= 0
                ? item.balance === 0 ?0:`${item.balance.toFixed(2)} Dr`
                : `${Math.abs(item.balance).toFixed(2)} Cr`}
            </td>
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan="10" style={{ padding: "10px", textAlign: "center" }}>No Transaction Found</td>
        </tr>
      )}
    </tbody>
  </table>
</div>
{closing!==0&&<>
  <div className="text-right mb-4 pr-1 flex justify-end gap-6">
                  <div>
                    <span className="text-sm font-bold text-gray-700">Cash Amount: </span>
                    <span className="text-base font-extrabold text-[#249CA2]">
                        ₹{cashAmt.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">Bank Amount: </span>
                    <span className="text-base font-extrabold text-[#249CA2]">
                        ₹{bankAmt.toFixed(2)}
                    </span>
                  </div>
                </div>
 <div style={{ width: '100%', textAlign: 'center',display:'grid',placeItems:'center'}}>
          <button
            type="button"
            onClick={handleMarkAsPaid}
            style={{
              backgroundColor: '#249CA2',
              color: 'white',
              padding: '8px 30px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              marginBottom:20
            }}
          >
           {`Review Collection`}
          </button>
    </div>
    </>}

</div>
</>)
}

export default Cash_collection

