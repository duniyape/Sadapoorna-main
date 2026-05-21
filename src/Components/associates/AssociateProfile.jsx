import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import { get, ref } from 'firebase/database';
import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { useLoader } from '../../loader/LoaderContext';
import { database } from '../../Database/firebase';
import ID_Card from './ID_Card';

 const staffData  = {
    staffId: "STF-9018",
    name: "Amanjot Kaur",
    jobTitle: "Senior Product Manager",
    department: "Technology",
    doj: "2022-04-10",
    salary: "85000", 
    employmentType: "Permanent", 
    role: "Editor",
    manager: "Priya Sharma",
    email: "amanjot.k@example.com",
    contact: "+91 98765 43210",
    emergencyContact: "+91 80000 11111",
    address: "Apt. 302, Phase II, Cyber City Residency",
    city: "Gurgaon",
    state: "Haryana",
    pincode: "122002",
    
    // --- NEWLY INTEGRATED FIELDS ---
    aadhar: "987654321098", // Example Aadhar
    pan: "ABCDE1234F",       // Example PAN
    bank: "HDFC Bank",
    branch: "Cyber Hub Branch",
    account: "50100123456789", // Example Account
    ifsc: "HDFC0001234"
  };
// --- Icon Simulation (Using placeholder SVGs, as before) ---
const getIcon = (name, className) => {
  const icons = {
    User: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
    Mail: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    Phone: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>,
    Calendar: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-4 10v4m-4-4v4m8-4v4M3 21h18a2 2 0 002-2V7a2 2 0 00-2-2H3a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
    Briefcase: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.5h-2.25V6.75A2.25 2.25 0 0016.5 4.5H7.5A2.25 2.25 0 005.25 6.75v6.75H3m18 0h-18m18 0v2.25A2.25 2.25 0 0118.75 18h-13.5A2.25 2.25 0 013 15.75V13.5m18 0h-18" /></svg>,
    Location: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    IdCard: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2v-3M10 6s2-2 4-2 6 2 6 2v2M10 6h4M5 10h2M5 14h2M17 14h2M17 10h2" /></svg>,
    Banknotes: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 2v8m0 0a2 2 0 100 4 2 2 0 000-4zM7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>,
    Key: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2v5.5a5.5 5.5 0 01-11 0V9a2 2 0 012-2h5m-5 6h.01M17 13h.01M17 11h.01" /></svg>
  };
  return icons[name] || icons.User;
};

// --- Custom Detail Row Component ---
const DetailItem = ({ iconName, label, value }) => (
  <div className="flex justify-between items-start py-3 border-b border-gray-100 last:border-b-0">
    <div className="flex items-center space-x-3 min-w-0">
        {getIcon(iconName, "w-5 h-5 text-indigo-400 flex-shrink-0")}
        <p className="text-sm font-medium text-gray-500 truncate">{label}</p>
    </div>
    <p className="text-sm font-semibold text-gray-800 text-right wrap-break-word max-w-[50%]">
        {value}
    </p>
  </div>
);


