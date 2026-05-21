import React, { useState } from "react";
import { Navigate, NavLink } from "react-router-dom";
import Cookies from 'js-cookie';
import { signOut } from "firebase/auth";
import { auth } from "../Database/firebase";
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");

const Sidebar = ({user}) => {

const handleLogout = () => {
    signOut(auth).then(() => {
      Cookies.remove('user', { path: '/' });
      console.log("User logged out");
    });
  };

  const isAdmin = ADMIN_UIDS.includes(user);
  // const isAdmin = user === "8lhkM4TnmubQb0GMKyXlhlJxFv52" || user === "PY9LAOKTdycFyjEEKdR3KB1sXxb2";

  const getLink = (to, icon, label) => (
    <NavLink
      to={to}
      className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
    >
     <div style={{display:'flex',alignItems:'center'}}><i style={{width:30,color:'#ef0000'}} className={icon} /><span>{label}</span></div>
    <i style={{ color: '#ef0000',marginRight:5 }} className="fa fa-angle-right" />
    </NavLink>
  );

  return (
    <div className="sidebar-container">
      <NavLink
      to='/'  className="sidebar-logo">
        <img width={180} src='/logo.png' alt='logo' />
      </NavLink>
      {getLink("/create_customer", "fa fa-user", "Add Customer")}
      {/* {getLink("/new_order", "fa fa-first-order", "New Order")} */}
      {getLink("/orders", "fa fa-list-check", "Orders")}

      {isAdmin && (
        <>
          {/* {getLink("/payment", "fa fa-coins", "Payment")} */}
          {getLink("/customers_list", "fa fa-user-group", "Customers")}
          {getLink("/cash_collection", "fa fa-credit-card ", "Collection")}
          {getLink("/manage_cheque", "fa fa-credit-card ", "Cheques")}
          {getLink("/due_collection", "fa fa-credit-card ", "Due Collection")}
          {getLink("/Inactive_customer", "fa fa-user-group ", "InActive Customers")}
          {/* {getLink("/create_group", "fa fa-shield-halved", "Create Group")}
          {getLink("/create_ledger", "fa fa-shield-halved", "Create Ledger")} */}
          {/* {getLink("/billing", "fa fa-file-invoice", "Billing")} */}
          {getLink("/stock", "fa fa-layer-group", "Stock")}
          {getLink("/ratelist", "fa fa-money-check", " Stock Ratelist")}
          {getLink("/view-ledgers", "fa fa-calendar", "View Ledgers")}
          {getLink("/admin/dashboard", "fa fa-chart-line", "Sales Reports")}
          {getLink("/financial_report", "fa fa-book", "Financial Report")}
          {getLink("/add-product", "fa fa-plus", "Add Product")}
          {getLink("/create_vendor", "fa fa-user", "Create Vendor")}
          {getLink("/vendor_payment", "fa fa-coins", "Vendor Payment")}
          {/* {getLink("/advance_payment", "fa fa-coins", "Advance Payment")} */}
          {getLink("/purchase", "fa fa-shopping-cart", "Purchase")}
          {getLink("/purchase-reports", "fa fa-file-lines", "Purchase Reports")}
          {getLink("/admin/journal_voucher", "fa fa-receipt", "Voucher")}
          {getLink("/claim-expense", "fa fa-receipt", "Claim Expense")}
          {getLink("/expense_approval", "fa fa-coins", "Expense Approval")}
          {getLink("/authorization", "fa fa-shield-halved", "Authorization")}
          {getLink("/tracking", "fa fa-location-crosshairs", "Tracking")}
          {getLink("/transfer_customers", "fa fa-exchange", "Transfer")}
          {/* {getLink("/broadcast", "fa fa-tv", "Broadcast")} */}
          {getLink("/profile", "fa fa-circle-user", "Profile")}
        </>
      )}

      <NavLink
        to="/login"
        className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        onClick={() => handleLogout()}
      >
       <span><i style={{color: '#ef0000',width:30}} className="fa fa-right-from-bracket" /> Logout</span>
       <i style={{ color: '#ef0000',marginRight:5 }} className="fa fa-angle-right" />
      </NavLink>
    </div>
  );
};

export default Sidebar;
