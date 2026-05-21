
// Dashboard.jsx
import React, { useState,useEffect } from "react";
import { get, ref } from "firebase/database";
import { database } from "../../Database/firebase";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";
import { exportToExcel } from "./utils/exportToExcel";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

// Analytics Logic
// const analyzeData = (data) => {
//   const confirmed = data.filter((d) => !["Pending", "Cancelled"].includes(d.status));
//   const monthlyData = {};
//   confirmed.forEach((item) => {
//     const date = new Date(item.billingdate||item.date);
//     if (isNaN(date.getTime())) return;

//     const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
//     const monthLabel = new Intl.DateTimeFormat("en", { year: "numeric", month: "short" }).format(date);

//     const qty = parseFloat(item.totalqty) || 0;
//     const amount = parseFloat(item.total) || 0;

//     // Monthly Aggregation
//     if (!monthlyData[month]) {
//       monthlyData[month] = { month, monthLabel, revenue: 0, quantity: 0,orders:0  };
//     }
//     if(item.status!=="Returned"){
//       monthlyData[month].revenue += amount;
//       monthlyData[month].quantity += qty;
//       monthlyData[month].orders += 1;
//     }else{
//       monthlyData[month].revenue -= amount;
//       monthlyData[month].quantity -= qty;
//     }
//   });

//   const monthly = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
//   console.log("Monthly Data:", monthly);

