import React, { useEffect, useState } from 'react'
import { Link} from "react-router";
import { getDatabase, ref, onValue ,get , update} from "firebase/database";
import moment from 'moment';
import { useLoader } from '../../loader/LoaderContext';

const db=getDatabase()

const View_ledgers = () => {
    const {showLoader,hideLoader}=useLoader()
    const [list, setlist] = useState([])
    const [staff, setstaff] = useState({})
    const [grouplist, setgrouplist] = useState([])
    const [ledger, setledger] = useState([])
    const intialstate={
    groupname: '',
    grouptype: '',
    ledgername: '',
    fromdate: '',
    todate: '',
    associate:''
  }
const [formData, setFormData] = useState(intialstate);

useEffect(() => {
      (async()=>{
        const groupRef = ref(db, "accounting/Groups");
        const ledgerRef = ref(db, "accounting/ledgers");
        const usersref = ref(db,'users')
        const snapshot=await get(groupRef)
        const snapshot2=await get(ledgerRef)
        const snapshot3=await get(usersref)
        if (snapshot.exists()) {
          console.log(snapshot.val())
          setgrouplist(Object.values(snapshot.val()));
        }
        if (snapshot2.exists()) {
          console.log(snapshot2.val())
          setledger(Object.values(snapshot2.val()));
        }
        if (snapshot3.exists()) {
          console.log(snapshot3.val())
          setstaff(snapshot3.val());
        }
      }
      )()
    }, [])
    
const handleChange = (e) => {
const { name, value } = e.target;
setFormData(prev => ({ ...prev, [name]: value }));
};


const handleSubmit = async (e) => {
  e.preventDefault(); // Correct capitalization
    showLoader()
    const res2= await calculateLedgerWithDateRange(formData.ledgername,formData.fromdate,formData.todate)
    setlist(res2.transactions)
    console.log(res2)
    console.log("clicked")
    hideLoader()
};

const calculateLedgerWithDateRange = async (ledgerId, startDateStr, endDateStr) => {
  const ledgerRef = ref(db, "ledgers");
  const snapshot = await get(ledgerRef);
  if (!snapshot.exists()) return null;
  let entries = Object.values(snapshot.val());
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
     // Set full-day time range
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  let opening_balance = 0;
  let running_balance = 0;
  let transactions = [];
  let table_rows = [];
  if(formData.associate!==''){
    entries=entries.filter(item=>item.Account===formData.associate)
  }
    for (let entry of entries) {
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
              id:entry.id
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
              id:entry.id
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
    dr_amt: opening_balance > 0 ? opening_balance.toFixed(2) : 0,
    cr_amt: opening_balance < 0 ? -opening_balance.toFixed(2) : 0,
    balance: opening_balance.toFixed(2),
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
      balance: running_balance.toFixed(2),
      id:tx.id
    });
  }

  return {
    opening_balance,
    closing_balance: running_balance,
    transactions: table_rows,
  };
};



    // Determine options for dynamic dropdowns
    const groupNameOptions = grouplist
        .filter(item => item.GroupType === formData.grouptype)
        .map(item => ({ label: item.GroupName, id: item.Pushkey }));

    const ledgerNameOptions = ledger
        .filter(item => item.GroupName === formData.groupname)
        .map(item => ({ label: item.LedgerName, id: item.Pushkey }));

    const associateOptions = Object.values(staff)
        .filter(item => item.approved)
        .map(item => ({ label: item.name, id: item.uid }));

    const formFields = [
        { label: 'From Date', name: 'fromdate', type: 'date' },
        { label: 'To Date', name: 'todate', type: 'date' },
        { label: 'Group Type', name: 'grouptype', options: [
            { label: 'Income', id: 'Income' },
            { label: 'Assets', id: 'Assets' },
            { label: 'Expenditure', id: 'Expenditure' },
            { label: 'Liabilities', id: 'Liabilities' }
        ] },
        { label: 'Group Name', name: 'groupname', options: groupNameOptions },
        { label: 'Ledger Name', name: 'ledgername', options: ledgerNameOptions },
        { label: 'Associate', name: 'associate', options: associateOptions, required: false },
    ];


    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            {/* Header: Back Button Bar */}
            <Link to={'/'}>
                <div className="bg-[#249CA2] h-12 w-full flex items-center space-x-2 text-white mb-4 shadow-lg hover:bg-cyan-800 transition duration-300">
                    <i className="fa-solid fa-arrow-left pl-5 text-sm"></i>
                    <label className="font-bold text-xs text-white uppercase tracking-wider">Back</label>
                </div>
            </Link>

            {/* Main Content Area */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center text-gray-800 my-6 tracking-tight">
                    VIEW LEDGER
                </h2>

                {/* Search Form Card */}
                <form 
                    onSubmit={handleSubmit} 
                    className="bg-white p-6 shadow-2xl rounded-xl border border-gray-100 mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                    {formFields.map((field, idx) => {
                        const isSelect = field.options;
                        const required = field.required !== false;
                        const isDisabled =
                          (field.name === 'groupname' && !formData.grouptype) ||
                          (field.name === 'associate' && formData.ledgername !== 'A17');
                        return (
                            <div key={idx} className="flex flex-col">
                                <label className="font-semibold text-xs mb-1 text-gray-700">
                                    {field.label} {required && <span className="text-red-500">*</span>}
                                </label>
                                {isSelect ? (
                                    <select
                                        required={required}
                                        name={field.name}
                                        value={formData[field.name]}
                                        onChange={handleChange}
                                        className={`p-3 border border-gray-300 rounded-lg text-xs ${isDisabled?'bg-gray-50':'bg-white'}  focus:border-[#249CA2] focus:ring-2 focus:ring-[#249CA2]/50 transition duration-150 appearance-none`}
                                        disabled={isDisabled}
                                    >
                                        <option value={''}>Select {field.label}</option>
                                        {field.options.map(item => (
                                            <option key={item.id} value={item.id}>{item.label}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        required={required}
                                        type={field.type || 'text'}
                                        name={field.name}
                                        value={formData[field.name]}
                                        onChange={handleChange}
                                        className="p-3 border border-gray-300 rounded-lg text-sm bg-white focus:border-[#249CA2] focus:ring-2 focus:ring-[#249CA2]/50 transition duration-150"
                                    />
                                )}
                            </div>
                        );
                    })}
                    
                    {/* Search Button (spans all columns) */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 flex justify-center mt-4">
                        <button
                            type="submit"
                            className="bg-[#249CA2] text-white py-3 px-12 text-sm font-semibold rounded-xl shadow-lg hover:bg-cyan-700 transition duration-300 transform hover:scale-[1.01] uppercase tracking-wider w-full sm:w-auto"
                        >
                            <i className="fa-solid fa-magnifying-glass mr-2"></i> SEARCH
                        </button>
                    </div>
                </form>

                {/* Ledger Table */}
                <div className="bg-white shadow-2xl rounded-xl overflow-hidden mb-12 border border-gray-100">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-[#249CA2]/10">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">S No</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-2/12">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-4/12">Particular</th>
                                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">Debit</th>
                                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">Credit</th>
                                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider w-3/12">Balance</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {list.length > 0 ? (
                                    list.map((item, index) => (
                                        <tr
                                            key={index}
                                            className="bg-white even:bg-gray-50 hover:bg-[#249CA2]/5 transition duration-150 text-sm text-gray-800"
                                        >
                                            <td className="px-4 py-3 whitespace-nowrap text-center">{index + 1}</td>
                                            <td className="px-4 py-3 whitespace-nowrap">{item.date}</td>
                                            <td className="px-4 py-3">{item.particular}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-red-600/90">{item.dr_amt}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-green-600/90">{item.cr_amt}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right font-bold font-mono">
                                                {item.balance === 0 ? (
                                                    <span className="text-gray-500">0.00</span>
                                                ) : item.balance > 0 ? (
                                                    <span className="text-green-700">{item.balance} Dr</span>
                                                ) : (
                                                    <span className="text-red-700">{Math.abs(item.balance)} Cr</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="py-8 text-center text-gray-500 text-base">
                                            No ledger entries found for the selected criteria.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default View_ledgers
