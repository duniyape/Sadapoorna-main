import React, { useState } from 'react';
import {
  ShoppingCart, ListChecks, UserPlus, Users, Wallet, Archive, Percent, UserX, User, Files, Package, Plus, Building, CreditCard, ShoppingBag, ClipboardList, BookText, Landmark, FileText as ReportIcon, BarChart2, Shield, Repeat, Tv, Calendar, Settings, DollarSign, Users as CustomersIcon, Home, Menu, X, ChevronDown,
  Route,
  Forklift,
  QrCode,
  WarehouseIcon,
  MapPinned,
  ArrowUpDown,
  Layers,
  UserStar,
  BookUser,
  ArrowLeftRight,
  Truck,
  Handshake,
  TruckIcon
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import logo from '../../assets/logo.png';
import { useNavigate } from 'react-router-dom';

// Accordion Item Component for the Sidebar
const AccordionItem = ({ title, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.85rem', // Reduced padding
          fontSize: '1rem', // Reduced font size
          fontWeight: 'bold',
          textAlign: 'left',
          background: 'none',
          border: 'none',
          borderBottom: '1px solid #444',
          color: 'inherit',
          cursor: 'pointer',
        }}
      >
        <span>{title}</span>
        <ChevronDown style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }} />
      </button>
      {isOpen && (
        <div style={{ paddingLeft: '1rem', backgroundColor: '#1a1a1a' }}>
          {children}
        </div>
      )}
    </div>
  );
};

