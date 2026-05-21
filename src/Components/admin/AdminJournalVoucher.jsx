
import React, { useState, useEffect } from "react";
import { getDatabase, ref, get, push, set } from "firebase/database";
import { Link } from "react-router-dom";
import moment from "moment";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";

const AdminJournalVoucher = () => {
  const { showLoader, hideLoader } = useLoader();
  const db = getDatabase();

  // --- State for the new Journal Voucher form ---
  const [accounts, setAccounts] = useState([]); // List of all available ledgers
  const [narration, setNarration] = useState("");
  const [entries, setEntries] = useState([]); // List of previously saved vouchers
  const [date, setDate] = useState(moment().format("YYYY-MM-DD")); // Voucher date, default to today

  // State to manage individual line item being added
  const [newLineItem, setNewLineItem] = useState({
    ledger: "",
    amount: "",
    particular: "",
    type: "debit" // 'debit' or 'credit'
  });

  // State for the actual debit and credit line items
  const [debits, setDebits] = useState([]);
  const [credits, setCredits] = useState([]);

  // --- Utility Functions ---

  // Calculates the sum of all amounts in an array of entries
  const calculateTotal = (arr) => {
    return arr.reduce((sum, entry) => sum + Number(entry.amount), 0);
  };

  const totalDebit = calculateTotal(debits);
  const totalCredit = calculateTotal(credits);

  // Helper to get Ledger Name from Pushkey
  const getLedgerName = (pushKey) => {
    const account = accounts.find(acc => acc.Pushkey === pushKey);
    return account ? account.LedgerName : pushKey;
  };

  // --- Handlers ---

  const handleLineItemChange = (e) => {
    const { name, value } = e.target;
    setNewLineItem((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddEntry = (e) => {
    e.preventDefault();

    if (!newLineItem.ledger || !newLineItem.amount || Number(newLineItem.amount) <= 0) {
      Swal.fire({
        title: "Validation Error",
        text: "Please select a ledger and enter a valid amount.",
        icon: "warning"
      });
      return;
    }

    const entry = {
      ...newLineItem,
      amount: Number(newLineItem.amount),
    };

    if (newLineItem.type === "debit") {
      setDebits((prev) => [...prev, entry]);
    } else {
      setCredits((prev) => [...prev, entry]);
    }

    // Reset line item form, keeping type for convenience
    setNewLineItem({ ledger: "", amount: "", particular: "", type: newLineItem.type });
  };

  const handleRemoveEntry = (index, type) => {
    if (type === "debit") {
      setDebits((prev) => prev.filter((_, i) => i !== index));
    } else {
      setCredits((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async () => {
    // e.preventDefault();
    if (debits.length === 0 || credits.length === 0) {
      Swal.fire({
        title: "Validation Error",
        text: "The voucher must have at least one Debit and one Credit entry.",
        icon: "warning"
      });
      return;
    }

    if (totalDebit !== totalCredit) {
      Swal.fire({
        title: "Validation Error",
        text: `Debit Total (₹${totalDebit}) must equal Credit Total (₹${totalCredit}).`,
        icon: "warning"
      });
      return;
    }

    showLoader();
    try {
      const newRef = push(ref(db, "ledgers"));

      // Format entries for Firebase storage
      const formattedDebits = debits.map(d => ({
        ledger: d.ledger,
        particular: d.particular || "Journal Voucher",
        amt: d.amount
      }));
      const formattedCredits = credits.map(c => ({
        ledger: c.ledger,
        particular: c.particular || "Journal Voucher",
        amt: c.amount
      }));

      const voucher = {
        id: newRef.key,
        date: new Date(date).toISOString(),
        dr: formattedDebits,
        cr: formattedCredits,
        total_amount: totalDebit,
        narration: narration,
        voucher_type: "Journal",
        createdAt: new Date().toISOString()
      };

      await set(newRef, voucher);

      Swal.fire({
        title: "Successful",
        text: 'Journal Voucher Successfully Saved!',
        icon: "success"
      });

      // Update local entries list
      setEntries(prev => [voucher, ...prev]);
      // Reset form
      setDebits([]);
      setCredits([]);
      setNarration("");
      setNewLineItem({ ledger: "", amount: "", particular: "", type: "debit" });
    } catch (error) {
      console.error("Error saving journal voucher:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to save journal voucher.",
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
        <h2 style={{ textAlign: "center" }}>JOURNAL VOUCHER ENTRY (Multi-Entry)</h2>

        <form >
          {/* Narration and Line Item Entry */}
          <div style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8, marginBottom: 20 }}>
            <h3 style={{ marginTop: 0 }}>Add New Entry</h3>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Date</label>
                <input
                  type="date"
                  name="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  style={{ width: "100%", padding: 8,border: "1px solid #ddd"}}
                />
              </div>

            {/* Narration Input */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Narration (Overall Voucher)</label>
              <textarea
                name="narration"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                required
                style={{ width: "100%", padding: 8, minHeight: 60, boxSizing: 'border-box',border: "1px solid #ddd" }}
              />
            </div>

            {/* Line Item Inputs */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end" }}>
              {/* Debit/Credit Selector */}
              <div style={{ flex: "0 0 100px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Type</label>
                <select
                  name="type"
                  value={newLineItem.type}
                  onChange={handleLineItemChange}
                  style={{ width: "100%", padding: 8,border: "1px solid #ddd" }}
                >
                  <option value="debit">Debit (Dr.)</option>
                  <option value="credit">Credit (Cr.)</option>
                </select>
              </div>

              {/* Ledger Selector */}
              <div style={{ flex: "1 1 200px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Ledger Account</label>
                <select
                  name="ledger"
                  value={newLineItem.ledger}
                  onChange={handleLineItemChange}
                  required
                  style={{ width: "100%", padding: 8,border: "1px solid #ddd" }}
                >
                  <option value="">Select Ledger</option>
                  {accounts.map((acc, idx) => (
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
                  value={newLineItem.amount}
                  onChange={handleLineItemChange}
                  required
                  style={{ width: "100%", padding: 8,border: "1px solid #ddd"}}
                />
              </div>

              {/* Particulars Input (Optional) */}
              <div style={{ flex: "1 1 200px" }}>
                <label style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Particulars (Optional)</label>
                <input
                  type="text"
                  name="particular"
                  value={newLineItem.particular}
                  onChange={handleLineItemChange}
                  style={{ width: "100%", padding: 8,border: "1px solid #ddd" }}
                />
              </div>

              {/* Add Button */}
              <div style={{ flex: "0 0 auto" }}>
                <button
                  onClick={handleAddEntry}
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
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Debit/Credit Entries Display and Summary */}
          <div style={{ display: "flex", gap: 20, marginBottom: 20 }}>
            {/* Debit Table */}
            <div style={{ flex: 1, border: `1px solid ${totalDebit !== totalCredit ? '#ff0000' : '#ddd'}` }}>
              <h4 style={{ margin: 10, color: totalDebit !== totalCredit ? '#ff0000' : '#333' }}>
                Debit Entries (Total: ₹{totalDebit.toFixed(2)})
              </h4>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle, width: '40%' }}>Ledger</th>
                    <th style={{ ...thStyle, width: '30%' }}>Particulars</th>
                    <th style={{ ...thStyle, width: '20%', textAlign: 'right' }}>Amount</th>
                    <th style={{ ...thStyle, width: '10%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {debits.map((entry, index) => (
                    <tr key={index}>
                      <td style={tdStyle}>{getLedgerName(entry.ledger)}</td>
                      <td style={tdStyle}>{entry.particular}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{entry.amount.toFixed(2)}</td>
                      <td style={tdStyle}>
                        <i
                          className="fa-solid fa-trash"
                          onClick={() => handleRemoveEntry(index, 'debit')}
                          style={{ color: 'red', cursor: 'pointer' }}
                        />
                      </td>
                    </tr>
                  ))}
                  {debits.length === 0 && (
                      <tr><td colSpan="4" style={{...tdStyle, textAlign: 'center'}}>No Debit entries added yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Credit Table */}
            <div style={{ flex: 1, border: `1px solid ${totalDebit !== totalCredit ? '#ff0000' : '#ddd'}` }}>
              <h4 style={{ margin: 10, color: totalDebit !== totalCredit ? '#ff0000' : '#333' }}>
                Credit Entries (Total: ₹{totalCredit.toFixed(2)})
              </h4>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle, width: '40%' }}>Ledger</th>
                    <th style={{ ...thStyle, width: '30%' }}>Particulars</th>
                    <th style={{ ...thStyle, width: '20%', textAlign: 'right' }}>Amount</th>
                    <th style={{ ...thStyle, width: '10%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {credits.map((entry, index) => (
                    <tr key={index}>
                      <td style={tdStyle}>{getLedgerName(entry.ledger)}</td>
                      <td style={tdStyle}>{entry.particular}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{entry.amount.toFixed(2)}</td>
                      <td style={tdStyle}>
                        <i
                          className="fa-solid fa-trash"
                          onClick={() => handleRemoveEntry(index, 'credit')}
                          style={{ color: 'red', cursor: 'pointer' }}
                        />
                      </td>
                    </tr>
                  ))}
                  {credits.length === 0 && (
                      <tr><td colSpan="4" style={{...tdStyle, textAlign: 'center'}}>No Credit entries added yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

            </form>
          {/* Submission Button */}
          <div style={{ width: "100%", textAlign: "center", marginBottom: 20 }}>
            <button
              onClick={handleSubmit}
              disabled={totalDebit !== totalCredit || debits.length === 0 || credits.length === 0}
              style={{
                background: totalDebit !== totalCredit ? "#ccc" : "#249CA2",
                color: "white",
                padding: "10px 40px",
                fontSize: "16px",
                border: "none",
                borderRadius: "6px",
                cursor: totalDebit !== totalCredit ? "not-allowed" : "pointer"
              }}
            >
              Post Journal Voucher
            </button>
            {totalDebit !== totalCredit && (
              <p style={{ color: 'red', margin: '5px 0 0' }}>**Debit and Credit totals must match to submit.**</p>
            )}
          </div>

        {/* --- Previous Vouchers Table --- */}
        <hr/>
        {/* <h3 style={{ textAlign: "center", marginTop: 30 }}>PREVIOUS JOURNAL VOUCHERS</h3>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
            <thead>
              <tr style={{ background: "#f8f8f8" }}>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Narration</th>
                <th style={thStyle}>Details</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((voucher) => (
                <tr key={voucher.id}>
                  <td style={tdStyle}>{moment(voucher.date).format("DD-MMM-YYYY")}</td>
                  <td style={tdStyle}>{voucher.narration}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 'bold', color: 'green' }}>Debit:</div>
                    {voucher.dr.map((item, i) => (
                        <div key={`dr-${i}`}>{getLedgerName(item.ledger)} - ({item.particular})</div>
                    ))}
                    <div style={{ fontWeight: 'bold', color: 'red', marginTop: 5 }}>Credit:</div>
                    {voucher.cr.map((item, i) => (
                        <div key={`cr-${i}`}>{getLedgerName(item.ledger)} - ({item.particular})</div>
                    ))}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>{Number(voucher.total_amount).toFixed(2)}</td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr><td colSpan="4" style={{...tdStyle, textAlign: 'center'}}>No journal vouchers found.</td></tr>
              )}
            </tbody>
          </table> 
        </div>*/}
      </div>
    </>
  );
};

export default AdminJournalVoucher;
