// AssociateAttendance.jsx - Final Compact & Simple UI
import React, { useState, useEffect, useCallback } from "react";
import { getDatabase, ref, get, set } from "firebase/database";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { useParams } from "react-router-dom";

// ==================== Configuration & Utilities ====================

const db = getDatabase();
const TODAY = dayjs().format("YYYY-MM-DD");

// Helper: Transforms flat history data into a date-keyed map
const processHistory = (history, user) => {
  const calendarData = {};
  history.forEach(dateSnap => {
    const date = dateSnap.key;
    const dayData = dateSnap.val();
    if (dayData[user]) {
      calendarData[date] = {
        status: dayData[user].status,
        checkInTime: dayData[user].checkInTime,
        remarks: dayData[user].remarks
      };
    }
  });
  return calendarData;
};

// Helper: Gets background and text colors for full-box coloring
const getStatusClasses = (status) => {
  switch (status) {
    case 'Approved':
      return { bgColor: 'bg-green-100 border-green-300 hover:bg-green-200', textColor: 'text-green-800' };
    case 'Pending':
      return { bgColor: 'bg-yellow-100 border-yellow-300 hover:bg-yellow-200', textColor: 'text-yellow-800' };
    case 'Rejected':
      return { bgColor: 'bg-red-100 border-red-300 hover:bg-red-200', textColor: 'text-red-800' };
    case 'Half Day':
      return { bgColor: 'bg-indigo-100 border-indigo-300 hover:bg-indigo-200', textColor: 'text-indigo-800' };
    case 'Absent':
      return { bgColor: 'bg-gray-200 border-gray-300 hover:bg-gray-300', textColor: 'text-gray-700' };
    default:
      return { bgColor: 'bg-white hover:bg-gray-50 border-gray-200', textColor: 'text-gray-800' };
  }
};

// Helper: Generates 42 days for a consistent 6-week calendar grid
const generateDaysForMonth = (currentMonth) => {
    const startOfMonth = currentMonth.startOf('month');
    const startDayOfWeek = startOfMonth.day() === 0 ? 6 : startOfMonth.day() - 1; 
    let day = startOfMonth.subtract(startDayOfWeek, 'day');
    const days = [];
    
    for (let i = 0; i < 42; i++) {
        days.push(day);
        day = day.add(1, 'day');
    }
    return days;
};


// ==================== Main Component ====================

