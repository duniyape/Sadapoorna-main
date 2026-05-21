// src/pages/StaffList.jsx (Updated for Tabular Format)
import { get, ref } from 'firebase/database';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

const StaffList = () => {
  const [staffList, setStaffList] = useState([]);
  const {showLoader,hideLoader}=useLoader();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStaffList = async () => {
      showLoader()
        try {
            const userref= ref(database, 'users');
            const snapshot = await get(userref);
            const staffData = Object.values(snapshot.val());
            const approvedStaff = staffData.filter(staff => staff.approved);
            setStaffList(approvedStaff);
            console.log("Fetched Staff Data:", approvedStaff);
        } catch (error) {
            console.error("Error fetching staff data:", error);
        } finally {
            hideLoader();
        }   
    };

    fetchStaffList();    
  }, []);

  const handleRowClick = (staffId) => {
    // Navigates to the Staff Profile page using the staff member's unique UID
    navigate(`/staff-profile/${staffId}`);
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 border-b pb-2">Approved Staff Directory</h2>
      
      {staffList.length === 0 ? (
        <div className="p-10 text-center bg-yellow-50 rounded-lg">
          <p className="text-lg text-yellow-700">No active staff members found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  EMP ID
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Name
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Role
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell"
                >
                  Contact
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell"
                >
                  Email
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">View</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {staffList.map((staff) => (
                <tr 
                  key={staff.uid} 
                  className="hover:bg-indigo-50 cursor-pointer transition duration-150"
                  onClick={() => handleRowClick(staff.uid)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {staff.empID}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {staff.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-indigo-600">
                    {staff.role}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">
                    {staff.contact}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">
                    {staff.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button className="text-indigo-600 hover:text-indigo-900">
                      View →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StaffList;