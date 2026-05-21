import React, { useEffect, useState } from 'react';
import { useLoader } from '../../loader/LoaderContext';
import { get, push, ref, remove, runTransaction, set } from 'firebase/database';
import { database } from '../../Database/firebase';
import Swal from 'sweetalert2';
import { useNavigate, useParams } from 'react-router-dom';
import FollowUpForm from './FollowUpForm';
import FollowUpHistory from './FollowUpHistory';
import { User } from 'lucide-react';
import Customer_payment from '../ledgers/Customer_payment';

// --- Sample Data Structure for Demonstration ---
const SAMPLE_CUSTOMER_DATA = {
    address: "Dhupa samsan",
    balance: 16410,
    contact: "9131037870",
    createdAt: "2025-09-10T07:37:23.348Z",
    createdBy: "Ix3j8Tsm0HeDpFxB3ot3HYwUFcF3",
    gstin: "No",
    id: "CUST1008",
    location: {lat: 23.2109655, lng: 77.3594763},
    owner: "Rahul",
    remark: "Agli bar ka bolq",
    shop: "Rahul kirana Store",
    state: "Madhya Pradesh",
    type: "Retailer",
    visit: "2025-09-22", // Next visit date
};



// Helper function to format currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0
    }).format(amount);
};



// Helper component for a key/value pair in the grid
// const DetailItem = ({ label, value, textColor = 'text-gray-300' }) => (
//     <div className="py-2">
//         <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</dt>
//         <dd className={`mt-0.5 text-base font-semibold ${textColor}`}>{value}</dd>
//     </div>
// );
const DetailItem = ({ label, value, textColor = 'text-gray-300', showClearButton = false, onClear }) => (
  <div className="py-2">
    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</dt>
    <dd className={`mt-0.5 text-base font-semibold flex items-center gap-2 ${textColor}`}>
      <span>{value}</span>
      {showClearButton && (
        <button
          onClick={onClear}
          className="ml-2 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 px-2 py-0.5 rounded-md shadow-sm transition-all duration-200"
        >
          Clear
        </button>
      )}
    </dd>
  </div>
);


// --- UPDATED CustomerDetails Component ---
const CustomerDetails = ({ customerId, data, role,user ,reload }) => {
    const isHighBalance = data.balance > 15000;
    const navigate = useNavigate();

    const handleClearOutstanding = (currentBalance) => {
    Swal.fire({
        title: 'Clear Outstanding Balance',
        text: `Are you sure you want to clear the outstanding balance of ${formatCurrency(currentBalance)}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Clear it!',
        cancelButtonText: 'No, Keep it'
    }).then(async(result) => {
        if (result.isConfirmed) {
             const ledgerRef = push(ref(database, "ledgers"));
            const ledgerData = {
                        id: ledgerRef.key,
                        date: new Date().toISOString(),
                        dr: [{ ledger: "A24", particular: `Discount to - ${customerId}`, amt: currentBalance }],
                        cr: [
                            { ledger: "A3", particular: `Discount to - ${customerId}`, amt: currentBalance}
                        ],
                        customer_id: customerId,
                        total_amount: currentBalance,
                        createdby: user,
                    };
                    try {
                        await set(ledgerRef, ledgerData);
                        await runTransaction(ref(database, `customers/${customerId}/balance`), (current) => (current || 0) - currentBalance);
                    } catch (error) {
                        console.error("Error clearing outstanding balance:", error);   
                        return; 
                    }
            Swal.fire({
                title: "Success!",
                text: "Outstanding balance has been cleared.",
                icon: "success"
            });
            reload();
        }   
    });
}
 const removeLocation= async () => {
    try {
        await remove(ref(database, `customers/${customerId}/location`));
        console.log("Location name removed");
        Swal.fire({
                title: "Success!",
                text: "Location has been Removed.",
                icon: "success",
                timer: 1000,
                showConfirmButton: false
            });
        reload();
    } catch (err) {
        console.error(err);
    }
    };
    
    // Ensure data.location exists and has lat/lng
    const locationData = data.location && data.location.lat && data.location.lng ? data.location : null;
    
    return (
        <div className="p-4 sm:p-5 bg-gray-800 rounded-lg shadow-xl border border-gray-700">
            <h3 
                // Navigation/Edit is responsive based on role and screen click
                onClick={() => role === "admin" ? navigate(`/edit/${customerId}`) : undefined} 
                className={`text-xl font-bold text-teal-400 border-b border-gray-700 pb-2 mb-4 ${role === "admin" ? 'cursor-pointer hover:text-teal-300 transition' : ''}`}
            >
                {data.shop || 'Customer Information'}
            </h3>

            {/* General Information Grid */}
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-8 gap-y-2 mb-4 sm:mb-6 border-b border-gray-700 pb-4">
                <DetailItem label="Customer ID" value={data.id || customerId} textColor="text-white" />
                <DetailItem label="Shop Owner" value={data.owner || 'N/A'} />
                <DetailItem label="Contact Number" value={data.contact || 'N/A'} />
                <DetailItem label="Account Type" value={data.type || 'N/A'} />
                <DetailItem label="State" value={data.state || 'N/A'} />
                <DetailItem 
                    label="GST Status" 
                    value={data.gstin === 'Yes' ? 'Registered' : 'Non-GST'} 
                    textColor={data.gstin === 'Yes' ? 'text-green-400' : 'text-yellow-400'}
                />
            </dl>
            
          
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-8 gap-y-2 mb-4 sm:mb-6">
            <DetailItem 
                label="Outstanding Balance" 
                value={formatCurrency(data.balance || 0)} 
                textColor={isHighBalance ? 'text-red-400' : 'text-green-400'}
                showClearButton={role==='admin'&&Number(data.balance) > 0}
                onClear={() => handleClearOutstanding(data.balance)} // 🔹 custom handler
            />

            <DetailItem 
                label="Last Visit" 
                value={data.visit ? new Date(data.visit).toDateString() : 'Not Visited Yet'}
                textColor={data.visit ? 'text-teal-400' : 'text-red-400'}
            />
            </dl>

            
            {/* Address, Remark, and Location Link */}
            <div className="border-t border-gray-700 pt-4">
                <DetailItem label="Full Address" value={data.address || 'N/A'} textColor="text-white" />
                
                {/* Location Link Integration */}
                {locationData && (
                    <div className="mt-2">
                        <a
                            // Corrected Google Maps URL format
                            href={`https://www.google.com/maps/search/?api=1&query=${locationData.lat},${locationData.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-sm font-medium text-blue-400 hover:text-blue-300 transition"
                        >
                            🗺️ **View Location on Map**
                        </a>
                        {role==="admin"&&<button
                            onClick={removeLocation}
                            className="ml-4 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 px-2 py-0.5 rounded-md shadow-sm transition-all duration-200"
                        >
                            Remove Location
                        </button>}
                    </div>
                )}
                
                <div className="mt-4 p-3 bg-gray-700 rounded-md">
                    <DetailItem 
                        label="Latest Remark" 
                        value={data.remark || 'No recent remarks.'} 
                        textColor="text-white"
                    />
                </div>
                <p className="text-xs text-gray-500 mt-3">
                    Created by {data.createdBy} on {new Date(data.createdAt).toLocaleDateString()}.
                </p>
            </div>
        </div>
    );
};