//   return { monthly };
// };
const analyzeData = (data) => {
  const confirmed = data.filter((d) => !["Pending", "Cancelled"].includes(d.status));
  const monthlyData = {};

  confirmed.forEach((item) => {
    const date = new Date(item.billingdate || item.date);
    if (isNaN(date.getTime())) return;

    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const monthLabel = new Intl.DateTimeFormat("en", { year: "numeric", month: "short" }).format(date);

    const qty = parseFloat(item.totalqty) || 0;
    const amount = parseFloat(item.total) || 0;

    if (!monthlyData[month]) {
      monthlyData[month] = { 
        month, 
        monthLabel, 
        revenue: 0, 
        quantity: 0, 
        orders: 0,
        customers: new Set() // ✅ track unique customer IDs here
      };
    }

    if (item.status !== "Returned") {
      monthlyData[month].revenue += amount;
      monthlyData[month].quantity += qty;
      monthlyData[month].orders += 1;
    } else {
      monthlyData[month].revenue -= amount;
      monthlyData[month].quantity -= qty;
    }

    if (item.cid) {
      monthlyData[month].customers.add(item.cid);
    }
  });

  // Convert Set → number for final result
  const monthly = Object.values(monthlyData)
    .map((m) => ({
      ...m,
      uniqueCustomers: m.customers.size, // ✅ count unique customers
      // customers: undefined, // optional: remove the Set to keep output clean
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  console.log("Monthly Data:", monthly);

  return { monthly };
};


const Dashboard = () => {

   const [transactions, setTransactions] = useState([]);
   const [users, setusers] = useState([]);
   const [filter, setfilter] = useState('');
  useEffect(() => {
    const fetchuser= async () => {
      const retailersRef = ref(database, 'retailers');
      const retailersSnap = await get(retailersRef);
      const usersRef = ref(database, 'users');
        const usersSnap = await get(usersRef);
        if (usersSnap.exists()) {
          const usersData = Object.values(usersSnap.val());
          setusers(usersData.filter(item=>item.approved===true));
          console.log("Users fetched:", usersData);
        } else {
          setusers([]);
        }
        if (retailersSnap.exists()) {
          const retailersData = Object.values(retailersSnap.val());
          console.log("Retailers fetched:", retailersData);
          setTransactions(retailersData);
        };
      };
      fetchuser();
    }, []);

  const [monthly, setMonthly] = useState([]);

  useEffect(() => {
    (async() => {
        console.log("Transactions:", transactions);
        // console.log("Users:", users);
        let list=transactions;
        if(filter){
          list=transactions.filter(t => t.associate===filter);
        }
        if (!list.length) return;
        let data= await analyzeData(list);
        console.log("Analyzed Data:", data);
        setMonthly(data.monthly);
    })();
    }, [transactions,filter]);

   const [selectedChart, setSelectedChart] = useState("monthly");
//    const [selectedMonth, setSelectedMonth] = useState(
//     new Date().toISOString().slice(0, 7) // Default: current month (e.g., "2025-06")
//     );


// Default: last 30 days
const today = new Date();
const last30Days = new Date();
last30Days.setDate(today.getDate() - 30);

const [fromDate, setFromDate] = useState(last30Days.toISOString().split("T")[0]); // YYYY-MM-DD
const [toDate, setToDate] = useState(today.toISOString().split("T")[0]);

  const styles = {
    container: {
      fontFamily: "Arial, sans-serif",
      padding: "20px",
      background: "#f7f9fc",
      minHeight: "100vh",
      color: "#333",
    },
    header: {
      textAlign: "center",
      marginBottom: "30px",
    },
    title: {
      fontSize: "28px",
      color: "#2c3e50",
      margin: "0 0 10px",
    },
    subtitle: {
      fontSize: "16px",
      color: "#777",
    },
    tabs: {
      display: "flex",
      justifyContent: "center",
      gap: "10px",
      marginBottom: "30px",
      flexWrap: "wrap",
    },
    tab: {
      padding: "12px 20px",
      border: "none",
      borderRadius: "8px",
      backgroundColor: "#ddd",
      color: "#555",
      cursor: "pointer",
      fontSize: "16px",
      transition: "all 0.3s",
    },
    activeTab: {
      backgroundColor: "#007bff",
      color: "white",
    },
    chartContainer: {
      maxWidth: "1000px",
      margin: "0 auto",
      background: "#fff",
      borderRadius: "10px",
      padding: "20px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
    },
    chartHeader: {
      fontSize: "20px",
      fontWeight: "bold",
      textAlign: "center",
      marginBottom: "20px",
      color: "#2c3e50",
    },
    summaryBox: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
      gap: "15px",
      marginBottom: "25px",
    },
    summaryCard: {
      padding: "15px",
      background: "#f8f9fa",
      borderRadius: "8px",
      textAlign: "center",
      border: "1px solid #eee",
    },
    summaryTitle: {
      fontSize: "14px",
      color: "#666",
      margin: "0 0 5px",
    },
    summaryValue: {
      fontSize: "18px",
      fontWeight: "bold",
      color: "#2c3e50",
    },
    filterRow: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: "20px",
      marginBottom: "20px",
      flexWrap: "wrap",
    },
    
  };
  const tableHeaderStyle = {
  padding: "12px",
  textAlign: "left",
  borderBottom: "2px solid #ddd",
  backgroundColor: "#f8f9fa",
  fontWeight: "bold",
  color: "#333",
};

const tableRowStyle = {
  borderBottom: "1px solid #eee",
  transition: "background 0.2s",
};

const tableCellStyle = {
  padding: "12px",
  fontSize: "14px",
  color: "#555",
};

  // 📈 Monthly Chart (Revenue + Quantity)
  const monthlyLabels = monthly.map((m) => m.monthLabel);
  const monthlyRevenue = monthly.map((m) => m.revenue);
  const monthlyQuantity = monthly.map((m) => m.quantity);

  const monthlyChartData = {
    labels: monthlyLabels,
    datasets: [
      {
        label: "Revenue (₹)",
        data: monthlyRevenue,
        borderColor: "#4CAF50",
        backgroundColor: "rgba(76, 175, 80, 0.2)",
        type: "line",
        tension: 0.3,
        yAxisID: "y",
      },
      {
        label: "Quantity (kg)",
        data: monthlyQuantity,
        backgroundColor: "#2196F3",
        yAxisID: "y1",
      },
    ],
  };

  const monthlyChartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: false },
    },
    scales: {
      y: {
        type: "linear",
        display: true,
        position: "left",
        title: { display: true, text: "Revenue (₹)" },
        ticks: { callback: (value) => "₹" + value.toLocaleString() },
      },
      y1: {
        type: "linear",
        display: true,
        position: "right",
        grid: { drawOnChartArea: false },
        title: { display: true, text: "Quantity (kg)" },
      },
    },
  };

  // Summary Totals
  const totalMonthlyRevenue = monthly.reduce((sum, m) => sum + m.revenue, 0);
  const totalMonthlyQty = monthly.reduce((sum, m) => sum + m.quantity, 0);

  

