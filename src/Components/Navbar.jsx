import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { auth } from "../Database/firebase";
import { signOut } from "firebase/auth";
import Cookies from 'js-cookie';
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");

const Navbar = ({user,approval}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const menuRef = useRef();

  const toggleMenu = () => {
    (user&&approval)&&setMenuOpen((prev) => !prev);
  };

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setMenuOpen(false); // Close menu if switching to desktop
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleLogout = () => {
    signOut(auth).then(() => {
      Cookies.remove('user', { path: '/' });
      console.log("User logged out");
    });
  };

  const NavItem = ({ to, iconClass, label }) => (
  <Link
    to={to}
    style={{
      ...linkStyle,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}
    onClick={() => setMenuOpen(false)}
  >
    <span>
      <i style={{ color: '#ef0000', width: 30 }} className={`fa ${iconClass}`} /> {label}
    </span>
    <i style={{ color: '#ef0000',marginRight:5 }} className="fa fa-angle-right" />
  </Link>
);

  return (
    <div
      style={{
        backgroundColor: "#1a1a1a",
        padding: "15px 30px",
        color: "white",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontFamily: "Arial, sans-serif",
        flexWrap: "wrap",
        position: "fixed",
        width:'100vw',
        zIndex: 100,
        borderBottom:"1pt solid rgba(150, 138, 138, 0.39)",
      }}
    >
      <Link to='/' style={{color:'white', fontSize: 25,fontFamily: "Berkshire Swash, serif"}}>Sadapoorna Traders</Link>

      {isMobile&& (
        <div
          style={{
            fontSize: 24,
            cursor: "pointer",
          }}
          // onClick={toggleMenu}
        >
          {menuOpen ? "✖" : "☰"}
        </div>
      )}

      <div
        ref={menuRef}
        style={{
          overflow: "hidden",
          display: isMobile ? "block" : "flex",
          flexDirection: isMobile ? "column" : "row",
          position: isMobile ? "absolute" : "static",
          top: isMobile ? "60px" : "auto",
          left: isMobile ? 0 : "auto",
          width: isMobile ? "100%" : "auto",
          backgroundColor: isMobile ? "#1a1a1a" : "transparent",
          padding: isMobile ? "0 0" : 0,
          alignItems: "center",
          gap: isMobile ? 0 : 20,
          maxHeight: isMobile ? (menuOpen ? "100vh" : "0px") : "none",
          opacity: isMobile ? (menuOpen ? 1 : 0) : 1,
          transition: isMobile ? "all 0.4s ease-in-out" : "none",
        }}
      >


{isMobile && (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      padding: "10px 20px",
      maxHeight: '70vh',
      overflow:"auto"
    }}
  >
    <NavItem to="/create_customer" iconClass="fa-user" label="Create Customer" />
    <NavItem to="/new_order" iconClass="fa-first-order" label="New Order" />
    <NavItem to="/orders" iconClass="fa-list-check" label="Orders" />
    <NavItem to="/ratelist" iconClass="fa-money-check" label="Stock Ratelist" />
    <NavItem to="/payment" iconClass="fa-coins" label="Payment" />
    <NavItem to="/customers_list" iconClass="fa-users" label="Customers" />
    <NavItem to="/due_collection" iconClass="fa-credit-card" label="Due Collection" />
    <NavItem to="/expense_reimbursement" iconClass="fa-receipt" label="Expense" />
    <NavItem to="/Inactive_customer" iconClass="fa-user-group" label="InActive Customers" />

    {[...ADMIN_UIDS, "9aI4jdZ2kdUwJdqx1F5kbgVR9N33"].includes(user) && (
      <NavItem to="/delivery" iconClass="fa-truck" label="Delivery" />
    )}

    {ADMIN_UIDS.includes(user) && (
      <>
        <NavItem to="/admin" iconClass="fa-shield-halved" label="Authority" />
        {/* <NavItem to="/billing" iconClass="fa-file-invoice" label="Billing" /> */}
        <NavItem to="/stock" iconClass="fa-layer-group" label="Stock" />
        <NavItem to="/expense_approval" iconClass="fa-coins" label="Expense Reimbursement" />
        <NavItem to="/add" iconClass="fa-plus" label="Add Product" />
        <NavItem to="/broadcast" iconClass="fa-tv" label="Broadcast" />
        <NavItem to="/purchase_order" iconClass="fa-file-lines" label="Purchase Report" />
        <NavItem to="/purchase" iconClass="fa-shopping-cart" label="Purchase" />
      </>
    )}

    <NavItem to="/profile" iconClass="fa-circle-user" label="Profile" />

    <Link
      to="/login"
      style={{
        ...linkStyle,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
      onClick={() => {
        setMenuOpen(false);
        handleLogout();
      }}
    >
      <span>
        <i style={{ color: '#ef0000', width: 30 }} className="fa fa-right-from-bracket" /> Logout
      </span>
      <i style={{ color: '#ef0000',margin:5 }} className="fa fa-angle-right" />
    </Link>
  </div>
)}

      </div>
    </div>
  );
};

const linkStyle = {
  color: "white",
  textDecoration: "none",
  fontSize: 16,
  borderBottom:"1pt solid rgba(162, 152, 152, 0.36)",
  padding:'10px 0'
};

export default Navbar;