// Main App Component
const AdminHomePage = () => {
  const [activeReport, setActiveReport] = useState('monthly');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [fromDate, setFromDate] = useState('2025-07-26');
  const [toDate, setToDate] = useState('2025-08-25');
  const navigate=useNavigate();


  const frequentlyUsedOptions = [
    { title: 'Orders', icon: ListChecks, path: '/orders' },
    { title: 'Follow Ups', icon: Handshake, path: '/dashboard' },
    { title: 'Due Collection', icon: Archive, path: '/due_collection' },
    { title: 'Collection', icon: BookText, path: '/cash_collection' },
    { title: 'Customers', icon: Users, path: '/customers_list' },
    { title: 'Expense Approval', icon: Wallet, path: '/expense_approval' },
    { title: 'Daily Route', icon: Route, path: '/associate_route' },
    { title: 'Beat Management', icon: Route, path: '/territory-managment' },
    { title: 'Attendance Approval', icon: Route, path: '/admin/attendance' },
    { title: 'Staff List', icon: Users, path: '/stafflist' },
  ];

  const administrationOptions = [

    { title: 'Add Customer', icon: UserPlus, path: '/create_customer' },
    { title: 'Authorization', icon: Shield, path: '/authorization' },
    { title: 'Transfer', icon: Tv, path: '/transfer_customers' },
    { title: 'Broadcast', icon: Repeat, path: '/broadcast' },
    { title: 'Inactive Customers', icon: UserX, path: '/Inactive_customer' },
    { title: 'Claim Expense', icon: Files, path: '/claim-expense' },
    { title: 'Stock Ratelist', icon: Percent, path: '/ratelist' },
    { title: 'Staff', icon: UserStar, path: '/employees' },
    { title: 'CA', icon: Package, path: '/CA/Inventory' },
    { title: 'Vehicle', icon:Truck, path: '/vehicle' },
    { title: 'Vehicle Inventory', icon:TruckIcon, path: '/vehicle-Inventory' },

  ];

  const reportsLedgersOptions = [
    { title: 'Sales Reports', icon: BarChart2, path: '/admin/dashboard' },
    { title: 'Financial Report', icon: Landmark, path: '/financial_report' },
    { title: 'Vouchers', icon: BookUser, path: '/vouchers' },
    { title: 'View Ledgers', icon: BookUser, path: '/view-ledgers' },
    { title: 'Manage Cheques', icon: Wallet, path: '/manage_cheque' },
    { title: 'Journal Voucher', icon: ReportIcon, path: '/admin/journal_voucher' },
    { title: 'Payment Voucher', icon: ReportIcon, path: '/admin/payment_voucher' },
  ];

  const paymentsVendorsOptions = [
    { title: 'Stock', icon: Package, path: '/stock' },
    { title: 'Stock1', icon: Package, path: '/stock-verification' },
    { title: 'Add Product', icon: Plus, path: '/add-product' },
    { title: 'Purchase', icon: ShoppingBag, path: '/purchase' },
    { title: 'Purchase Reports', icon: ClipboardList, path: '/purchase-reports' },
    // { title: 'Vendor Payment', icon: CreditCard, path: '/vendor_payment' },
    { title: 'Create Vendor', icon: Building, path: '/create_vendor' },
  ];

  const warehouseOptions = [
    { title: 'Warehouse IN-OUT', icon: WarehouseIcon, path: '/stock_management' },
    { title: 'Warehouse Stock', icon: Layers, path: '/warehouse_stock' },
    { title: 'Inventory Transfer', icon: Layers, path: '/stock-transfer' },
    // { title: 'Warehouse Entries', icon: ArrowUpDown, path: '/entries' },
    { title: 'Route', icon: Route, path: '/location_mapping' },
    { title: 'Tracking', icon: MapPinned, path: '/tracking' },
    { title: 'Delivery', icon: Forklift, path: '/delivery' },
    { title: 'Converter', icon:ArrowLeftRight , path: '/converter' },
    { title: 'QR Generator', icon: QrCode, path: '/qr_generator' },
    { title: 'Stock Adjustment', icon: Package, path: '/stock-adjustment' },
  ];

  
  const monthlyReportData = [
    { name: 'Apr 2025', 'Revenue (₹)': 55000, 'Quantity (kg)': 500 },
    { name: 'May 2025', 'Revenue (₹)': 10000, 'Quantity (kg)': 100 },
    { name: 'Jun 2025', 'Revenue (₹)': 170000, 'Quantity (kg)': 2800 },
    { name: 'Jul 2025', 'Revenue (₹)': 140000, 'Quantity (kg)': 2200 },
    { name: 'Aug 2025', 'Revenue (₹)': 260000, 'Quantity (kg)': 4500 },
  ];

  const totalMonthlyRevenue = monthlyReportData.reduce((sum, item) => sum + item['Revenue (₹)'], 0);
  const totalMonthlyQuantity = monthlyReportData.reduce((sum, item) => sum + item['Quantity (kg)'], 0);
  
  const SidebarLink = ({ item }) => {
    const [isHovered, setIsHovered] = useState(false);
    const linkStyle = {
      display: 'flex', alignItems: 'center', padding: '0.65rem 1rem', color: '#D4AF37', textDecoration: 'none', // Reduced padding
      borderRadius: '4px', margin: '0.2rem 0', transition: 'all 0.3s', // Reduced margin
      textShadow: isHovered ? '0 0 10px #FFD700, 0 0 20px #FFD700, 0 0 30px #FAD75A' : 'none',
      backgroundColor: isHovered ? 'rgba(255, 215, 0, 0.1)' : 'transparent',
    };
    return (
    <a href={item.path} style={linkStyle} className="icon-button-hover" onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} onClick={() => setIsSidebarOpen(false)}>
        <div className="icon-hover-effect" style={{ marginRight: '0.85rem' }}> {/* Reduced margin */}
          <item.icon style={{ width: '1.1rem', height: '1.1rem' }} /> {/* Reduced icon size */}
        </div>
        <span>{item.title}</span>
      </a>
    );
  };

  const shineEffectCSS = `
    @keyframes shineEffect {
      0% { transform: translateX(-150%) skewX(-25deg); }
      100% { transform: translateX(150%) skewX(-25deg); }
    }
    .logo-container::after {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 50%;
      height: 100%;
      background: linear-gradient(
        to right,
        rgba(255, 230, 150, 0) 0%,
        rgba(255, 230, 150, 0.5) 50%,
        rgba(255, 230, 150, 0) 100%
      );
      animation: shineEffect 3s infinite linear;
      filter: blur(5px);
    }
  `;

  const iconHoverEffectCSS = `
    // .icon-hover-effect {
    //   display: inline-flex;
    //   align-items: center;
    //   justify-content: center;
    //   border-radius: 50%;
    //   padding: 5px;
    //   transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    // }
    
    .icon-hover-effect > svg {
      transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    
    // .icon-button-hover:hover .icon-hover-effect {
    //   background-color: rgba(212, 175, 55, 0.1);
    //   box-shadow: 0 0 15px rgba(212, 175, 55, 0.6);
    // }
    
    .icon-button-hover:hover .icon-hover-effect > svg {
      transform: scale(1.1) translateY(-2px);
    }

    .icon-button-hover:hover span {
      font-weight: bold;
    }
  `;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f9f9f9' }}>
        <style>{shineEffectCSS + iconHoverEffectCSS}</style>
        <aside style={{
            width: isSidebarOpen ? '250px' : '0', backgroundColor: '#10532dff', color: '#D4AF37', // Reduced width
            overflow: 'hidden', transition: 'width 0.4s ease', flexShrink: 0, display: 'flex',
            flexDirection: 'column', zIndex: 100, position: 'fixed', top: 0, left: 0, height: '100vh'
        }}>
            <div style={{
                padding: '1.5rem 1.25rem', // Reduced padding
                backgroundColor: 'black',
                textAlign: 'center',
                borderBottom: '2px solid #D4AF37'
            }}>
                <h2 style={{
                    color: '#D4AF37',
                    margin: 0,
                    fontSize: '1.3rem', // Reduced font size
                    fontWeight: 'bold',
                }}>
                    Global Menu
                </h2>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0.4rem 0.8rem' }}> {/* Adjusted padding */}
                <button onClick={() => setIsSidebarOpen(false)} className="icon-button-hover" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#D4AF37' }}>
                    <div className="icon-hover-effect"><X size={26} /></div>
                </button>
            </div>
            <nav style={{ flexGrow: 1, overflowY: 'auto' }}>
                <AccordionItem title="Quick Actions">{frequentlyUsedOptions.map((item, index) => <SidebarLink key={index} item={item} />)}</AccordionItem>
                <AccordionItem title="Administration">{administrationOptions.map((item, index) => <SidebarLink key={index} item={item} />)}</AccordionItem>
                <AccordionItem title="Reports & Ledgers">{reportsLedgersOptions.map((item, index) => <SidebarLink key={index} item={item} />)}</AccordionItem>
                <AccordionItem title="💰 Payments & Vendors">{paymentsVendorsOptions.map((item, index) => <SidebarLink key={index} item={item} />)}</AccordionItem>
                {/* <AccordionItem title="Customers">{customersOptions.map((item, index) => <SidebarLink key={index} item={item} />)}</AccordionItem> */}
            </nav>
        </aside>

        <div style={{ 
            flexGrow: 1, transition: 'margin-left 0.4s ease', marginLeft: isSidebarOpen ? '250px' : '0', // Adjusted margin
            display: 'flex', flexDirection: 'column'
        }}>
            <nav style={{ 
                width: '100%', backgroundColor: '#f4eec7ff', color: 'white', display: 'flex', alignItems: 'center', 
                justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', flexShrink: 0, height: '80px', padding: '0 1rem' // Reduced height
            }}>
                {/* <button onClick={() => setIsSidebarOpen(true)} className="icon-button-hover" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'white' }}>
                    <div className="icon-hover-effect"><Menu size={26} /></div>
                </button> */}
                <div className="logo-container" style={{ position: 'relative', overflow: 'hidden', borderRadius: '8px' }}>
                    <img src={logo} alt="Sadapoorna Traders Logo" style={{ height: '70px', width: 'auto', display: 'block' }}/> {/* Reduced logo size */}
                </div>
                {/* <div style={{ width: '40px' }}></div> Spacer */}
            </nav>
            
            <main style={{
                width: '100%', backgroundImage: 'linear-gradient(to right, #f4eec7ff, white, #f4f8c7ff)', fontFamily: 'Inter, sans-serif',
                color: '#4a5568', display: 'flex', flexDirection: 'column', alignItems: 'center',
                flexGrow: 1, overflowY: 'auto', padding: '1.25rem 0' // Reduced padding
            }}>
                <header style={{ width: '100%', maxWidth: '1200px', textAlign: 'center', marginBottom: '2rem', padding: '0 1rem', boxSizing: 'border-box' }}> {/* Reduced margin */}
                    <p style={{ fontSize: '1.1rem', fontWeight: '600', color: '#151524ff', marginBottom: '0.4rem' }}>Trusted partner in rice, grains, and essential commodities.</p> {/* Reduced font size and margin */}
                    <p style={{ fontSize: '0.875rem', color: '#4b5563' }}>Your modern solution for streamlined business operations.</p>
                </header>

                {/* <div style={{ width: '100%', maxWidth: '1200px', display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1.75rem', padding: '0 1rem', boxSizing: 'border-box' }}> 
                    <button className="icon-button-hover" style={{display: 'flex', alignItems: 'center', padding: '10px 20px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: '500', transition: 'all 0.3s ease', backgroundColor: activeReport === 'monthly' ? '#dc2626' : '#fee2e2', color: activeReport === 'monthly' ? 'white' : '#b91c1c', boxShadow: activeReport === 'monthly' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none', border: 'none', cursor: 'pointer'}} onClick={() => setActiveReport('monthly')}> 
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><Calendar size={18}/></div> 
                        <span>Monthly Report</span>
                    </button>
                    <button className="icon-button-hover" style={{display: 'flex', alignItems: 'center', padding: '10px 20px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: '500', transition: 'all 0.3s ease', backgroundColor: activeReport === 'fromTo' ? '#dc2626' : '#fee2e2', color: activeReport === 'fromTo' ? 'white' : '#b91c1c', boxShadow: activeReport === 'fromTo' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none', border: 'none', cursor: 'pointer'}} onClick={() => setActiveReport('fromTo')}> 
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><Calendar size={18}/></div>
                        <span>From-To Date</span>
                    </button>
                </div> */}
                
                <div style={{ width: '100%', maxWidth: '1200px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.75rem', padding: '0 1rem', boxSizing: 'border-box' }}> {/* Reduced gap */}
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'row', gap: '1.75rem', alignItems: 'stretch',flexWrap:"wrap" }}> {/* Reduced gap */}
                        {/* <div style={{ flex: '3 1 70%' }}>
                            {activeReport === 'monthly' && (<section style={{fontSize:12, backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', padding: '1.25rem', height: '100%' }}><h2 style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#1f2937', marginBottom: '1.25rem', textAlign: 'center' }}>Monthly Revenue & Quantity</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}><div style={{ backgroundColor: '#fef2f2', padding: '0.85rem', borderRadius: '0.5rem', textAlign: 'center' }}><p>Total Revenue</p><p style={{ fontWeight: 'bold', color: '#b91c1c' }}>₹{totalMonthlyRevenue.toLocaleString('en-IN')}</p></div><div style={{ backgroundColor: '#fef2f2', padding: '0.85rem', borderRadius: '0.5rem', textAlign: 'center' }}><p>Total Quantity</p><p style={{ fontWeight: 'bold', color: '#b91c1c' }}>{totalMonthlyQuantity.toLocaleString()} kg</p></div></div><div style={{ width: '100%', height: '17rem' }}><ResponsiveContainer width="100%" height="100%"><LineChart data={monthlyReportData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis yAxisId="left" stroke="#EF4444" /><YAxis yAxisId="right" orientation="right" stroke="#08a035ff" /><Tooltip /><Legend /><Line yAxisId="left" type="monotone" dataKey="Revenue (₹)" stroke="#EF4444" /><Line yAxisId="right" type="monotone" dataKey="Quantity (kg)" stroke="#08a035ff" /></LineChart></ResponsiveContainer></div></section>)}
                            {activeReport === 'fromTo' && (<section style={{fontSize:12, backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', padding: '1.25rem', height: '100%' }}><h2 style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#1f2937', marginBottom: '1.25rem', textAlign: 'center' }}>Associate-wise Report</h2><div style={{ width: '100%', height: '17rem', marginTop: '1.5rem' }}><ResponsiveContainer width="100%" height="100%"><BarChart data={associateReportData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis yAxisId="left" stroke="#EF4444" /><YAxis yAxisId="right" orientation="right" stroke="#65d07cff" /><Tooltip /><Legend /><Bar yAxisId="left" dataKey="Revenue" fill="#EF4444" /><Bar yAxisId="right" dataKey="Quantity" fill="#65d07cff" /></BarChart></ResponsiveContainer></div></section>)} 
                        </div> */}
                        <aside style={{ flex: '1 1 30%', backgroundColor: 'rgba(253, 245, 200, 1)', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center' }}>Quick Actions</h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{frequentlyUsedOptions.map((item, index) => ( // Reduced gap
                          <button key={index} onClick={()=>navigate(item.path)} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.6rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', height: '5rem', cursor: 'pointer' }}> {/* Reduced height, padding */}
                              <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                                <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} /> {/* Reduced icon size */}
                              </div>
                              <span style={{ fontSize: '0.75rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span>
                          </button>
                        ))}</div></aside>
                    </div>

                    <section style={{ width: '100%', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', backgroundColor: 'rgba(245, 240, 207, 1)' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}> {/* Reduced font size */}
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><Settings size={20}/></div> Administration
                    </h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{administrationOptions.map((item, index) => ( // Reduced gap
                      <button onClick={()=>navigate(item.path)} key={index} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.85rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', cursor: 'pointer' }}> {/* Reduced padding */}
                          <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                            <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} /> {/* Reduced icon size */}
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span> {/* Reduced font size */}
                      </button>
                    ))}</div></section>
                    
                    <section style={{ width: '100%', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', backgroundColor: 'rgba(254, 251, 197, 1)' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><ReportIcon size={20}/></div> Finance & Accounting
                    </h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{reportsLedgersOptions.map((item, index) => (
                      <button onClick={()=>navigate(item.path)} key={index} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.85rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', cursor: 'pointer' }}>
                          <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                            <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span>
                      </button>
                    ))}</div></section>
                    <section style={{ width: '100%', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', backgroundColor: 'rgba(243, 228, 187, 1)' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}></div>  🧱 Inventory & Purchase Management
                    </h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{paymentsVendorsOptions.map((item, index) => (
                      <button key={index} onClick={()=>navigate(item.path)} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.85rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', cursor: 'pointer' }}>
                          <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                            <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span>
                      </button>
                    ))}</div></section>
                    {/* <section style={{ width: '100%', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', backgroundColor: 'hsl(51, 93%, 89%)', marginBottom: '1.75rem' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><CustomersIcon size={20}/></div> asdf
                    </h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{customersOptions.map((item, index) => (
                      <button key={index} onClick={()=>navigate(item.path)} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.85rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', cursor: 'pointer' }}>
                          <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                            <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span>
                      </button>
                    ))}</div></section> */}
                    <section style={{ width: '100%', padding: '1.25rem', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', backgroundColor: 'rgba(245, 240, 207, 1)', marginBottom: '1.75rem' }}><h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#991b1b', marginBottom: '1rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="icon-hover-effect" style={{ marginRight: '0.5rem' }}><CustomersIcon size={20}/></div>Logistics Updation
                    </h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.85rem' }}>{warehouseOptions.map((item, index) => (
                      <button key={index} onClick={()=>navigate(item.path)} className="icon-button-hover" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.85rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', cursor: 'pointer' }}>
                          <div className="icon-hover-effect" style={{ marginBottom: '0.4rem' }}>
                            <item.icon style={{ width: '1.3rem', height: '1.3rem', color: '#dc2626' }} />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#4a5568', textAlign: 'center' }}>{item.title}</span>
                      </button>
                    ))}</div></section>
                </div>

                <footer style={{ width: '100%', maxWidth: '1200px', textAlign: 'center', marginTop: 'auto', paddingTop: '1.5rem', fontSize: '0.8rem', color: '#6b7280', padding: '0 1rem', boxSizing: 'border-box' }}> {/* Reduced padding, font size */}
                    <p>&copy; 2025 Sadapoorna Traders. All rights reserved.</p>
                    <p style={{ marginTop: '0.25rem' }}>Managed by <a href="https://www.duniyape.in/" style={{ color: '#dc2626', textDecoration: 'underline' }}>duniyape Technologies</a></p>
                    <p style={{ marginTop: '0.25rem' }}>Version 1.0.4</p>
                </footer>
            </main>
        </div>
    </div>
  );
};

export default AdminHomePage;