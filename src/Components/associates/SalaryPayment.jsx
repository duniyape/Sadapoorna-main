import React, { useState, useMemo, useEffect } from "react";
import { PDFViewer, pdf } from "@react-pdf/renderer";
import SalarySlipPDF from "../PDF/SalarySlipPDF"; // Assuming this component is correctly set up
import { saveAs } from "file-saver";
import { useLoader } from "../../loader/LoaderContext";
import { get, ref } from "firebase/database";
import { database } from "../../Database/firebase";

// A placeholder for SalarySlipPDF as it's not provided.
// In your actual project, you would import your own component.
// const SalarySlipPDF = () => <div />;

// --- Helper functions ---
const getRandomId = () => Math.floor(1000 + Math.random() * 9000);

// --- Initial Employee Data ---
const initialEmployees = [
  {
    id: getRandomId(),
    name: "Rohan Sharma",
    designation: "Sales Executive",
    department: "Sales",
    location: "Mumbai, MH",
    basicSalary: 35000,
    bankAccount: "123456789012",
    bankName: "HDFC Bank",
  },
  {
    id: getRandomId(),
    name: "Priya Verma",
    designation: "Software Engineer",
    department: "Technology",
    location: "Bengaluru, KA",
    basicSalary: 60000,
    bankAccount: "234567890123",
    bankName: "ICICI Bank",
  },
  {
    id: getRandomId(),
    name: "Amit Patel",
    designation: "Marketing Manager",
    department: "Marketing",
    location: "Ahmedabad, GJ",
    basicSalary: 55000,
    bankAccount: "345678901234",
    bankName: "Axis Bank",
  },
];

// --- Default Salary Structure ---
const defaultSalary = {
  earnings: {
    basic: 0,
    hra: 0,
    da: 0,
    conveyance: 0,
    bonus: 0,
    medical: 0,
    special: 0,
    overtime: 0,
  },
  deductions: {
    pf: 0,
    esi: 0,
    pt: 0,
    tds: 0,
    loan: 0,
    insurance: 0,
    other: 0,
  },
};

