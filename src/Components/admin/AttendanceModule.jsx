// AdminAttendance.jsx - Finalized Admin Module with Full Status Control
import React, { useState, useEffect, useCallback } from "react";
import { getDatabase, ref, get, set, update } from "firebase/database";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { database } from "../../Database/firebase";

// --- Configuration ---
const db = getDatabase(); 
const TODAY = dayjs().format("YYYY-MM-DD");

// Helper: Defines status colors for the Admin Summary Cards
const STATUS_COLORS = {
  Approved: 'bg-green-600',
  Rejected: 'bg-red-600',
  Pending: 'bg-yellow-600',
  'Half Day': 'bg-indigo-600',
  Absent: 'bg-gray-600',
};

// ==================== Main Component ====================

const AdminAttendance = ({ user,name }) => {
  const [allAttendance, setAllAttendance] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [dailySummary, setDailySummary] = useState({});
  const [loading, setLoading] = useState(false);

   const [users, setUsers] = useState({});
  
    useEffect(() => {
      const usersRef = ref(database, 'users');
      const snapshot = get(usersRef);
      snapshot.then((snapshot) => {
        const data = snapshot.val();
        if (data) {
          console.log(data)
          setUsers(data);
        }
      });
    }, []);

  // --- Data Fetching and Processing ---

  const fetchAllAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await get(ref(db, "attendance"));
      const allRecords = [];
      const pending = [];
      const currentSummary = { Approved: 0, Rejected: 0, Pending: 0, 'Half Day': 0, Absent: 0 };
      
      snapshot.forEach((dateSnap) => {
        const date = dateSnap.key;
        const dayData = dateSnap.val() || {};
        // 2. Collect All pending Records
        Object.keys(dayData).forEach((assocId) => {
          if (dayData[assocId].status === 'Pending') {
          pending.push({
            date,
            associateId: assocId,
            name: users[assocId]?.name||assocId,
            ...dayData[assocId],
            checkInTimeDisplay: dayjs(dayData[assocId].checkInTime).format('hh:mm A'),
          });
        }
        });
      });
      
      // pending.sort((a, b) => (a.date < b.date ? 1 : -1));
      // setAllAttendance(allRecords);
      setPendingRequests(pending);
      // setDailySummary(currentSummary);
      
    } catch (error) {
      console.error("Error fetching admin data:", error);
      Swal.fire("Error", "Failed to fetch attendance data.", "error");
    }
    setLoading(false);
  }, [users]);

  // --- Action Handlers ---

  const updateAttendanceStatus = async (date, associateId, status) => {
    setLoading(true);
    try {
      const recordRef = ref(db, `attendance/${date}/${associateId}`);
      
      // If the admin is marking a non-existent entry as Absent, we need to create it first
      if (status === 'Absent') {
         await set(recordRef, {
            status: 'Absent',
            checkInTime: new Date().toISOString(), // Use current time as timestamp for admin action
            remarks: 'Marked Absent by Admin.',
            adminId: user,
            adminActionTime: new Date().toISOString(),
         });
      } else {
        await update(recordRef, {
            status,
            adminId: user,
            adminActionTime: new Date().toISOString(),
        });
      }

      Swal.fire({
        icon: "success",
        title: "Updated",
        text: `Attendance status updated to "${status}"`,
        timer: 1500,
        showConfirmButton: false
      });

      fetchAllAttendance(); // Refresh all data
    } catch (error) {
      console.error(error);
      Swal.fire({ icon: "error", title: "Error", text: "Failed to update status" });
    }
    setLoading(false);
  };
  
  const confirmUpdateStatus = async (date, associateId, status) => {
    const result = await Swal.fire({
      title: `Are you sure?`,
      text: `Do you want to mark this attendance as "${status}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: '#3b82f6',
    });

    if (result.isConfirmed) {
      updateAttendanceStatus(date, associateId, status);
    }
  };

  const handleAction = (date, userId, action) => confirmUpdateStatus(date, userId, action);


 

  // --- Side Effect ---

  useEffect(() => {
    fetchAllAttendance();
  }, [fetchAllAttendance]);

  // --- Status Label Helper for Table ---

  const StatusLabel = ({ status }) => {
      let classes = "px-2 py-1 rounded text-white text-xs font-semibold ";
      if (status === "Approved") classes += "bg-green-500";
      else if (status === "Pending") classes += "bg-yellow-500";
      else if (status === "Rejected") classes += "bg-red-500";
      else if (status === "Half Day") classes += "bg-indigo-500";
      else if (status === "Absent") classes += "bg-gray-500";
      return <span className={classes}>{status}</span>;
  };
      
  const pendingToday = pendingRequests.filter(req => req.date === TODAY);


  // ==================== Render Block ====================

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen">
      <header className="mb-6 lg:mb-8 flex justify-between items-start">
          <div>
              <h1 className="text-2xl sm:text-3xl lg:text-2xl font-extrabold text-gray-900">
                  👑 Admin Attendance Dashboard
              </h1>
              <p className="text-sm sm:text-base lg:text-sm text-gray-500 mt-1">
                  Review and manage all attendance records. Logged in as: **{name}**
              </p>
          </div>
      </header>
     
      
      {/* --- All Attendance History Table --- */}
      <div className="bg-white shadow-xl rounded-xl lg:rounded-lg p-4 lg:p-5 border border-indigo-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">
              🗃 All Attendance Records Pending
          </h2>
          <div className="overflow-x-auto">
              {pendingRequests.length === 0 && !loading ? (
                  <div className="text-center py-5 text-gray-500">No Pending data found.</div>
              ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                          <tr>
                              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Associate</th>
                              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-in</th>
                              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Remarks</th>
                              <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                          </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                          {pendingRequests.map((a) => (
                              <tr key={a.date + a.associateId} className="hover:bg-gray-50">
                                  <td className="px-3 py-3 whitespace-nowrap text-sm">{a.date}</td>
                                  <td className="px-3 py-3 whitespace-nowrap text-sm font-medium text-gray-900 uppercase">{a.name}</td>
                                  <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-500">{a.checkInTimeDisplay}</td>
                                  <td className="px-3 py-3 whitespace-nowrap text-sm">
                                      <StatusLabel status={a.status} />
                                  </td>
                                  <td className="px-3 py-3 text-sm text-gray-500 hidden md:table-cell truncate max-w-xs">{a.remarks}</td>
                                  <td className="px-3 py-3 whitespace-nowrap text-right text-sm font-medium flex justify-end gap-1">
                                      {a.status !== 'Approved' && (
                                          <button
                                              onClick={() => handleAction(a.date, a.associateId, "Approved")}
                                              className="text-green-600 hover:text-green-900 px-2 py-1 rounded-md text-xs font-semibold transition"
                                          >Approve</button>
                                      )}
                                      {a.status !== 'Half Day' && a.status !== 'Rejected' && (
                                           <button
                                              onClick={() => handleAction(a.date, a.associateId, "Half Day")}
                                              className="text-indigo-600 hover:text-indigo-900 px-2 py-1 rounded-md text-xs font-semibold transition"
                                          >Half Day</button>
                                      )}
                                      {a.status !== 'Rejected' && (
                                          <button
                                              onClick={() => handleAction(a.date, a.associateId, "Rejected")}
                                              className="text-red-600 hover:text-red-900 px-2 py-1 rounded-md text-xs font-semibold transition"
                                          >Reject</button>
                                      )}
                                      {/* {a.status !== 'Absent' && (
                                          <button
                                              onClick={() => handleAction(a.date, a.associateId, "Absent")}
                                              className="text-gray-600 hover:text-gray-900 px-2 py-1 rounded-md text-xs font-semibold transition"
                                          >Absent</button>
                                      )} */}
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              )}
          </div>
      </div>
    </div>
  );
};

export default AdminAttendance;