// --- MAIN Component: CustomerProfilePage (Top-Tab Layout) ---
const CustomerProfilePage = ({user,name,role}) => {
    const {customerId}=useParams()
    const navigate = useNavigate();
    const {showLoader,hideLoader}=useLoader()
    const [activeTab, setActiveTab] = useState('Details');
    const [customerData, setCustomerData] = useState(SAMPLE_CUSTOMER_DATA);
    // Simulate fetching data based on the ID
    const Get_Customer = async () => {
    if (!customerId) return;
    showLoader()
    const customerRef = ref(database, `customers/${customerId}`);
    const snapshot = await get(customerRef);
    if (snapshot.exists()) {
      console.log(snapshot.val())
      setCustomerData(snapshot.val());
    }else{
      Swal.fire({
          title: "Error",
          text: 'Customer Not Found',
          icon: "error"
        });
    }
    hideLoader()
  };
  useEffect(() => {
   Get_Customer();
  }, [customerId])
  

    const navItems = [
        { name: 'Details', icon: '👤' },
        { name: 'New Order', icon: '🛒' },
        { name: 'Follow-ups', icon: '📝' },
        { name: 'Payments', icon: '💰' },
        { name: 'Activity Log', icon: '⏳' },
        { name: 'Documents', icon: '📎' },
    ];

    const renderContent = () => {
        if (!customerData) {
            return <div className="p-5 text-center text-red-400 bg-gray-800 rounded-lg">Customer data not found.</div>;
        }

        switch (activeTab) {
            case 'Details': return <CustomerDetails customerId={customerId} data={customerData} role={role} user={user} reload={Get_Customer} />;
            case 'New Order': navigate((customerData.outlet?"/outlet-order/":"/new-order/")+customerId); break;
            case 'Follow-ups': return <FollowUpHistory user={user} />;
            case 'Payments': return <Customer_payment user={user} customerId={customerId} name={name} />;
            default: return <div className="p-5 text-center text-gray-400 bg-gray-800 rounded-lg">Content for **"{activeTab}"** is not yet implemented.</div>;
        }
    };

    const buttonBaseStyle = "py-3 px-4 text-sm font-medium transition duration-200 flex-shrink-0 border-b-2";
    const activeButtonStyle = "border-teal-500 text-teal-400 font-bold bg-gray-700/50";
    const inactiveButtonStyle = "border-transparent text-gray-400 hover:text-white hover:border-gray-600";


    return (
        <div className="p-0 sm:p-4 bg-gray-900 min-h-screen">
            
            {/* --- Sticky Header & Navigation Bar --- */}
            <header className="bg-gray-800 border-b border-gray-700 shadow-lg sticky top-0 z-10">
                {/* <div className="max-w-7xl mx-auto p-4"> */}
                    {/* <h1 className="text-xl font-bold text-white">Customer Profile Hub</h1> */}
                    {/* <p className="text-sm text-gray-500">Customer ID: <span className="font-mono font-semibold text-teal-400">{customerId}</span></p> */}
                {/* </div> */}

                {/* Horizontal Navigation: Used for both Mobile and Desktop */}
                <nav className="border-t border-gray-700 bg-gray-800 overflow-x-auto whitespace-nowrap">
                    <div className="flex max-w-7xl mx-auto px-4">
                        {navItems.map((item) => (
                            <button
                                key={item.name}
                                onClick={() => setActiveTab(item.name)}
                                className={`${buttonBaseStyle} ${activeTab === item.name ? activeButtonStyle : inactiveButtonStyle} flex items-center gap-2`}
                            >
                                <span className="text-base">{item.icon}</span> 
                                {item.name}
                            </button>
                        ))}
                    </div>
                </nav>
            </header>

            {/* --- Main Content Area --- */}
            <div className="max-w-7xl mx-auto mt-6 pb-6">
                
                {/* Dynamic Content */}
                <main className="p-4 md:p-0">
                    {renderContent()}
                </main>

            </div>
        </div>
    );
};

export default CustomerProfilePage;