const from = new Date(fromDate).setHours(0, 0, 0, 0); // start of fromDate
const to = new Date(toDate).setHours(23, 59, 59, 999); // end of toDate

const filteredTransactions = transactions
  .filter(t => !["Pending", "Cancelled"].includes(t.status))
  .map(t => {
    const date = new Date(t.billingdate||t.date);
    return {
      ...t,
      timestamp: isNaN(date.getTime()) ? null : date.getTime(),
    };
  })
  .filter(t => t.timestamp !== null)
  .filter(t => t.timestamp >= from && t.timestamp <= to);

// Aggregate by associate
const associateDataMap = {};
filteredTransactions.forEach(t => {
  const id = t.associate || "Unknown";
  if (!associateDataMap[id]) {
    associateDataMap[id] = { associate: id, revenue: 0, quantity: 0, orders: 0 };
  }
  if(t.status==="Returned"){
    associateDataMap[id].revenue -= parseFloat(t.total) || 0;
    associateDataMap[id].quantity -= parseFloat(t.totalqty) || 0;
  }else{
    associateDataMap[id].revenue += parseFloat(t.total) || 0;
    associateDataMap[id].quantity += parseFloat(t.totalqty) || 0;
    associateDataMap[id].orders += 1;
  }
});

const associatesInMonth = Object.values(associateDataMap).map((a) => ({
  ...a,
  associate: users.find((u) => u.uid === a.associate)?.name || a.associate,
}));

const totalRevenue = associatesInMonth.reduce((sum, a) => sum + a.revenue, 0);
const totalQty = associatesInMonth.reduce((sum, a) => sum + a.quantity, 0);
const topPerformer = associatesInMonth.length
  ? associatesInMonth.reduce(
      (max, a) => (a.revenue > max.revenue ? a : max),
      associatesInMonth[0]
    )
  : null;


  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>📊 Business Performance Report</h1>
        <p style={styles.subtitle}>Detailed monthly and associate-wise analytics</p>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          style={selectedChart === "monthly" ? { ...styles.tab, ...styles.activeTab } : styles.tab}
          onClick={() => setSelectedChart("monthly")}
        >
          📅 Monthly Report
        </button>
        <button
            style={selectedChart === "date-range" ? { ...styles.tab, ...styles.activeTab } : styles.tab}
            onClick={() => setSelectedChart("date-range")}
            >
            📆 From-To Date
            </button>
        <button
            style={selectedChart === "Associate Report" ? { ...styles.tab, ...styles.activeTab } : styles.tab}
            onClick={() => setSelectedChart("Associate Report")}
            >
            Associate Report
            </button>
      </div>

      {/* Monthly Report */}
      {selectedChart === "monthly" && (
        <div style={styles.chartContainer}>
          <h2 style={styles.chartHeader}>Monthly Revenue & Quantity</h2>

          
          <div style={styles.summaryBox}>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Revenue</div>
              <div style={styles.summaryValue}>₹{totalMonthlyRevenue.toLocaleString()}</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Quantity</div>
              <div style={styles.summaryValue}>{totalMonthlyQty.toLocaleString()} kg</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Months</div>
              <div style={styles.summaryValue}>{monthly.length}</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Avg/Month</div>
              <div style={styles.summaryValue}>
                ₹{(totalMonthlyRevenue / monthly.length || 0).toLocaleString()}
              </div>
            </div>
          </div>

          <Line data={monthlyChartData} options={monthlyChartOptions} />
        </div>
      )}