const AssociateAttendance = ({ user,name }) => {
  const {id:staffId}=useParams();
  const [calendarData, setCalendarData] = useState({});
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(dayjs());

  if(staffId && staffId!==user){
    user=staffId;
  }
  // --- Data Logic ---
  
  const fetchAttendanceHistory = useCallback(async () => {
    console.log("Fetching attendance history for user:", user);
    setLoading(true);
    try {
      const snapshot = await get(ref(db, "attendance"));
      setCalendarData(processHistory(snapshot, user));
    } catch (error) {
      console.error("Error fetching attendance history:", error);
    }
    setLoading(false);
  }, [user]);

  const markAttendance = async () => {
    setLoading(true);
    try {
      const attendanceRef = ref(db, `attendance/${TODAY}/${user}`);
      const snapshot = await get(attendanceRef);

      if (snapshot.exists()) {
        Swal.fire({ icon: "warning", title: "Already Checked In", text: `You have already marked attendance for today (${TODAY.format('DD-MMM-YYYY')}).` });
        setLoading(false);
        return;
      }
      
      // Default to Pending status since Attendance Type is removed
      const statusToSet = "Pending"; 
      
      await set(attendanceRef, {
        checkInTime: Date.now(),
        status: statusToSet,
        remarks: remarks || "Checked in for the day.",
        adminId: null,
        adminActionTime: null,
      });

      Swal.fire({ icon: "success", title: "Success!", text: `Your attendance is pending review.`, confirmButtonColor: '#3b82f6' });
      setRemarks("");
      fetchAttendanceHistory(); // Refresh data
    } catch (error) {
      console.error("Error marking attendance:", error);
      Swal.fire({ icon: "error", title: "Check-in Failed" });
    }
    setLoading(false);
  };
  
  useEffect(() => {
    fetchAttendanceHistory();
  }, [fetchAttendanceHistory]);


  // --- Calendar Interaction Logic ---
  
  const calendarDays = generateDaysForMonth(currentMonth);

  const handleDayClick = (day) => {
    const dateKey = day.format('DD-MMM-YYYY');
    const record = calendarData[dateKey];
    
    // Fallback status for dates without records
    const status = record ? record.status : 'Absent';

    Swal.fire({
      title: `Attendance: ${dateKey}`,
      html: `
        <div class="text-left space-y-2">
          <p><strong>Status:</strong> <span class="font-bold text-lg text-blue-600">${status}</span></p>
          ${record && record.checkInTime ? `<p><strong>Check-in:</strong> ${dayjs(record.checkInTime).format('hh:mm A')}</p>` : ''}
          <p><strong>Remarks:</strong> ${record ? record.remarks || 'No remarks provided.' : 'N/A'}</p>
        </div>
      `,
      icon: status === 'Approved' ? 'success' : status === 'Pending' || status === 'Half Day' ? 'warning' : status === 'Rejected' ? 'error' : 'info',
      confirmButtonColor: '#3b82f6',
    });
  };

   // --- Admin: Mark/Edit for Another Day (Updated with Half Day) ---
    
    const markAttendanceForOtherDay = async (date) => {
      const { value: formValues } = await Swal.fire({
        title: `Attendance: ${date.format('DD-MMM-YYYY')}`,
        html:
          `<select id="swal-status" class="swal2-select">
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Half Day">Half Day</option>
            <option value="Absent">Absent</option>
            <option value="Pending">Pending</option>
          </select>` +
          `<input type="text" id="swal-remarks" class="swal2-input" placeholder="Remarks (optional)">`,
        focusConfirm: false,
        showCancelButton: true,
        preConfirm: () => {
          const status = document.getElementById("swal-status").value;
          const remarks = document.getElementById("swal-remarks").value;
          if (!date || !status) {
            Swal.showValidationMessage(`Please fill date, associate and status`);
          }
          return { date, status, remarks };
        },
      });
      if (formValues) {
            const attendanceRef = ref(db, `attendance/${(formValues.date).format('YYYY-MM-DD')}/${staffId}`);
            const snapshot = await get(attendanceRef);
      
            const recordData = {
              checkInTime: snapshot.exists() ? snapshot.val().checkInTime : new Date(formValues.date).toISOString(),
              status: formValues.status,
              remarks: formValues.remarks || "",
              adminId: user,
              adminActionTime: new Date().toISOString(),
            };
      
            await set(attendanceRef, recordData);
            Swal.fire({
              icon: "success",
              title: snapshot.exists() ? "Updated" : "Marked",
              text: `Attendance for ${staffId} on ${(formValues.date).format("DD-MMM-YYYY")} processed.`,
            });
            fetchAttendanceHistory(); // Refresh data
          }
    }

  // ==================== Render Block (Responsive & Compact JSX) ====================

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen">
      <header className="mb-6 lg:mb-8 max-w-3xl mx-auto text-center">
        <h1 className="text-2xl sm:text-3xl lg:text-2xl font-extrabold text-gray-900">
          ⏰ Employee Attendance Portal
        </h1>
       {!staffId&&<p className="text-sm sm:text-base lg:text-sm text-gray-500 mt-1">Hello <strong className="uppercase">{name}</strong> mark your daily check-in.</p>
      }</header>
      
      {/* --- Check-in Card (Simplified) --- */}
      {!staffId&&<div className="bg-white shadow-xl rounded-xl lg:rounded-lg p-4 lg:p-5 mb-6 lg:mb-8 border border-blue-100 max-w-6xl mx-auto">
        <h2 className="text-lg sm:text-xl lg:text-lg font-semibold text-gray-800 mb-3 border-b pb-2">
          Check-in for Today: <span className="text-blue-600">{new Date().toLocaleDateString("en-GB")}</span>
        </h2>
        
        {/* Input and Button */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <input
            type="text"
            placeholder="Remarks (e.g., WFH, Late reason)"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="border border-gray-300 px-3 py-1.5 rounded-lg w-full sm:flex-1 focus:ring-blue-500 focus:border-blue-500 transition duration-150 text-sm lg:text-xs"
          />
          <button
            onClick={markAttendance}
            disabled={loading}
            className={`w-full sm:w-auto px-4 py-1.5 rounded-lg text-white font-medium transition duration-300 ease-in-out shadow-md text-sm lg:text-xs ${
              loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 hover:shadow-lg"
            }`}
          >
            {loading ? "Processing..." : "Mark Attendance"}
          </button>
        </div>
      </div>}

      {/* --- Calendar History --- */}
      <div className="bg-white max-w-6xl mx-auto shadow-xl rounded-xl lg:rounded-lg p-4 lg:p-5 border border-indigo-100">
        <h2 className="text-lg sm:text-xl lg:text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
            🗓 Monthly Attendance History
        </h2>
        
        {/* Navigation */}
        <div className="flex justify-between items-center mb-4 lg:mb-4">
          <button 
            onClick={() => setCurrentMonth(currentMonth.subtract(1, 'month'))}
            className="text-indigo-600 hover:text-indigo-800 p-1 rounded-full transition"
          >
            <svg className="h-5 w-5 lg:h-4 lg:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-xl sm:text-2xl lg:text-xl font-semibold text-gray-800">
            {currentMonth.format('MMMM YYYY')}
          </h2>
          <button
            onClick={() => setCurrentMonth(currentMonth.add(1, 'month'))}
            className="text-indigo-600 hover:text-indigo-800 p-1 rounded-full transition"
          >
            <svg className="h-5 w-5 lg:h-4 lg:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        
        {/* Loading State */}
        {loading && <div className="text-center py-8 text-gray-500 text-sm">Loading calendar data...</div>}
        
        {/* Calendar Grid */}
        {!loading && (
          <>
            <div className="grid grid-cols-7 text-center font-bold text-xs lg:text-sm text-gray-600 border-b pb-2 mb-1">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                    <div key={day}>{day}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5 lg:gap-1">
                {calendarDays.map((day, index) => {
                    const dateKey = day.format('YYYY-MM-DD');
                    const record = calendarData[dateKey];
                    const status = record ? record.status : 'Absent';
                    const isCurrentMonth = day.month() === currentMonth.month();
                    const isToday = day.isSame(dayjs(), 'day');
                    
                    const { bgColor, textColor } = getStatusClasses(status);
                    
                    const dayClasses = isCurrentMonth 
                        ? (isToday ? `ring-2 ring-blue-500 ${bgColor}` : bgColor) 
                        : 'bg-gray-100 text-gray-400 border-gray-100';

                    return (
                        <div
                            key={index}
                            className={`h-14 sm:h-16 lg:h-20 p-1 rounded-sm border cursor-pointer transition duration-150 ${dayClasses}`}
                            onClick={() =>staffId?markAttendanceForOtherDay(day):handleDayClick(day)}
                        >
                            <div className={`font-semibold text-sm lg:text-base ${isCurrentMonth ? textColor : 'text-gray-400'}`}>
                                {day.date()}
                            </div>
                            
                            <div className={`text-2xs lg:text-xs font-medium mt-0.5 uppercase truncate ${isCurrentMonth ? textColor : 'text-gray-400'}`}>
                                {isCurrentMonth && status !== 'Absent' && status.replace(' Day', '')}
                            </div>

                            {record && record.checkInTime && (
                                <div className="text-2xs lg:text-3xs mt-0.5 truncate hidden lg:block">
                                    {dayjs(record.checkInTime).format('hh:mm A')}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
          </>
        )}

        {/* Legend */}
        <div className="mt-4 lg:mt-6 p-3 bg-white border border-gray-200 rounded-lg shadow-inner">
            <h3 className="text-sm lg:text-xs font-bold text-gray-800 mb-2">Legend</h3>
            <div className="flex flex-wrap gap-x-4 lg:gap-x-6 gap-y-2 text-xs lg:text-2xs text-gray-700">
                {['Approved', 'Pending', 'Rejected', 'Half Day', 'Absent'].map(s => {
                    const { bgColor, textColor } = getStatusClasses(s);
                    return (
                        <div key={s} className="flex items-center">
                            <div className={`w-3 h-3 rounded mr-2 border-2 ${bgColor}`}></div>
                            <span className={textColor}>{s}</span>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>
    </div>
  );
};

export default AssociateAttendance;