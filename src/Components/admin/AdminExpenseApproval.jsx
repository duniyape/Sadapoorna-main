import React, { useEffect, useState } from "react";
import { getDatabase, ref, get, update, push, set } from "firebase/database";
import { Link } from "react-router-dom";
import moment from "moment";
import { useLoader } from "../../loader/LoaderContext";

const AdminExpenseApproval = () => {
  const [expenses, setExpenses] = useState([]);
   const [users, setusers] = useState([]);
   const [filterdexpense, setfilterdexpense] = useState([]);
   const [filterdate, setfilterdate] = useState({from:'',to:''});
   const {showLoader,hideLoader}=useLoader()
  const db = getDatabase();

   const fetchExpenses = async () => {
      const snapshot = await get(ref(db, "expenses"));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const expenseList = Object.values(data).sort((a, b) => new Date(b.date) - new Date(a.date));
        setExpenses(expenseList);
      } else {
        setExpenses([]);
      }
    };
    const fetchUsers = async () => {
            showLoader()
            try {
              const userRef = ref(db, 'users');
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

  // Fetch all expenses
  useEffect(() => {
    fetchUsers();
    fetchExpenses();
  }, [db]);

  const [filter,setfilter]=useState('') 
  useEffect(()=>{
    let expensescopy=[...expenses]
    if(filter!==''){
      expensescopy=expensescopy.filter(item=>item.user_id===filter)
    }
    const from = filterdate.from ? moment(filterdate.from, 'YYYY-MM-DD') : null;
    const to = filterdate.to ? moment(filterdate.to, 'YYYY-MM-DD') : null;

    expensescopy = expensescopy.filter(item => {
      const date = moment(item.date); // ISO string → parsed automatically
      if (from && date.isBefore(from, 'day')) return false;
      if (to && date.isAfter(to, 'day')) return false;
      return true;
    });
    console.log(expensescopy)
    setfilterdexpense(expensescopy)
  } ,[filter,expenses,filterdate])

  // Handle status update
  const handleStatusChange = async (expense, newStatus) => {
    setExpenses((prev) =>
      prev.map((exp) => (exp.id === expense.id ? { ...exp, status: newStatus } : exp))
    );

  const expenseRef = ref(db, `expenses/${expense.id}`);
  await update(expenseRef, { status: newStatus });

  // if (newStatus === "Approved") {
  //   const newLedgerRef = push(ref(db, "ledgers"));
  //   const ledgerData = {
  //     id: newLedgerRef.key,
  //     date: new Date().toISOString(),
  //     dr: [
  //       {
  //         ledger: "A14",
  //         particular: `Expense - ${expense.category}`,
  //         amt: Number(expense.amount),
  //       },
  //     ],
  //     cr: [
  //       {
  //         ledger: "A15",
  //         particular: `Reimbursement Approved`,
  //         amt: Number(expense.amount), 
  //       },
  //     ],
  //     customer_id: expense.user_id,
  //     total_amount: Number(expense.amount),
  //   };
  //   await set(newLedgerRef, ledgerData);
  // }

  // if (newStatus === "Paid") {
  //   const newLedgerRef = push(ref(db, "ledgers"));
  //   const ledgerData = {
  //     id: newLedgerRef.key,
  //     date: new Date().toISOString(),
  //     dr: [
  //       {
  //         ledger: "A15",
  //         particular: `Reimbursement Paid - ${expense.category}`,
  //         amt: Number(expense.amount),
  //       },
  //     ],
  //     cr: [
  //       {
  //         ledger: "A2",
  //         particular: `Reimbursement Paid`,
  //         amt: Number(expense.amount),
  //       },
  //     ],
  //     customer_id: expense.user_id,
  //     total_amount: Number(expense.amount),
  //   };

  //   await set(newLedgerRef, ledgerData);
  // }
  };

 


  const th = {
    padding: "10px",
    borderBottom: "1px solid #ddd",
    textAlign: "left",
  };

  const td = {
    padding: "10px",
    borderBottom: "1px solid #eee",
    fontSize: "13px",
  };

// Assuming you define a new state and handler in your main component:
const [selectedExpenses, setSelectedExpenses] = useState([]);

// Helper Tailwind classes for the table cells/headers (to keep the JSX cleaner)
const thClass = 'py-3 px-4 border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wider';
const tdClass = 'py-3 px-4 border-b border-gray-200 text-sm text-gray-700 whitespace-nowrap';
const centerThClass = 'py-3 px-4 border-b border-gray-200 text-center text-xs font-semibold uppercase tracking-wider';
const centerTdClass = 'py-3 px-4 border-b border-gray-200 text-sm text-gray-700 text-center';

// function AdminExpenseApproval({ filter, setfilter, filterdate, setfilterdate, users = [], filterdexpense = [], handleStatusChange, selectedExpenses, setSelectedExpenses }) {
    
    // 1. Calculate the sum of selected expenses
    const totalSelectedAmount = selectedExpenses.reduce((sum, itemId) => {
        const item = filterdexpense.find(e => e.id === itemId);
        // Ensure the item exists and amount is a number
        return sum + (item ? parseFloat(item.amount) || 0 : 0);
    }, 0);

    const ApprovedAmount= filterdexpense
    .filter(item => item.status === 'Approved')
    .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);


    // 2. Handler for checkbox change
    const handleCheckboxChange = (expenseId) => {
        setSelectedExpenses(prevSelected => {
            if (prevSelected.includes(expenseId)) {
                // Remove ID if already selected
                return prevSelected.filter(id => id !== expenseId);
            } else {
                // Add ID if not selected
                return [...prevSelected, expenseId];
            }
        });
    };
    
    return (
        <>
            {/* Back Button Header */}
            <Link to="/">
                <div className="bg-[#249CA2] h-12 w-full flex items-center text-white gap-2 mb-2">
                    <i className="fa-solid fa-arrow-left pl-5 text-lg" />
                    <label className="font-bold text-sm">Back</label>
                </div>
            </Link>

            <div className=" mx-auto font-sans text-xs p-2 sm:p-4">
                <h2 className="text-lg font-bold text-center mb-4">ADMIN EXPENSE APPROVAL</h2>

                {/* Filter Controls */}
                <div className="flex flex-wrap gap-4 mb-4">
                    {/* Associates Dropdown (Unchanged) */}
                    <div className="flex flex-col flex-1 min-w-[280px] sm:min-w-0 sm:flex-auto">
                        <label className="font-bold mb-1">Associates</label>
                        <select
                            name="filter"
                            value={filter}
                            onChange={(e) => setfilter(e.target.value)}
                            className="p-2 border border-gray-300 rounded-md text-sm focus:ring-[#249CA2] focus:border-[#249CA2]"
                        >
                            <option value="">select</option>
                            {users.length > 0 && users.map(item => (
                                <option key={item.uid} value={item.uid}>{item.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    {/* Date Range Inputs (Unchanged) */}
                    {[
                        { label: 'From Date', name: 'from', type: 'date' },
                        { label: 'To Date', name: 'to', type: 'date' }
                    ].map((field, i) => (
                        <div key={i} className="flex flex-col flex-1 min-w-[120px] sm:flex-auto">
                            <label className="font-bold mb-1">{field.label}</label>
                            <input
                                required
                                type={field.type || 'text'}
                                name={field.name}
                                value={filterdate[field.name] || ''}
                                onChange={(e) =>
                                    setfilterdate(prev => ({
                                        ...prev,
                                        [e.target.name]: e.target.value,
                                    }))
                                }
                                className="p-2 border border-gray-300 rounded-md text-sm bg-white focus:ring-[#249CA2] focus:border-[#249CA2]"
                            />
                        </div>
                    ))}
                </div>
                
                {/* 4. Total Sum Display */}
                <div className="text-right mb-4 pr-1 flex justify-end gap-6">
                  <div>
                    <span className="text-sm font-bold text-gray-700">Total Selected Amount: </span>
                    <span className="text-base font-extrabold text-[#249CA2]">
                        ₹{totalSelectedAmount.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">Total Approved Amount: </span>
                    <span className="text-base font-extrabold text-[#249CA2]">
                        ₹{ApprovedAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
                {/* Expense Table */}
                <div className="border border-gray-300 rounded-lg overflow-hidden shadow-md mt-2 mb-6">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead>
                                <tr className="bg-gray-50 text-gray-600">
                                    {/* New Checkbox Column */}
                                    <th className={centerThClass}>Select</th>
                                    <th className={thClass}>S No</th>
                                    <th className={thClass}>Name</th>
                                    <th className={thClass}>Date</th>
                                    <th className={thClass}>Category</th>
                                    <th className={thClass}>Amount</th>
                                    <th className={thClass}>Description</th>
                                    <th className={thClass}>Status</th>
                                    <th className={thClass}>Payment</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filterdexpense.length > 0 ? (
                                    filterdexpense.map((item, index) => (
                                        <tr key={item.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                            {/* 2. Checkbox Cell */}
                                            <td className={centerTdClass}>
                                                <input 
                                                    type="checkbox"
                                                    checked={selectedExpenses.includes(item.id)}
                                                    onChange={() => handleCheckboxChange(item.id)}
                                                    className="w-4 h-4 text-[#249CA2] bg-gray-100 border-gray-300 rounded focus:ring-[#249CA2]"
                                                />
                                            </td>
                                            <td className={tdClass}>{index + 1}</td>
                                            <td className={tdClass}>{item.name || "-"}</td>
                                            <td className={tdClass}>{moment(item.date).format("DD/MM/YYYY")}</td>
                                            <td className={tdClass}>{item.category}</td>
                                            <td className={tdClass}>₹{item.amount}</td>
                                            <td className={tdClass}>{item.description}</td>
                                            <td className={tdClass}>
                                                <select
                                                    value={item.status}
                                                    disabled={item.status !== 'Pending'}
                                                    onChange={(e) => handleStatusChange(item, e.target.value)}
                                                    className="p-1 text-xs border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="Approved">Approved</option>
                                                    <option value="Rejected">Rejected</option>
                                                    {item.status === "Paid" && (<option value="Paid" disabled>Paid</option>)}
                                                </select>
                                            </td>
                                            <td className={tdClass}>
                                                {item.status === "Approved" && (
                                                    <button
                                                        onClick={() => handleStatusChange(item, 'Paid')}
                                                        className="py-1 px-3 text-white bg-[#249CA2] hover:bg-teal-700 rounded-md text-xs font-medium transition duration-150"
                                                    >
                                                        Pay
                                                    </button>
                                                )}
                                                {item.status === "Paid" && <span className="text-green-600 font-medium text-xs">Paid</span>}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="9" className="text-center py-5 text-gray-500">
                                            No expense submissions found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}

export default AdminExpenseApproval;