{selectedChart === "date-range" && (
  <div style={styles.chartContainer}>
    <h2 style={styles.chartHeader}>
      Associate-wise Report: {new Date(fromDate).toDateString()} → {new Date(toDate).toDateString()}
    </h2>

    {/* Date Range Inputs */}
    <div style={styles.filterRow}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <label htmlFor="fromDate" style={{ fontWeight: "bold" }}>
          📅 From:
        </label>
        <input
          id="fromDate"
          type="date"
          value={fromDate}
          max={toDate}
          onChange={(e) => setFromDate(e.target.value)}
          style={{
            padding: "10px",
            fontSize: "16px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />

        <label htmlFor="toDate" style={{ fontWeight: "bold", marginLeft: "20px" }}>
          📅 To:
        </label>
        <input
          id="toDate"
          type="date"
          value={toDate}
          min={fromDate}
          max={new Date().toISOString().split("T")[0]}
          onChange={(e) => setToDate(e.target.value)}
          style={{
            padding: "10px",
            fontSize: "16px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />
      </div>
    </div>

    {/* Summary Cards */}
    <div style={styles.summaryBox}>
      <div style={styles.summaryCard}>
        <div style={styles.summaryTitle}>Total Revenue</div>
        <div style={styles.summaryValue}>₹{totalRevenue.toLocaleString()}</div>
      </div>
      <div style={styles.summaryCard}>
        <div style={styles.summaryTitle}>Total Quantity</div>
        <div style={styles.summaryValue}>{totalQty.toLocaleString()} kg</div>
      </div>
   <div style={styles.summaryCard}>
        <div style={styles.summaryTitle}>Total Associates</div>
        <div style={styles.summaryValue}>{associatesInMonth.length}</div>
      </div>
      <div style={styles.summaryCard}>
        <div style={styles.summaryTitle}>Top Performer</div>
        <div style={styles.summaryValue}>
          {topPerformer ? `₹${topPerformer.revenue.toLocaleString()}` : "-"}
        </div>
      </div>
    </div>

    {/* Bar Chart */}
    {associatesInMonth.length > 0 ? (
      <>
        <div style={{ height: "400px", marginBottom: "30px" }}>
          <Bar
            data={{
              labels: associatesInMonth.map(a => a.associate),
              datasets: [
                {
                  label: "Revenue (₹)",
                  data: associatesInMonth.map(a => a.revenue),
                  backgroundColor: "#4CAF50",
                },
                {
                  label: "Quantity (kg)",
                  data: associatesInMonth.map(a => a.quantity),
                  backgroundColor: "#2196F3",
                },
              ],
            }}
            options={{
              responsive: true,
              plugins: { legend: { position: "top" } },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: value => value >= 1000 ? `₹${(value / 1000).toFixed(1)}k` : value,
                  },
                },
              },
            }}
          />
        </div>

        {/* Export Button */}
        <div style={{ textAlign: "center", margin: "20px 0" }}>
        <button
            onClick={() => exportToExcel(users,transactions, fromDate, toDate)}
            style={{
            padding: "12px 24px",
            backgroundColor: "#1976D2",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            }}
            disabled={filteredTransactions.length === 0}
        >
            📥 Export {filteredTransactions.length} Transactions to Excel
        </button>
        </div>

        {/* Data Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
            <thead>
              <tr style={{ background: "#f1f1f1" }}>
                <th style={tableHeaderStyle}>Associate ID</th>
                <th style={tableHeaderStyle}>Orders</th>
                <th style={tableHeaderStyle}>Revenue (₹)</th>
                <th style={tableHeaderStyle}>Quantity (kg)</th>
              </tr>
            </thead>
            <tbody>
              {associatesInMonth
                .sort((a, b) => b.revenue - a.revenue)
                .map((a, i) => (
                  <tr key={i} style={tableRowStyle}>
                    <td style={tableCellStyle}>{a.associate}</td>
                    <td style={tableCellStyle}>{a.orders}</td>
                    <td style={tableCellStyle}>{a.revenue.toLocaleString()}</td>
                    <td style={tableCellStyle}>{a.quantity.toLocaleString()}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </>
    ) : (
      <p style={{ textAlign: "center", color: "#888", marginTop: "30px" }}>
        No transactions found in the selected date range.
      </p>
    )}
  </div>
)}
{selectedChart === "Associate Report" && (
  <div style={styles.chartContainer}>
    <h2 style={styles.chartHeader}>
      Associate Report: All Time
    </h2>

    {/* Date Range Inputs */}
    <div style={styles.filterRow}>
      {/* <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <label htmlFor="fromDate" style={{ fontWeight: "bold" }}>
          📅 From:
        </label>
        <input
          id="fromDate"
          type="date"
          value={fromDate}
          max={toDate}
          onChange={(e) => setFromDate(e.target.value)}
          style={{
            padding: "10px",
            fontSize: "16px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />

        <label htmlFor="toDate" style={{ fontWeight: "bold", marginLeft: "20px" }}>
          📅 To:
        </label>
        <input
          id="toDate"
          type="date"
          value={toDate}
          min={fromDate}
          max={new Date().toISOString().split("T")[0]}
          onChange={(e) => setToDate(e.target.value)}
          style={{
            padding: "10px",
            fontSize: "16px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />
      </div> */}
       <div style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            minWidth: '280px',
            marginBottom:20
          }}>
    
            <select
              name={filter}
              value={filter}
              onChange={(e)=>setfilter(e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">Select Associate</option>
              {users.length>0&&users.map(item=>(<option key={item.uid} value={item.uid}>{item.name}</option>))}
            </select>
          </div>

    </div>

    {/* Summary Cards */}
    <div style={styles.summaryBox}>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Revenue</div>
              <div style={styles.summaryValue}>₹{totalMonthlyRevenue.toLocaleString()}</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Quantity</div>
              <div style={styles.summaryValue}>{totalMonthlyQty.toLocaleString()} kg</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Total Months</div>
              <div style={styles.summaryValue}>{monthly.length}</div>
            </div>
            <div style={styles.summaryCard}>
              <div style={styles.summaryTitle}>Avg/Month</div>
              <div style={styles.summaryValue}>
                ₹{(totalMonthlyRevenue / monthly.length || 0).toLocaleString()}
              </div>
            </div>
          </div>

    {/* Bar Chart */}
    {monthly.length > 0 ? (
      <>
        <div style={{ height: "400px", marginBottom: "30px" }}>
          <Bar
            data={{
              labels: monthlyLabels,
              datasets: [
                {
                  label: "Revenue (₹)",
                  data: monthlyRevenue,
                  backgroundColor: "#4CAF50",
                },
                {
                  label: "Quantity (kg)",
                  data: monthlyQuantity,
                  backgroundColor: "#2196F3",
                },
              ],
            }}
            options={{
              responsive: true,
              plugins: { legend: { position: "top" } },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: value => value >= 1000 ? `₹${(value / 1000).toFixed(1)}k` : value,
                  },
                },
              },
            }}
          />
        </div>

        {/* Export Button */}
        {/* <div style={{ textAlign: "center", margin: "20px 0" }}>
        <button
            onClick={() => exportToExcel(users,transactions, fromDate, toDate)}
            style={{
            padding: "12px 24px",
            backgroundColor: "#1976D2",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            }}
            disabled={filteredTransactions.length === 0}
        >
            📥 Export {filteredTransactions.length} Transactions to Excel
        </button>
        </div> */}

        {/* Data Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
            <thead>
              <tr style={{ background: "#f1f1f1" }}>
                <th style={tableHeaderStyle}>Month</th>
                <th  style={{...tableHeaderStyle,textAlign:'right',paddingRight:30}}>Orders</th>
                <th  style={{...tableHeaderStyle,textAlign:'right',paddingRight:30}}>Customers</th>
                <th style={{...tableHeaderStyle,textAlign:'right',paddingRight:30}}>Quantity (kg)</th>
                <th style={{...tableHeaderStyle,textAlign:'right',paddingRight:30}}>Revenue (₹)</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((a, i) => (
                  <tr key={i} style={tableRowStyle}>
                    <td style={tableCellStyle}>{a.monthLabel}</td>
                    <td  style={{...tableCellStyle,textAlign:'right',paddingRight:50}}>{a.orders}</td>
                    <td  style={{...tableCellStyle,textAlign:'right',paddingRight:50}}>{a.uniqueCustomers}</td>
                    <td style={{...tableCellStyle,textAlign:'right',paddingRight:50}}>{a.quantity.toLocaleString()}</td>
                    <td style={{...tableCellStyle,textAlign:'right',paddingRight:50}}>{(Number(a.revenue.toFixed(0))).toLocaleString()}/-</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </>
    ) : (
      <p style={{ textAlign: "center", color: "#888", marginTop: "30px" }}>
        No transactions found in the selected date range.
      </p>
    )}
  </div>
)}
    </div>
  );
};

export default Dashboard;