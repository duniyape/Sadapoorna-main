import React, { useState, useEffect } from "react";
import { getDatabase, ref, get, push, set } from "firebase/database";
import { Link } from "react-router-dom";
import moment from "moment";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";
import {User } from 'lucide-react'

const AdminPaymentVoucher = () => {
  const { showLoader, hideLoader } = useLoader();
  const db = getDatabase();

  // --- State for the new Payment Voucher form ---
  const [accounts, setAccounts] = useState([]); // List of all available ledgers
  const [Useraccounts, setUserAccounts] = useState([]); // List of all available ledgers
  const [narration, setNarration] = useState("");
  const [entries, setEntries] = useState([]); // List of previously saved vouchers

  // State for the single Credit entry (Cash/Bank)
  const [creditLedger, setCreditLedger] = useState("");
  const [creditAmount, setCreditAmount] = useState(0);

  // State for the multiple Debit entries (Expenses/Liabilities)
  const [debitLineItems, setDebitLineItems] = useState([]);
  
  // State to manage individual debit line item being added
  const [newDebitItem, setNewDebitItem] = useState({
    ledger: "",
    amount: "",
    particular: ""
  });
   const [clientName, setClientName] = useState('');
  const [clientSuggestions, setClientSuggestions] = useState([]);
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const [clientID, setClientID] = useState('');


  // --- Utility Functions ---

  // Calculates the sum of all debit amounts
  const totalDebit = debitLineItems.reduce((sum, item) => sum + Number(item.amount), 0);
  const totalCredit = Number(creditAmount);

  // Helper to get Ledger Name from Pushkey
  const getLedgerName = (pushKey) => {
    const account = accounts.find(acc => acc.Pushkey === pushKey);
    return account ? account.LedgerName : pushKey;
  };

  // Filter accounts to only show Cash/Bank accounts for the Credit side
  const cashBankAccounts = accounts.filter(acc => 
    acc.GroupName?.includes("G5") || 
    acc.GroupName?.includes("G6")
  );

  // --- Handlers for Debit Line Items ---

  const handleDebitItemChange = (e) => {
    const { name, value } = e.target;
    setNewDebitItem((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddDebitItem = (e) => {
    e.preventDefault();

    if (!newDebitItem.ledger || !newDebitItem.amount || Number(newDebitItem.amount) <= 0) {
      Swal.fire({
        title: "Validation Error",
        text: "Please select a Debit ledger and enter a valid amount.",
        icon: "warning"
      });
      return;
    }

    const item = {
      ...newDebitItem,
      amount: Number(newDebitItem.amount),
    };

    setDebitLineItems((prev) => [...prev, item]);
    
    // Update the single Credit amount to match the new total debit
    setCreditAmount(totalDebit + Number(newDebitItem.amount));

    // Reset line item form
    setNewDebitItem({ ledger: "", amount: "", particular: "" });
  };

  const handleRemoveDebitItem = (index) => {
    const newItems = debitLineItems.filter((_, i) => i !== index);
    setDebitLineItems(newItems);
    
    // Update the single Credit amount to match the new total debit
    const newTotalDebit = newItems.reduce((sum, item) => sum + Number(item.amount), 0);
    setCreditAmount(newTotalDebit);
  };

  // --- Submission Handler ---

  const handleSubmit = async (e) => {
    e.preventDefault();
     if(clientName!==""&&!clientID){
      Swal.fire({
        title: "Validation Error",
        text: "Please select a valid Account Holder from the suggestions.",
        icon: "warning"
      });
      return;
    }

    if (!creditLedger || debitLineItems.length === 0 || totalDebit !== totalCredit) {
      Swal.fire({
        title: "Validation Error",
        text: "Please select a Credit account, add at least one Debit entry, and ensure Debits and Credits match.",
        icon: "warning"
      });
      return;
    }

    showLoader();
    try {
      const newRef = push(ref(db, "ledgers"));
      const voucherDate = new Date().toISOString();

      // Format Debit entries
      const formattedDebits = debitLineItems.map(d => ({
        ledger: d.ledger,
        particular: d.particular || "Payment Voucher",
        amt: d.amount
      }));
      
      // Format the single Credit entry
      const formattedCredit = [{
        ledger: creditLedger,
        particular: narration || "Payment Voucher",
        amt: totalCredit
      }];

      const voucher = {
        id: newRef.key,
        date: voucherDate,
        dr: formattedDebits,
        cr: formattedCredit,
        total_amount: totalCredit,
        narration: narration,
        Account:clientID,
        voucher_type: "Payment"
      };

      await set(newRef, voucher);
      Swal.fire({
        title: "Successful",
        text: 'Payment Voucher Successfully Saved!',
        icon: "success"
      });

      // Update local entries list
      setEntries(prev => [voucher, ...prev]);

      // Reset form
      setDebitLineItems([]);
      setCreditLedger("");
      setCreditAmount(0);
      setNarration("");
      setClientID('');
      setClientName('');
      setNewDebitItem({ ledger: "", amount: "", particular: "" });

    } catch (error) {
      console.error("Error saving payment voucher:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to save payment voucher.",
        icon: "error"
      });
    } finally {
      hideLoader();
    }
  };

  // --- Data Fetching Hooks ---

  useEffect(() => {
    const fetchLedgers = async () => {
      showLoader();
      try {
        const ledgerRef = ref(db, "accounting/ledgers");
        const ledgerSnap = await get(ledgerRef);
        if (ledgerSnap.exists()) {
          setAccounts(Object.values(ledgerSnap.val()));
        } else {
          setAccounts([]);
        }
      } catch (error) {
        console.error("Error fetching ledgers:", error);
      } finally {
        hideLoader();
      }
    };
    fetchLedgers();
  }, [db]);

 useEffect(() => {
  const fetchEntries = async () => {
    showLoader();
    try {
      const snapshot = await get(ref(db, "vendors"));
      const snapshot1 = await get(ref(db, "users"));

      if (snapshot.exists() && snapshot1.exists()) {
        const vendors = Object.values(snapshot.val());
        const users = Object.values(snapshot1.val()).filter(item => item.approved);

        // Convert vendors into common structure
        const vendorList = vendors.map(item => ({
          name: item.owner,
          detail: item.gstin,
          id: item.contact,
          type: "vendor"
        }));
        // Convert users into common structure
        const userList = users.map(item => ({
          name: item.name,
          detail: item.empID,
          id: item.uid,
          type: "user"
        }));

        // Merge both arrays
        const mergedList = [...vendorList, ...userList];
        setUserAccounts(mergedList)
        console.log("Merged List:", mergedList);
      }
    } catch (error) {
      console.error("Error fetching payment entries:", error);
    } finally {
      hideLoader();
    }
  };

  fetchEntries();
}, [db]);
  

    const handleClientNameChange = (e) => {
    const value = e.target.value;
    setClientName(value);
    setClientID(''); // Reset client ID on change

    if (value.length > 1) {
        const matches = Useraccounts
            .filter(item => 
                item.name.toLowerCase().includes(value.toLowerCase())
            )
            .slice(0, 5); // Limit to top 5 suggestions
        setClientSuggestions(matches);
        setShowClientSuggestions(matches.length > 0);
    } else {
        setClientSuggestions([]);
        setShowClientSuggestions(false);
    }
};
  const fillClientDetails = (clientData) => {
        setClientName(clientData.name);
        setClientID(clientData.id || '');
        setShowClientSuggestions(false); // Hide suggestions after selection
    };


  // --- Styling ---

  const tdStyle = {
    padding: "10px",
    borderBottom: "1px solid #eee",
    fontSize: 13
  };

  const thStyle = {
    padding: "10px",
    borderBottom: "1px solid #ddd",
    textAlign: "left"
  };

  // --- Component Render ---

  return (
    <>
      <Link to="/">
        <div
          style={{
            background: "#249CA2",
            height: 50,
            display: "flex",
            alignItems: "center",
            color: "white",
            gap: 10,
            paddingLeft: 20,
            marginBottom: 10
          }}
        >
          <i className="fa-solid fa-arrow-left" />
          <label style={{ fontWeight: 700, fontSize: 12 }}>Back</label>
        </div>
      </Link>
      
      <div style={{ maxWidth: 960, margin: "auto", fontFamily: "Arial", padding: 10, fontSize: 14 }}>
        <h2 style={{ textAlign: "center" }}>PAYMENT VOUCHER ENTRY</h2>

        <form onSubmit={handleSubmit}>
          
          {/* Credit Details (Payment Source) */}
          <div style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8, marginBottom: 20, background: '#f9f9f9' }}>
            <h3 style={{ marginTop: 0, color: '#d9534f' }}>Credit Entry (Payment Source)</h3>
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Account Paid From (Credit)</label>
                <select
                  name="creditLedger"
                  value={creditLedger}
                  onChange={(e) => setCreditLedger(e.target.value)}
                  required
                  style={{ width: "100%", padding: 8, border: '1px solid #d9534f' }}
                  disabled={debitLineItems.length === 0}
                >
                  <option value="">Select Cash/Bank Account</option>
                  {cashBankAccounts.map((acc, idx) => (
                    <option key={idx} value={acc.Pushkey}>
                      {acc.LedgerName}
                    </option>
                  ))}
                </select>
                <small style={{color: '#d9534f'}}>**This account will be credited (reduced).**</small>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Total Amount Paid (Credit)</label>
                <input
                  type="text"
                  value={`₹ ${totalCredit.toFixed(2)}`}
                  readOnly
                  style={{ width: "100%", padding: 8, background: '#fff0f0', border: '1px solid #d9534f', fontWeight: 'bold' }}
                />
                <small style={{color: '#d9534f'}}>**Automatically matches total debits.**</small>
              </div>
            </div>
          </div>
          
          {/* Debit Line Item Entry (What was paid for) */}
          <div style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8, marginBottom: 20 }}>
            <h3 style={{ marginTop: 0, color: '#5cb85c' }}>Debit Entries (What Was Paid For)</h3>
            
            {/* Debit Line Item Inputs */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end", marginBottom: 15 }}>
              
              {/* Ledger Selector */}
              <div style={{ flex: "1 1 200px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>To Ledger Account</label>
                <select
                  name="ledger"
                  value={newDebitItem.ledger}
                  onChange={handleDebitItemChange}
                  style={{ width: "100%", padding: 8, border: '1px solid #5cb85c' }}
                >
                  <option value="">Select Ledger</option>
                  {accounts.filter(item=>item.GroupType==="Liabilities"||item.GroupType==="Expenditure").map((acc, idx) => (
                    <option key={idx} value={acc.Pushkey}>
                      {acc.LedgerName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount Input */}
              <div style={{ flex: "0 0 120px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Amount (₹)</label>
                <input
                  type="number"
                  name="amount"
                  value={newDebitItem.amount}
                  onChange={handleDebitItemChange}
                  style={{ width: "100%", padding: 8, border: '1px solid #5cb85c' }}
                />
              </div>

              {/* Particulars Input (Optional) */}
              <div style={{ flex: "1 1 200px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Particulars (Optional)</label>
                <input
                  type="text"
                  name="particular"
                  value={newDebitItem.particular}
                  onChange={handleDebitItemChange}
                  style={{ width: "100%", padding: 8,border: '1px solid #5cb85c' }}
                />
              </div>

              {/* Add Button */}
              <div style={{ flex: "0 0 auto" }}>
                <button
                  onClick={handleAddDebitItem}
                  type="button"
                  style={{
                    background: "#5cb85c",
                    color: "white",
                    padding: "8px 15px",
                    fontSize: "14px",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    height: 36
                  }}
                >
                  Add Debit
                </button>
              </div>
            </div>
            
            {/* Narration Input (Overall Voucher) */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Narration (Overall Voucher)</label>
              <textarea
                name="narration"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                required
                style={{ width: "100%", padding: 8, minHeight: 60, boxSizing: 'border-box',border: '1px solid #5cb85c' }}
              />
            </div>
             <div className="relative">
                {/* The custom input that triggers autocomplete logic */}
                <InputGroup 
                    icon={User} 
                    label="Account Holder Name" 
                    id="client-name" 
                    type="text" 
                    value={clientName} 
                    onChange={handleClientNameChange} 
                    onFocus={() => clientName.length > 1 && clientSuggestions.length > 0 && setShowClientSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowClientSuggestions(false), 200)} // Delay hiding for click
                    placeholder="Start typing..." 
                    // required 
                />
                {/* Suggestions Dropdown */}
                {showClientSuggestions && clientSuggestions.length > 0 && (
                    <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto mt-1">
                        {clientSuggestions.map((client) => (
                            <li 
                                key={client.id}
                                onMouseDown={() => fillClientDetails(client)} // Use onMouseDown to trigger before onBlur fires
                                className="p-3 text-sm text-gray-800 hover:bg-indigo-50 cursor-pointer transition duration-100 border-b border-gray-100 last:border-b-0"
                            >
                                <div className="font-medium">{client.name}</div>
                                <div className="text-xs text-gray-500">{client.detail}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            
            {/* Debit Line Item Table */}
            <div style={{ border: `1px solid ${totalDebit !== totalCredit ? '#ff0000' : '#ddd'}`, marginTop: 15 }}>
              <h4 style={{ margin: 10, color: '#5cb85c' }}>
                Debit Entries Summary (Total: ₹{totalDebit.toFixed(2)})
              </h4>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle, width: '40%' }}>Ledger (Debit)</th>
                    <th style={{ ...thStyle, width: '30%' }}>Particulars</th>
                    <th style={{ ...thStyle, width: '20%', textAlign: 'right' }}>Amount</th>
                    <th style={{ ...thStyle, width: '10%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {debitLineItems.map((item, index) => (
                    <tr key={index}>
                      <td style={tdStyle}>{getLedgerName(item.ledger)}</td>
                      <td style={tdStyle}>{item.particular}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{item.amount.toFixed(2)}</td>
                      <td style={tdStyle}>
                        <i
                          className="fa-solid fa-trash"
                          onClick={() => handleRemoveDebitItem(index)}
                          style={{ color: 'red', cursor: 'pointer' }}
                        />
                      </td>
                    </tr>
                  ))}
                  {debitLineItems.length === 0 && (
                      <tr><td colSpan="4" style={{...tdStyle, textAlign: 'center'}}>No Debit entries added yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            
          </div>

          {/* Submission Button */}
          <div style={{ width: "100%", textAlign: "center", marginBottom: 20 }}>
            <button
              type="submit"
              disabled={totalDebit !== totalCredit || !creditLedger || debitLineItems.length === 0}
              style={{
                background: totalDebit !== totalCredit || !creditLedger ? "#ccc" : "#249CA2",
                color: "white",
                padding: "10px 40px",
                fontSize: "16px",
                border: "none",
                borderRadius: "6px",
                cursor: totalDebit !== totalCredit || !creditLedger ? "not-allowed" : "pointer"
              }}
            >
              Post Payment Voucher
            </button>
            {(totalDebit !== totalCredit || !creditLedger) && (
              <p style={{ color: 'red', margin: '5px 0 0' }}>**Ensure a Credit Account is selected and Total Debits (₹{totalDebit.toFixed(2)}) match Total Credit (₹{totalCredit.toFixed(2)}) to submit.**</p>
            )}
          </div>
        </form>
      </div>
    </>
  );
};

export default AdminPaymentVoucher;

// --- Custom Input Group Component for cleaner form code ---
const InputGroup = ({ icon: Icon, label, id, type, value, onChange, size, ...props }) => (
    <div>
        <label htmlFor={id} className={`block ${size === 'sm' ? 'text-xs' : 'text-sm'} font-medium text-gray-700 mb-1 flex items-center`}>
            {Icon && <Icon className="w-4 h-4 mr-1 text-gray-500" />}
            {label}
        </label>
        <input
            type={type}
            id={id}
            value={value}
            onChange={onChange}
            className={`w-full ${size === 'sm' ? 'p-2 text-sm' : 'p-3'} border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150`}
            {...props}
        />
    </div>
);