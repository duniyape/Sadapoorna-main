import React, { useState, useEffect, useMemo } from 'react';
import { Link } from "react-router"; 
import { useLoader } from '../../loader/LoaderContext';
import { get, ref } from 'firebase/database';
import { database } from '../../Database/firebase';
import moment from 'moment';

// --- Tailwind Helper Classes (Provided in the original code) ---
const thClass = 'py-3 px-4 border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wider';
const tdClass = 'py-3 px-4 border-b border-gray-200 text-sm text-gray-700 whitespace-nowrap';
const alignRightTh = 'py-3 px-4 border-b border-gray-200 text-right text-xs font-semibold uppercase tracking-wider';
const alignRightTd = 'py-3 px-4 border-b border-gray-200 text-sm text-gray-700 text-right font-medium';
// -----------------------------------------------------------

function Payment_History({ user }) {
    const { showLoader, hideLoader } = useLoader();
    
    // State initialization: Set current date for 'todate' for a default view
    const [list, setlist] = useState([]);
    const [formData, setFormData] = useState({
        ledgername: 'A13',
        fromdate: '', // Keep empty to fetch all history (or set a very old date)
        todate: moment().format('YYYY-MM-DD'), // Set to today's date for a sensible default range end
    });

    // Your provided calculateLedgerWithDateRange function (included here for completeness)
    const calculateLedgerWithDateRange = async (ledgerId, startDateStr, endDateStr, associate) => {
        const ledgerRef = ref(database, "ledgers");
        const snapshot = await get(ledgerRef);
        if (!snapshot.exists()) return { opening_balance: 0, closing_balance: 0, transactions: [] };
    
        const entries = Object.values(snapshot.val());
        
        // Use a date far in the past if startDateStr is empty for comprehensive history
        const startDate = startDateStr ? new Date(startDateStr) : new Date('2000-01-01'); 
        const endDate = new Date(endDateStr);
    
        // Set full-day time range
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    
        let opening_balance = 0;
        let running_balance = 0;
        let transactions = [];
        let table_rows = [];
    
        for (let entry of entries) {
            // IMPORTANT: Only process transactions created by the current associate user
            if (entry.createdby !== associate) continue;
            
            const reference = entry.reference || "-";
            const mode = entry.mode || "-";
            const txid = entry.id || "";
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
                            date: entryDate, txid, reference, mode, status,
                            particular: dr.particular || "other", dr_amt: amt, cr_amt: 0,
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
                            date: entryDate, txid, reference, mode, status,
                            particular: cr.particular || "other", dr_amt: 0, cr_amt: amt,
                        });
                    }
                }
            }
        }
    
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
            if(tx.dr_amt === 0 && tx.cr_amt === 0) continue 
            running_balance += tx.dr_amt;
            running_balance -= tx.cr_amt;
    
            table_rows.push({
                date: moment(tx.date).format("DD-MM-YYYY"),
                particular: tx.particular,
                reference: tx.reference,
                txid: tx.txid,
                status: tx.status,
                mode: tx.mode,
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

    const fetchPendingHistory = async (dateRange) => {
        if (!user) {
            // console.error("User ID not available.");
            return;
        }

        showLoader(); 
        try {
            const res2 = await calculateLedgerWithDateRange(
                dateRange.ledgername,
                dateRange.fromdate,
                dateRange.todate,
                user // Pass the logged-in user ID
            );
            
            // Filter: Only show transactions that are DR (receivable) and status is 'pending'
            const pendingTransactions = res2.transactions.filter(
                (tx) => tx.dr_amt > 0 && tx.status === 'pending'
            );

            setlist(pendingTransactions); 
            console.log("Fetched Pending Transactions:", pendingTransactions);
        } catch(error) {
             console.error("Failed to fetch ledger data:", error);
             alert("Failed to fetch ledger data.");
        } finally {
            hideLoader(); 
        }
    };
    
    // 1. useEffect to run fetching logic on component mount (initial load)
    useEffect(() => {
        // Fetch history using the default formData state (empty fromdate, current todate)
        fetchPendingHistory(formData);
    }, [user]); // Rerun if the user object changes (though usually static after login)

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault(); 
        await fetchPendingHistory(formData); // Use the same fetching function
    };
   // --- CALCULATE TOTALS ---
    // Use useMemo to calculate totals efficiently whenever the 'list' changes
    const totals = useMemo(() => {
        let cashTotal = 0;
        let upiTotal = 0;
        let chequeTotal = 0;
        let grandTotal = 0;

        list.forEach(item => {
            const amount = parseFloat(item.dr_amt || 0);
            grandTotal += amount;
            
            // Assuming 'CASH', 'UPI', and 'CHEQUE' are the string values for item.mode
            if (item.mode === 'CASH') {
                cashTotal += amount;
            } else if (item.mode === 'UPI') {
                upiTotal += amount;
            } else if (item.mode === 'CHEQUE') {
                chequeTotal += amount;
            }
            // Note: Any other modes will contribute to the grand total but not these specific buckets
        });

        return {
            cashTotal: cashTotal.toFixed(2),
            upiTotal: upiTotal.toFixed(2),
            chequeTotal: chequeTotal.toFixed(2),
            grandTotal: grandTotal.toFixed(2),
        };
    }, [list]);

    const { cashTotal, upiTotal, chequeTotal, grandTotal } = totals;
    
   // --- RENDER START ---
    return (
        <>
            {/* Back Button Header */}
            {/* <Link to={'/'}>
                <div className="bg-[#249CA2] h-12 w-full flex items-center text-white gap-2 mb-2">
                    <i className="fa-solid fa-arrow-left pl-5 text-lg"></i>
                    <label className="font-bold text-sm text-white">Back</label>
                </div>
            </Link> */}
            
            <div className="max-w-4xl mx-auto font-sans text-xs p-2 sm:p-4 mb-10">
                <h2 className="text-lg font-bold text-center mb-4">COLLECTIONS</h2>

                {/* Ledger Table */}
                <div className="border border-gray-300 rounded-lg overflow-hidden shadow-md mt-6">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead>
                                <tr className="bg-gray-50 text-gray-600">
                                    <th className={thClass}>S No</th>
                                    <th className={thClass}>Date</th>
                                    <th className={thClass}>Particular</th>
                                    <th className={thClass}>Mode</th>
                                    <th className={thClass}>Reference</th>
                                    <th className={alignRightTh}>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {list.length > 0 ? (
                                    list.map((item, index) => (
                                        <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                            <td className={tdClass}>{index + 1}</td>
                                            <td className={tdClass}>{item.date}</td>
                                            <td className={tdClass}>{item.particular}</td>
                                            <td className={tdClass}>{item.mode}</td>
                                            <td className={tdClass}>{item.reference}</td>
                                            <td className={alignRightTd}>
                                                <span className="font-bold text-base">₹{parseFloat(item.dr_amt || 0).toFixed(2)}</span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="py-4 text-center text-gray-500">
                                            No Pending Collections Found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                {/* --- COLLECTIONS TOTALS SUMMARY --- */}
                {list.length > 0 && (
                    <div className="mt-4 p-4 border border-gray-300 rounded-lg shadow-md bg-white">
                        <h3 className="text-sm font-bold mb-3 border-b pb-2 text-gray-700">Collection Summary</h3>
                        
                        <div className="grid grid-cols-1 gap-3 text-sm">
                            <div className="flex justify-between items-center text-gray-600">
                                <span>💰 Cash Total:</span>
                                <strong className="text-gray-900">₹{cashTotal}</strong>
                            </div>
                            
                            <div className="flex justify-between items-center text-gray-600">
                                <span>📱 UPI Total:</span>
                                <strong className="text-gray-900">₹{upiTotal}</strong>
                            </div>
                            
                            <div className="flex justify-between items-center text-gray-600">
                                <span>🧾 Cheque Total:</span>
                                <strong className="text-gray-900">₹{chequeTotal}</strong>
                            </div>
                        </div>
                        
                        <hr className="my-3 border-t border-dashed border-gray-200" />
                        
                        <div className="flex justify-between items-center text-base font-extrabold text-[#249CA2]">
                            <span>TOTAL PENDING:</span>
                            <span>₹{grandTotal}</span>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Payment_History;