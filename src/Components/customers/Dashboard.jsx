import React, { useEffect, useState } from "react";
import { getDatabase, ref, get } from "firebase/database";
import { useNavigate } from "react-router-dom";
import { useLoader } from "../../loader/LoaderContext";
import { database } from "../../Database/firebase";

// Assuming VITE_ADMIN_UIDS is a comma-separated string of UIDs
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");

const db = getDatabase();

const Dashboard = ({ user }) => {
  const [followups, setFollowups] = useState([]);
  const [customers, setCustomers] = useState({});
  const [users, setUsers] = useState({}); // Changed to object for easier UID lookup
  const [filter, setFilter] = useState('');
  const [filterDate, setFilterDate] = useState({
    from: new Date().toISOString().split("T")[0],
    to: new Date().toISOString().split("T")[0]
  });
  const [status, setStatus] = useState('');
  const { showLoader, hideLoader } = useLoader();
  const navigate = useNavigate();

  // --- Data Fetching Hooks ---

  // Fetch Users (Associates)
  useEffect(() => {
    const fetchUsers = async () => {
      showLoader();
      try {
        const userRef = ref(database, 'users');
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          setUsers(snapshot.val());
        } else {
          console.log('No users found');
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        hideLoader();
      }
    };
    fetchUsers();
  }, []);

  // Fetch Followups and Customers
  useEffect(() => {
    const fetchData = async () => {
      showLoader();
      try {
        const customerRef = ref(db, "customers");
        const customerSnapshot = await get(customerRef);
        if (customerSnapshot.exists()) {
          setCustomers(customerSnapshot.val());
        }
        const followupRef = ref(db, "followups");
        const followupSnapshot = await get(followupRef);
        const data = followupSnapshot.val();
        const grouped = {};
        if (data) {
          Object.entries(data).forEach(([custId, followupObj]) => {
            Object.values(followupObj).forEach((entry) => {
              const associate = entry.associateId || "unknown";
              if (!grouped[associate]) grouped[associate] = [];
              grouped[associate].push({ ...entry, customerId: custId });
            });
          });
          setFollowups(grouped);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        hideLoader();
      }
    };
    fetchData();
  }, []);

  // --- Utility Functions ---

  const getCustomerInfo = (customerId) => {
    const customer = customers[customerId];
    if (!customer) return { label: "Unknown Customer", contact: "-", address: "-", shop: 'N/A', owner: 'N/A' };
    return customer;
  };

  const getAssociateInfo = (uid) => {
    const user = users[uid];
    if (!user) return 'Unknown';
    return user.name;
  };

  const filterByDate = (records) => {
    if (records.length < 1) return records;
    let filteredList = [...records];

    if (filterDate.from && filterDate.to) {
      const fromDate = new Date(filterDate.from);
      const toDate = new Date(filterDate.to);

      // Set full-day time range
      fromDate.setHours(0, 0, 0, 0);
      toDate.setHours(23, 59, 59, 999);

      filteredList = filteredList.filter(item => {
        const createdAtDate = new Date(item.createdAt);
        return createdAtDate >= fromDate && createdAtDate <= toDate;
      });
    }

    if (status !== '') {
      filteredList = filteredList.filter(item => item.status === status);
    }
    const uniuecustomers = new Set(filteredList.map(item => item.customerId));
    // console.log("Filtered Customers:", uniuecustomers.size);
    // Sort by createdAt descending
    return {unique:uniuecustomers.size,list:filteredList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))};
  };

  // --- Component Render ---

  // Input Field Rendering Helper
  const DateInputField = ({ label, name, value, onChange }) => (
    <div className="flex flex-col min-w-[120px] grow basis-1/5">
      <label className="font-bold mb-1 text-sm text-gray-700">{label}</label>
      <input
        required
        type="date"
        name={name}
        value={value}
        onChange={onChange}
        className="p-2 border border-gray-300 rounded-md text-sm focus:ring-indigo-500 focus:border-indigo-500"
      />
    </div>
  );

  return (
    <div className="p-4 mx-auto">
      <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 text-center mb-6">
        📊 Associate-wise Follow-up
      </h2>

      {/* --- Filters Section (Visible to Admins) --- */}
        <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg shadow-sm">
          
          {/* Status Filter */}
          {/* <div className="flex flex-col min-w-[120px] flex-grow basis-1/5">
            <label className="font-bold mb-1 text-sm text-gray-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="p-2 border border-gray-300 rounded-md text-sm focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            >
              <option value="">All Statuses</option>
              {["Interested", "Follow-up Later", "Not Interested"].map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div> */}

          {/* Date Range Filters */}
          <DateInputField
            label="From Date"
            name="from"
            value={filterDate.from}
            onChange={(e) => setFilterDate(prev => ({ ...prev, [e.target.name]: e.target.value }))}
          />
          <DateInputField
            label="To Date"
            name="to"
            value={filterDate.to}
            onChange={(e) => setFilterDate(prev => ({ ...prev, [e.target.name]: e.target.value }))}
          />

          {/* Associate Filter */}
          <div className="flex flex-col min-w-[280px] grow basis-1/3">
            <label className="font-bold mb-1 text-sm text-gray-700">Associates</label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="p-2 border border-gray-300 rounded-md text-sm focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            >
              <option value="">All Associates</option>
              {Object.values(users)
                .filter(item => item.approved === true)
                .map(item => (
                  <option key={item.uid} value={item.uid}>{item.name}</option>
                ))}
            </select>
          </div>
        </div>

      {/* --- Associate Follow-up Sections --- */}
      {Object.entries(followups).map(([assoc, records]) => {
        // 1. Filtering Logic
        if (filter && filter !== assoc) return null;
        const res = filterByDate(records);
        const{unique, list:filtered} = res;
        if (filtered.length === 0) return null;

        // 2. Data Retrieval
        const associateName = getAssociateInfo(assoc);

        return (
          <div key={assoc} className="p-4 my-6 bg-white rounded-xl shadow-lg border-t-4 border-indigo-600">
            
            {/* --- Section Header --- */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 pb-2 border-b border-gray-200 gap-2">
              <h3 className="text-xl font-bold text-gray-800 flex items-center flex-wrap m-0">
                <span className="text-indigo-600 mr-2 text-sm sm:text-xl">👤</span> 
                Associate: <span className="ml-1 text-teal-600">{associateName}</span>
              </h3>

              <div className="flex flex-wrap gap-2 sm:mt-0">
                <span className="px-3 py-1 text-sm font-semibold rounded-full bg-green-100 text-green-800">
                  {filtered.length} Follow-up{filtered.length !== 1 ? "s" : ""}
                </span>
                <span className="px-3 py-1 text-sm font-semibold rounded-full bg-green-100 text-green-800">
                  {unique} customer{unique !== 1 ? "s" : ""}
                </span>
              </div>
            </div>

            {/* --- Tabular Content --- */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                
                {/* Table Header (Thead) */}
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">Date & Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">Customer Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">Contact</th>
                    {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[180px]">Address</th> */}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[180px]">Notes</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">Location</th>
                  </tr>
                </thead>
                
                {/* Table Body (Tbody) */}
                <tbody className="bg-white divide-y divide-gray-200">
                  {filtered.map((r, index) => {
                    const info = getCustomerInfo(r.customerId);
                    const mapLink = r.location 
                      ? `https://www.google.com/maps/search/?api=1&query=${r.location.lat},${r.location.lng}`
                      : null;
                    
                    // Determine status color/style for the badge
                    const statusColor = {
                        'Interested': 'bg-green-100 text-green-800',
                        'Follow-up Later': 'bg-yellow-100 text-yellow-800',
                        'Not Interested': 'bg-red-100 text-red-800',
                        'Default': 'bg-gray-100 text-gray-800'
                    }[r.status] || 'bg-gray-100 text-gray-800';

                    return (
                      <tr key={index} className="hover:bg-gray-50 transition duration-150">
                        
                        {/* Date & Time */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          <p className="font-semibold">{new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
                          <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleTimeString()}</p>
                        </td>
                        
                        {/* Customer Info */}
                        <td 
                          onClick={() => navigate('/customer-profile/' + r.customerId)} 
                          className="px-6 py-4 text-sm text-blue-600 cursor-pointer hover:underline max-w-xs truncate"
                        >
                          <p className="font-semibold">{info.shop || 'N/A'}</p>
                          <p className="text-xs text-slate-500">{info.owner || 'N/A'}</p>
                        </td>
                        
                        {/* Contact */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          📞 {info.contact}
                        </td>
                        
                        {/* Address */}
                        {/* <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                          📝 {info.address}
                        </td> */}

                        {/* Notes */}
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                          📝 {r.notes}
                        </td>
                        
                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColor}`}>
                            {r.status}
                          </span>
                        </td>
                        
                        {/* Location */}
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                          {mapLink ? (
                            <a 
                              href={mapLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-500 hover:text-indigo-700 font-medium"
                            >
                              📍 View on Map
                            </a>
                          ) : (
                            'No Location'
                          )}
                        </td>
                        
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* End of Tabular Content */}
          </div>
        );
      })}
    </div>
  );
};

export default Dashboard;