// --- Main Card Component ---
const StaffProfileDetails = () => {
      const { id } = useParams();
      const navigate = useNavigate();
      const [staffData, setstaffData] = useState({});
      const [showIDCard,setshowIDCard]= useState(false)
      const {showLoader, hideLoader} = useLoader();
       // Fetch data based on the ID from the URL
          useEffect(() => {
              const fetchStaffData = async () => {
                  if (!id) return;
                  showLoader();
                  try {
                      const userRef = ref(database, `users/${id}`); // Real Firebase reference
                      const snapshot = await get(userRef); 
                      if (snapshot.exists()) {
                          const data = snapshot.val();
                          setstaffData(data);
                      } else {
                          Swal.fire('Error', `Staff ID ${id} not found in the database.`, 'error');
                      }
                  } catch (error) {
                      console.error("Firebase Read Error:", error);
                      Swal.fire('Error', 'Failed to load staff details from database.', 'error');
                  } finally {
                        hideLoader();
                  }
              };
              fetchStaffData();
          }, [id]);
      
    // Determine status for dynamic color
    const isPermanent = staffData.employmentType === 'Permanent';
    const activeColor = isPermanent ? 'bg-indigo-600' : 'bg-yellow-600';
    const statusText = isPermanent ? 'Permanent Staff' : 'Contract/Probation';

    // Data Masking for sensitive IDs
    const maskID = (id) => id ? `**** **** ${id.substring(id.length - 4)}` : 'N/A';
    const maskSalary = (salary) => {
    const num = Number(salary);
    return num
        ? num.toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 })
        : 'N/A';
    };
    const maskAadhar = (aadhar) => aadhar ? `**** **** ${aadhar.substring(8)}` : 'N/A';
    const maskAccount = (account) => account ? `******${account.substring(account.length - 4)}` : 'N/A';

    // Data Grouping
    const professionalDetails = [
        { label: "Staff ID", value: staffData.empID, icon: "IdCard" },
        { label: "Job Title", value: staffData.jobTitle, icon: "Briefcase" },
        { label: "Department", value: staffData.department, icon: "Briefcase" },
        { label: "Date of Joining", value: new Date(staffData.doj).toLocaleDateString("en-GB"), icon: "Calendar" },
        { label: "Gross Salary", value: maskSalary(staffData.salary), icon: "Banknotes" },
    ];

    const contactDetails = [
        { label: "Primary Email", value: staffData.email, icon: "Mail" },
        { label: "Contact No.", value: staffData.contact, icon: "Phone" },
        { label: "Emergency Contact", value: staffData.emergencyContact, icon: "Phone" },
    ];
    
    // --- NEW: Bank Details ---
    const bankDetails = [
        { label: "Bank Name", value: staffData.bank || 'N/A', icon: "Banknotes" },
        { label: "Branch", value: staffData.branch || 'N/A', icon: "Banknotes" },
        { label: "Account No. (Masked)", value: staffData.account, icon: "Banknotes" },
        { label: "IFSC Code", value: staffData.ifsc || 'N/A', icon: "Key" },
    ];

    // --- NEW: Document Details ---
    const documentDetails = [
        { label: "Aadhar No. (Masked)", value: staffData.aadhar, icon: "IdCard" },
        { label: "PAN No.", value: staffData.pan || 'N/A', icon: "IdCard" },
    ];

    const addressDetails = [
        { label: "Current Address", value: staffData.address, icon: "Location" },
        { label: "City & State", value: `${staffData.city}, ${staffData.state}`, icon: "Location" },
        { label: "Pincode", value: staffData.pincode, icon: "Location" },
    ];
    
    // Helper to render sections
    const DataSection = ({ title, items }) => (
        <div>
            <h2 className="text-xl font-bold text-gray-800 border-b-2 border-indigo-500 pb-1 mb-3">
              {title}
            </h2>
            <div className="divide-y divide-gray-100">
              {items.map((item, itemIndex) => (
                <DetailItem 
                  key={itemIndex}
                  iconName={item.icon}
                  label={item.label}
                  value={item.value}
                />
              ))}
            </div>
        </div>
    );

    if(showIDCard) return <ID_Card data={staffData} onChildClick={()=>setshowIDCard(false)} />
    return (
        <div className="max-w-5xl w-full mx-auto bg-white rounded-xl shadow-2xl overflow-hidden md:flex transition-all duration-300">

            {/* --- 1. Sidebar/Summary Panel --- */}
            <div className={`w-full md:w-1/3 p-8 text-white ${activeColor} flex flex-col justify-between`}>
                <div>
                    <div className='mb-6 text-center'>
                        {/* Profile Image Placeholder */}
                        <div className='w-24 h-24 mx-auto mb-3 bg-white/20 border-2 border-white rounded-full flex items-center justify-center'>
                            {getIcon("User", "w-12 h-12 text-white")}
                        </div>
                        <h1 className="text-3xl font-extrabold">{staffData.name}</h1>
                        <p className="text-sm font-medium opacity-80 mt-1">{staffData.department}</p>
                    </div>

                    <div className={`text-center mt-8 py-2 font-bold rounded-lg shadow-md ${isPermanent ? 'bg-green-400 text-green-900' : 'bg-orange-400 text-orange-900'}`}>
                        {statusText}
                    </div>
                </div>

                <div className='mt-10'>
                    <h3 className="text-lg font-semibold border-b border-white/50 pb-1 mb-2">Key Info</h3>
                    <p className="text-sm">Role: {staffData.role}</p>
                    <p className="text-sm">Manager: {staffData.manager}</p>
                </div>
            </div>

            {/* --- 2. Details Content Panel --- */}
            <div className="w-full md:w-2/3 p-6 sm:p-8 space-y-8">
                
                <DataSection title="Professional Details" items={professionalDetails} />
                <DataSection title="Bank Details (Payroll)" items={bankDetails} />
                <DataSection title="Identity Documents" items={documentDetails} />
                <DataSection title="Contact & Address" items={contactDetails.concat(addressDetails)} />

                {/* Optional Action Button */}
                <div className="pt-4 border-t border-gray-100 flex justify-end">
                    <button onClick={()=>navigate('/attendance/'+id)} className="px-5 py-2 mx-2 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-700 transition duration-150 shadow-md">
                        Attendance
                    </button>
                    <button onClick={()=>setshowIDCard(true)} className="px-5 py-2 mx-2 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-700 transition duration-150 shadow-md">
                        ID Card
                    </button>
                    <button onClick={()=>navigate('/update-profile/'+id)} className="px-5 py-2 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-700 transition duration-150 shadow-md">
                        Update
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StaffProfileDetails;