// --- Main Application Component ---
const EmployeeManagement = () => {
  const [employees, setEmployees] = useState(initialEmployees);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [view, setView] = useState("list");
  const [salaryDetails, setSalaryDetails] = useState(defaultSalary);
  const [searchTerm, setSearchTerm] = useState("");
  const [showPdfPreview, setShowPdfPreview] = useState(false);
    const {showLoader, hideLoader } = useLoader();

  const currentYear = new Date().getFullYear();
  const [salaryPeriod, setSalaryPeriod] = useState({
    month: new Date().toLocaleString("default", { month: "long" }),
    year: currentYear,
  });

  useEffect(() => {
      const fetchUsers = async () => {
        showLoader()
        try {
          const userRef = ref(database, 'users');
          const snapshot = await get(userRef);
          if (snapshot.exists()) {
            let associates=Object.values(snapshot.val())
            const users=associates.filter(item=>item.approved===true).map(item=>({
            id: item.empID||"SADA000",
            name: item.name,
            designation: (item.jobTitle || "Sales Executive").toUpperCase(),
            department: item.department || "Sales",
            location: item.branch || "Bhopal",
            basicSalary: 10000,
            bankAccount: item.account || "",
            bankName: item.bank || "",
            ifsc:item.ifsc || "",
        }))
        setEmployees(users)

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
    
      fetchUsers();
    }, []);

  const handleSelectEmployee = (employee) => {
    setSelectedEmployee({ ...employee });
    setSalaryDetails({
      ...defaultSalary,
      earnings: { ...defaultSalary.earnings, basic: employee.basicSalary },
    });
    setView("details");
  };

  const handleDetailChange = (e) => {
    const { name, value } = e.target;
    const isNumericField = name === "basicSalary";
    setSelectedEmployee((prev) => ({
      ...prev,
      [name]: isNumericField ? parseFloat(value) || 0 : value,
    }));
  };

  const handleNavigateToSalary = () => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === selectedEmployee.id ? selectedEmployee : emp))
    );
    setSalaryDetails((prev) => ({
      ...prev,
      earnings: { ...prev.earnings, basic: selectedEmployee.basicSalary },
    }));
    setView("salary");
  };

  const handleSalaryChange = (type, field, value) => {
    const numericValue = value === "" ? 0 : parseFloat(value);
    if (isNaN(numericValue)) return;
    setSalaryDetails((prev) => ({
      ...prev,
      [type]: { ...prev[type], [field]: numericValue },
    }));
  };

  const calculations = useMemo(() => {
    const grossSalary = Object.values(salaryDetails.earnings).reduce(
      (s, v) => s + v,
      0
    );
    const totalDeductions = Object.values(salaryDetails.deductions).reduce(
      (s, v) => s + v,
      0
    );
    const netSalary = grossSalary - totalDeductions;
    return { grossSalary, totalDeductions, netSalary };
  }, [salaryDetails]);

  const filteredEmployees = useMemo(() => {
    if (!searchTerm) return employees;
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.id.toString().includes(searchTerm)
    );
  }, [employees, searchTerm]);

  const handleGenerateAndDownloadPDF = async () => {
    if (!selectedEmployee) return;
    const doc = (
      <SalarySlipPDF
        employee={selectedEmployee}
        salary={salaryDetails}
        calculations={calculations}
        period={salaryPeriod}
      />
    );
    const blob = await pdf(doc).toBlob();
    saveAs(
      blob,
      `Salary-Slip-${selectedEmployee.name.replace(" ", "-")}-${
        salaryPeriod.month
      }-${salaryPeriod.year}.pdf`
    );
  };

  const monthOptions = [ "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const yearOptions = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  // --- ELEGANT GRADIENT BOX THEME ---
  const colors = {
    primary: '#4c51bf', // Sophisticated Indigo
    background: '#f8f9fa', // Clean, off-white background
    cardGradient: 'linear-gradient(135deg, #e6efff 0%, #f3e7e9 100%)', // Subtle gradient for boxes
    text: '#2d3748', // Dark charcoal text
    textLight: '#718096', // Medium gray for labels
    border: '#e2e8f0',
    success: '#38a169',
    danger: '#e53e3e',
  };
  
  const enhancedShadow = '0 12px 35px rgba(94, 102, 128, 0.15)';

  const styles = {
    pageWrapper: {
      fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
      background: colors.background,
      minHeight: "100vh",
      padding: "25px 15px",
      color: colors.text,
    },
    container: { maxWidth: "900px", margin: "0 auto" },
    detailsContainer: { maxWidth: "700px", margin: "0 auto" },
    salaryContainer: { maxWidth: '1100px', margin: '0 auto'},
    header: {
      fontSize: "1.8rem",
      fontWeight: 700,
      marginBottom: "20px",
      textAlign: "center",
      color: colors.text,
    },
    card: {
      background: colors.cardGradient,
      padding: "25px",
      borderRadius: "16px",
      boxShadow: enhancedShadow,
      border: `1px solid rgba(255, 255, 255, 0.5)`,
      marginBottom: "20px",
    },
    listHeader: { display: "flex", gap: "10px", alignItems: "center", marginBottom: "20px" },
    searchInput: {
      flexGrow: 1,
      padding: "10px 15px",
      fontSize: "0.9rem",
      borderRadius: "8px",
      border: `1px solid ${colors.border}`,
      outline: "none",
      backgroundColor: '#ffffff',
      color: colors.text,
      transition: "all 0.3s ease",
    },
    addButton: {
      padding: "10px 20px",
      fontSize: "0.9rem",
      cursor: "pointer",
      borderRadius: "8px",
      border: "none",
      color: "#fff",
      backgroundColor: colors.primary,
      fontWeight: "600",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      transition: "all 0.3s ease",
      boxShadow: `0 4px 15px ${colors.primary}40`,
      whiteSpace: 'nowrap',
    },
    table: { width: "100%", borderCollapse: "separate", borderSpacing: '0' },
    th: {
      color: colors.textLight,
      padding: "10px 15px",
      textAlign: "left",
      fontSize: "0.75rem",
      fontWeight: '600',
      textTransform: "uppercase",
      letterSpacing: "0.5px",
      borderBottom: `2px solid ${colors.border}`,
    },
    tr: { transition: 'box-shadow 0.2s ease', },
    td: { 
        padding: "12px 15px", 
        borderBottom: `1px solid ${colors.border}`,
        fontSize: '0.85rem'
    },
    formGroup: { marginBottom: "12px" },
    label: {
      display: "block",
      marginBottom: "5px",
      fontWeight: "500",
      color: colors.textLight,
      fontSize: "0.8rem",
    },
    input: {
      width: "100%",
      padding: "10px",
      borderRadius: "8px",
      border: `1px solid ${colors.border}`,
      boxSizing: "border-box",
      fontSize: "0.9rem",
      backgroundColor: 'rgba(255, 255, 255, 0.8)',
      color: colors.text,
      transition: "all 0.3s ease",
    },
    grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" },
    buttonContainer: {
      marginTop: "25px",
      display: "flex",
      justifyContent: "center",
      gap: "15px",
    },
    actionButton: {
      padding: "10px 28px",
      fontSize: "0.9rem",
      cursor: "pointer",
      borderRadius: "8px",
      border: "none",
      fontWeight: "600",
      transition: "all 0.3s ease",
      letterSpacing: '0.5px',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
    },
    salaryPageHeader: { textAlign: 'center', marginBottom: '25px' },
    salaryTitle: { fontSize: '1.6rem', fontWeight: 700, margin: '0 0 5px 0' },
    salarySubtitle: { fontSize: '1rem', color: colors.textLight, margin: 0 },
    salaryLayoutGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' },
    salarySection: {
      background: '#ffffff',
      borderRadius: '16px',
      border: `1px solid ${colors.border}`,
      overflow: 'hidden',
      boxShadow: enhancedShadow,
    },
    salarySectionHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '12px 18px',
      fontWeight: 600,
      fontSize: '0.9rem',
      borderBottom: `1px solid ${colors.border}`
    },
    salaryInputGrid: { padding: '25px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
    summaryCard: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: '15px',
      padding: "25px",
      borderRadius: "16px",
      background: '#ffffff',
      border: `1px solid ${colors.border}`,
      boxShadow: enhancedShadow,
    },
    summaryItem: { textAlign: 'center' },
    summaryLabel: { fontSize: '0.75rem', color: colors.textLight, marginBottom: '5px', fontWeight: 500 },
    summaryValue: { fontSize: '1.4rem', fontWeight: '700' },
    pdfModalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: 'blur(8px)', zIndex: 1000, display: "flex", justifyContent: "center", alignItems: "center" },
    pdfModalContent: { backgroundColor: "#fff", color: colors.text, padding: "20px", borderRadius: "12px", width: "90%", maxWidth: "1000px", height: "90vh", boxShadow: '0 20px 50px rgba(0,0,0,0.2)' },
  };

  // --- RENDER LOGIC ---
  if (showPdfPreview) {
    return (
        <div style={styles.pdfModalOverlay}>
            <div style={styles.pdfModalContent}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 style={{ margin: 0 }}>Salary Slip Preview</h3>
                    <div style={{display: 'flex', gap: '10px'}}>
                        <button onClick={handleGenerateAndDownloadPDF} style={{...styles.actionButton, backgroundColor: colors.success, color: '#fff'}}
                          onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.1)'}
                          onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}>Download PDF</button>
                        <button onClick={() => setShowPdfPreview(false)} style={{...styles.actionButton, backgroundColor: colors.danger, color: '#fff'}}
                          onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.1)'}
                          onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}>Close</button>
                    </div>
                </div>
                <PDFViewer style={{ width: "100%", height: "calc(100% - 60px)", border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
                    <SalarySlipPDF employee={selectedEmployee} salary={salaryDetails} calculations={calculations} period={salaryPeriod}/>
                </PDFViewer>
            </div>
        </div>
    );
  }
  
  if (view === "salary" && selectedEmployee) {
    return (
      <div style={styles.pageWrapper}>
        <div style={styles.salaryContainer}>
          <div style={styles.salaryPageHeader}>
              <h2 style={styles.header}>Generate Salary Slip</h2>
              <p style={styles.salarySubtitle}>For: <strong>{selectedEmployee.name}</strong> ({selectedEmployee.designation})</p>
          </div>
          <div style={styles.card}>
              <div style={{...styles.grid, gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>Month</label>
                    <select value={salaryPeriod.month} onChange={(e) => setSalaryPeriod(p => ({...p, month: e.target.value}))} style={styles.input}>{monthOptions.map(m => <option key={m} value={m}>{m}</option>)}</select>
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>Year</label>
                    <select value={salaryPeriod.year} onChange={(e) => setSalaryPeriod(p => ({...p, year: parseInt(e.target.value)}))} style={styles.input}>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select>
                </div>
              </div>
          </div>
          
          <div style={styles.salaryLayoutGrid}>
            <div style={styles.salarySection}>
              <div style={{...styles.salarySectionHeader, backgroundColor: colors.success, color: '#fff', borderBottom: `1px solid ${colors.success}`}}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  <span>Earnings</span>
              </div>
              <div style={styles.salaryInputGrid}>
                  {Object.keys(salaryDetails.earnings).map((key) => (<div key={key} style={styles.formGroup}><label style={styles.label}>{key.replace(/_/g, ' ').toUpperCase()}</label><input type="number" readOnly={key === 'basic'} placeholder="0.00" value={salaryDetails.earnings[key] === 0 ? '' : salaryDetails.earnings[key]} onChange={(e) => handleSalaryChange("earnings", key, e.target.value)} style={key === 'basic' ? {...styles.input, backgroundColor: "rgba(230,230,230,0.4)", cursor: "not-allowed"} : styles.input}/></div>))}
              </div>
            </div>
            <div style={styles.salarySection}>
                <div style={{...styles.salarySectionHeader, backgroundColor: colors.danger, color: '#fff', borderBottom: `1px solid ${colors.danger}`}}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>Deductions</span>
                </div>
                <div style={styles.salaryInputGrid}>
                    {Object.keys(salaryDetails.deductions).map((key) => (<div key={key} style={styles.formGroup}><label style={styles.label}>{key.toUpperCase()}</label><input type="number" placeholder="0.00" value={salaryDetails.deductions[key] === 0 ? '' : salaryDetails.deductions[key]} onChange={(e) => handleSalaryChange("deductions", key, e.target.value)} style={styles.input}/></div>))}
                </div>
            </div>
          </div>

          <div style={styles.summaryCard}>
              <div style={styles.summaryItem}><div style={styles.summaryLabel}>Gross Earnings</div><div style={{...styles.summaryValue, color: colors.success}}>{calculations.grossSalary.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</div></div>
              <div style={styles.summaryItem}><div style={styles.summaryLabel}>Total Deductions</div><div style={{...styles.summaryValue, color: colors.danger}}>{calculations.totalDeductions.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</div></div>
              <div style={styles.summaryItem}><div style={styles.summaryLabel}>Net Salary</div><div style={{...styles.summaryValue, color: colors.primary}}>{calculations.netSalary.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</div></div>
          </div>

          <div style={styles.buttonContainer}>
              <button onClick={() => setView("details")} style={{ ...styles.actionButton, backgroundColor: '#fff', color: colors.textLight, border: `1px solid ${colors.border}` }} onMouseOver={e => e.currentTarget.style.backgroundColor = '#f8f9fa'} onMouseOut={e => e.currentTarget.style.backgroundColor = '#fff'}>Back</button>
              <button onClick={() => setShowPdfPreview(true)} style={{ ...styles.actionButton, backgroundColor: colors.primary, color: '#fff', boxShadow: `0 4px 20px ${colors.primary}50` }} onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.1)'} onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}>Generate & View PDF</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === "details" && selectedEmployee) {
    return (
      <div style={styles.pageWrapper}>
        <div style={styles.detailsContainer}>
            <h2 style={styles.header}>Employee Details</h2>
            <div style={styles.card}>
                <div style={styles.grid}>
                    <div style={styles.formGroup}><label style={styles.label}>Employee ID</label><input type="text" value={selectedEmployee.id} readOnly style={{ ...styles.input, backgroundColor: "rgba(230,230,230,0.4)", cursor: "not-allowed" }} /></div>
                    <div style={styles.formGroup}><label style={styles.label}>Employee Name</label><input type="text" name="name" value={selectedEmployee.name} onChange={handleDetailChange} style={styles.input} /></div>
                </div>
                <div style={styles.grid}>
                    <div style={styles.formGroup}><label style={styles.label}>Designation</label><input type="text" name="designation" value={selectedEmployee.designation} onChange={handleDetailChange} style={styles.input} /></div>
                    <div style={styles.formGroup}><label style={styles.label}>Department</label><input type="text" name="department" value={selectedEmployee.department} onChange={handleDetailChange} style={styles.input} /></div>
                </div>
                <div style={styles.grid}>
                    <div style={styles.formGroup}><label style={styles.label}>Bank Name</label><input type="text" name="bankName" value={selectedEmployee.bankName} onChange={handleDetailChange} style={styles.input} /></div>
                    <div style={styles.formGroup}><label style={styles.label}>Bank Account Number</label><input type="text" name="bankAccount" value={selectedEmployee.bankAccount} onChange={handleDetailChange} style={styles.input} /></div>
                </div>
                <div style={styles.grid}>
                    <div style={styles.formGroup}><label style={styles.label}>IFSC Code</label><input type="text" name="ifsc" value={selectedEmployee.ifsc} onChange={handleDetailChange} style={styles.input} /></div>
                     <div style={styles.formGroup}><label style={styles.label}>Location</label><input type="text" name="location" value={selectedEmployee.location} onChange={handleDetailChange} style={styles.input} /></div>
                </div>
                <div style={styles.formGroup}><label style={styles.label}>Basic Salary (₹)</label><input type="number" name="basicSalary" value={selectedEmployee.basicSalary} onChange={handleDetailChange} style={styles.input} /></div>
                <div style={styles.buttonContainer}>
                    <button onClick={() => setView("list")} style={{ ...styles.actionButton, backgroundColor: '#fff', color: colors.textLight, border: `1px solid ${colors.border}` }} onMouseOver={e => e.currentTarget.style.backgroundColor = '#f8f9fa'} onMouseOut={e => e.currentTarget.style.backgroundColor = '#fff'}>Back to List</button>
                    <button onClick={handleNavigateToSalary} style={{ ...styles.actionButton, backgroundColor: colors.primary, color: '#fff', boxShadow: `0 4px 20px ${colors.primary}50` }} onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.1)'} onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}>Save & Generate Salary</button>
                </div>
            </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.pageWrapper}>
        <div style={styles.container}>
            <h2 style={styles.header}>Employee Management</h2>
            <div style={styles.card}>
                <div style={styles.listHeader}>
                    <input type="text" placeholder="Search by Name or ID..." style={styles.searchInput}
                        onFocus={e => e.target.style.boxShadow = `0 0 0 3px ${colors.primary}40`}
                        onBlur={e => e.target.style.boxShadow = 'none'}
                        value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    {/* <button style={styles.addButton} onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.1)'} onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        Add Employee
                    </button> */}
                </div>
                <div style={{overflowX: 'auto', cursor: 'pointer'}}>
                    <table style={styles.table}>
                        <thead><tr>
                            <th style={styles.th}>Emp ID</th>
                            <th style={styles.th}>Employee Name</th>
                            <th style={styles.th}>Designation</th>
                            <th style={styles.th}>Department</th>
                        </tr></thead>
                        <tbody>
                            {filteredEmployees.map((emp,index) => (
                                <tr key={index} onClick={() => handleSelectEmployee(emp)} style={styles.tr}
                                    onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.07)';}}
                                    onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none';}} >
                                    <td style={{...styles.td, borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px'}}>{emp.id}</td>
                                    <td style={{...styles.td, fontWeight: '600', color: colors.primary}}>{emp.name}</td>
                                    <td style={styles.td}>{emp.designation}</td>
                                    <td style={{...styles.td, borderTopRightRadius: '8px', borderBottomRightRadius: '8px'}}>{emp.department}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
  );
};

export default EmployeeManagement;