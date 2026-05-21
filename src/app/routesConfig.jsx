import Addretailer from '../Components/Addretailer'
import RetailerList from '../Components/RetailerList';
import AdminPanel from '../Components/AdminPanel';
import Stocks from '../Components/Stocks';
import Add_product from '../Components/Add_product';
import Purchase from '../Components/Purchase';
import Transaction from '../Components/Transaction';
import PurchaseOrder from '../Components/PurchaseOrder';
import Broadcast from '../Components/Broadcast';
import Profile from '../Components/Profile';
import RetailerVisitPage from '../Components/Visits';
import CustomerList from '../Components/customers/CustomerList';
import FollowUpForm from '../Components/customers/FollowUpForm';
import FollowUpHistory from '../Components/customers/FollowUpHistory';
import Dashboard from '../Components/customers/Dashboard';
import Create_group from '../Components/ledgers/Create_group';
import Create_ledgers from '../Components/ledgers/Create_ledgers';
import View_ledgers from '../Components/ledgers/View_ledgers';
import Payment from '../Components/ledgers/Payment';
import Add_customer from '../Components/customers/Add_customer';
import Create_vendor from '../Components/vendor/Create_vendor';
import Vendor_Payment from '../Components/vendor/Vendor_Payment';
import Ratelist from '../Components/Ratelist';
import Delivery from '../Components/Delivery';
import Cash_collection from '../Components/associates/Cash_collection';
import ExpenseReimbursement from '../Components/associates/ExpenseReimbursement';
import AdminExpenseApproval from '../Components/admin/AdminExpenseApproval';
import Due_Collection from '../Components/customers/Due_Collection';
import FollowUpsPage from '../Components/admin/Follow_up_data';
import AdminJournalVoucher from '../Components/admin/AdminJournalVoucher';
import AdminPaymentVoucher from '../Components/admin/PaymentVoucher';
import Dashboard_analytics from '../Components/admin/Dashboard';
import TransferCustomers from '../Components/customers/TransferCustomers';
import InActiveCustomer from '../Components/customers/InActiveCustomer';
import AdminMap from '../Components/operations/Map';
import Cheque_Management from '../Components/admin/Cheque';
import Location_mapping from '../Components/operations/Location_Mapping';
import QRcode from '../Components/Pages/QRcode';
import Balancesheet from '../Components/operations/Balancesheet';
import StockManagementPage from '../Components/Godown/StockManagementPage';
import GodownStock from '../Components/Godown/GodownStock';
import QRLabelGenerator from '../Components/Godown/QRGenerator';
import Billing from '../Components/Billing';
import Entries from '../Components/Godown/Entries';
import SalaryPayment from '../Components/associates/SalaryPayment';
import Convertvariant from '../Components/Convertvariant';
import Daywiseworking from '../Components/associates/Daywiseworking';
import CustomerProfilePage from '../Components/customers/Customer_Profile.jsx';
import AttendanceModule from '../Components/associates/Attendance.jsx';
import AdminAttendanceModule from '../Components/admin/AttendanceModule.jsx';
import StaffList from '../Components/associates/Stafflist.jsx';
import StaffDetails from '../Components/associates/AssociateProfile.jsx';
import UpdateProfile from '../Components/associates/UpdateProfile.jsx';
import Collection from '../Components/associates/Payment_History.jsx';
import VehicleManagement from '../Components/vehicle/VehicleManagement.jsx';
import CustomerTransaction from '../Components/PDF/CustomerTransaction.jsx';
import Stock1 from '../Components/Godown/ActualStock.jsx';
import Vouchers from '../Components/ledgers/Vouchers.jsx';
import TerritoryManagment from '../Components/area/TerritoryManagement.jsx';
import VehicleInventory from '../Components/vehicle/VehicleInventory.jsx';
import Stocktransfer from '../Components/outlets/Stocktranfer.jsx';
import Retailorder from '../Components/outlets/Retailorder.jsx';
import Inventory from '../Components/CA/Inventory.jsx';
import StockAdjustmentPage from '../Components/Godown/StockAjustment.jsx';

export const routesConfig = [
  // ===== Common Menu Items =====
  { path: "/orders", component: RetailerList, icon: "fa-list-check", label: "Orders", roles: ["sales executive", "supervisor", "admin",'team lead','stock keeper'], showInMenu: true },
  { path: "/create_customer", component: Add_customer, icon: "fa-user", label: "Add Customer", roles: ["sales executive", "supervisor",'team lead', "admin",'stock keeper'], showInMenu: true },
  { path: "/customers_list", component: CustomerList, icon: "fa-users", label: "Customers", roles: ["sales executive", "supervisor",'team lead', "admin" ,'stock keeper'], showInMenu: true },
  { path: "/QR", component: QRcode, icon: "fa-qrcode", label: "QR Code", roles: ["sales executive","stock keeper", "supervisor",'team lead', "admin"], showInMenu: true },
  // { path: "/payment", component: Payment, icon: "fa-coins", label: "Payment", roles: ["sales executive", "supervisor",'team lead', "admin"], showInMenu: true },
  { path: "/due_collection", component: Due_Collection, icon: "fa-credit-card", label: "Due Collection", roles: ["sales executive", "supervisor",'team lead', "admin",'stock keeper'], showInMenu: true },
  { path: "/ratelist", component: Ratelist, icon: "fa-money-check", label: "Stock Ratelist", roles: ["sales executive", "supervisor",'team lead', "admin",'stock keeper'], showInMenu: true },
  { path: "/Inactive_customer", component: InActiveCustomer, icon: "fa-user-group", label: "Inactive Customers", roles: ["sales executive", "supervisor",'team lead', "admin"], showInMenu: true },
  // { path: "/profile", component: Profile, icon: "fa-circle-user", label: "Profile", roles: ["sales executive", "supervisor",'team lead', "admin"], showInMenu: true },
  { path: "/claim-expense", component: ExpenseReimbursement, icon: "fa-receipt", label: "Claim Expense", roles: ["sales executive", "supervisor",'team lead', "admin"], showInMenu: true },
  { path: "/attendance", component: AttendanceModule, icon: "fa-receipt", label: "Attendance", roles: ["sales executive","stock keeper","supervisor",'team lead', "admin"], showInMenu: true },
  { path: "/admin/attendance", component: AdminAttendanceModule, icon: "fa-receipt", label: "Attendance", roles: ["admin"], showInMenu: true },
  { path: "/stafflist", component: StaffList, icon: "fa-receipt", label: "Attendance", roles: ["admin"], showInMenu: true },

  // ===== Delivery Menu Items =====
  { path: "/delivery", component: Delivery, icon: "fa-truck", label: "Delivery", roles: ["supervisor",'team lead', "admin","stock keeper"], showInMenu: true },
  { path: "/location_mapping", component: Location_mapping, icon: "fa-location", label: "Route", roles: ["supervisor",'team lead',"admin","stock keeper"], showInMenu: true },
  { path: "/stock_management", component: StockManagementPage, icon: "fa-slack", label: "Warehouse", roles: ["admin","stock keeper","supervisor",'team lead',], showInMenu: true },
  { path: "/warehouse_stock", component: GodownStock, icon: "fa-warehouse", label: "Warehouse Stock", roles: ["admin","stock keeper","supervisor",'team lead',], showInMenu: true },
  { path: "/converter", component: Convertvariant, icon: "fa-exchange", label: "Converter", roles: ["admin"], showInMenu: true },

  // ===== Admin Menu Items =====
  { path: "/qr_generator", component: QRLabelGenerator, icon: "fa-qrcode", label: "QR Generator", roles: ["admin"], showInMenu: true },
  { path: "/stock", component: Stocks, icon: "fa-layer-group", label: "Stock", roles: ["admin"], showInMenu: true },
  { path: "/add-product", component: Add_product, icon: "fa-plus", label: "Add Product", roles: ["admin"], showInMenu: true },
  { path: "/create_vendor", component: Create_vendor, icon: "fa-user", label: "Create Vendor", roles: ["admin"], showInMenu: true },
  { path: "/vendor_payment", component: Vendor_Payment, icon: "fa-coins", label: "Vendor Payment", roles: ["admin"], showInMenu: true },
  { path: "/purchase", component: Purchase, icon: "fa-shopping-cart", label: "Purchase", roles: ["admin"], showInMenu: true },
  { path: "/purchase-reports", component: PurchaseOrder, icon: "fa-file-lines", label: "Purchase Reports", roles: ["admin"], showInMenu: true },
  { path: "/manage_cheque", component: Cheque_Management, icon: "fa-credit-card", label: "Cheques", roles: ["admin"], showInMenu: true },
  { path: "/cash_collection", component: Cash_collection, icon: "fa-credit-card", label: "Collection", roles: ["admin"], showInMenu: true },
  { path: "/view-ledgers", component: View_ledgers, icon: "fa-calendar", label: "View Ledgers", roles: ["admin"], showInMenu: true },
  { path: "/admin/journal_voucher", component: AdminJournalVoucher, icon: "fa-receipt", label: "Journal Voucher", roles: ["admin"], showInMenu: true },
  { path: "/admin/payment_voucher", component: AdminPaymentVoucher, icon: "fa-receipt", label: "Payment Voucher", roles: ["admin"], showInMenu: true },
  { path: "/expense_approval", component: AdminExpenseApproval, icon: "fa-coins", label: "Expense Approval", roles: ["admin"], showInMenu: true },
  { path: "/admin/dashboard", component: Dashboard_analytics, icon: "fa-chart-line", label: "Sales Report", roles: ["admin"], showInMenu: true },
  { path: "/financial_report", component: Balancesheet, icon: "fa-book", label: "Financial Report", roles: ["admin"], showInMenu: true },
  { path: "/authorization", component: AdminPanel, icon: "fa-shield-halved", label: "Authoriz-ation", roles: ["admin"], showInMenu: true },
  { path: "/tracking", component: AdminMap, icon: "fa-location-crosshairs", label: "Tracking", roles: ["admin",'team lead'], showInMenu: true },
  { path: "/transfer_customers", component: TransferCustomers, icon: "fa-exchange", label: "Transfer", roles: ["admin"], showInMenu: true },
  { path: "/broadcast", component: Broadcast, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: true },
  { path: "/employees", component: SalaryPayment, icon: "fa-user-tie", label: "Employees", roles: ["admin"], showInMenu: true },
  { path: "/entries", component: Entries, icon: "fa-warehouse", label: "Warehouse Orders", roles: ["admin","stock keeper","supervisor",'team lead',], showInMenu: true },
  { path: "/associate_route", component: Daywiseworking, icon: "fa-route", label: "Daily Route", roles: ["admin","stock keeper","supervisor",'team lead','sales executive'], showInMenu: true },
  { path: "/collection", component: Collection, icon: "fa-coins", label: "Collection", roles: ["admin","supervisor",'team lead','sales executive',"stock keeper"], showInMenu: true },
  { path: "/vehicle", component: VehicleManagement, icon: "fa-gas-pump", label: "Vehicle", roles: ["admin","supervisor"], showInMenu: true },
  { path: "/dashboard", component: Dashboard, icon: "fa-handshake", label: "Follow ups", roles: ["admin","team lead"], showInMenu: true },
  { path: "/stock-verification", component: Stock1, icon: "fa-layer-group", label: "Stock", roles: ["admin","supervisor"], showInMenu: true },
  { path: "/vehicle-Inventory", component: VehicleInventory, icon: "fa-truck", label: "Vehicle Inventory", roles: ["admin","stock keeper","supervisor"], showInMenu: true },

  // ===== Hidden Routes (not in menu) =====
  { path: "/new-order/:id", component: Addretailer, icon: "fa-first-order", label: "New Order", roles: ["sales executive", "supervisor",'team lead', "admin",'stock keeper'], showInMenu: false },
  { path: "/edit/:id", component: Add_customer, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/edit_order/:id", component: Addretailer, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead','stock keeper'], showInMenu: false },
  { path: "/payment/:id", component: Payment, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead',], showInMenu: false },
  { path: "/payment/:id/:orderid/:amt", component: Payment, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead',], showInMenu: false },
  { path: "/visits", component: RetailerVisitPage, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead',], showInMenu: false },
  { path: "/followup/:customerId", component: FollowUpForm, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead',], showInMenu: false },
  { path: "/history/:customerId", component: FollowUpHistory, icon: "fa-tv", label: "Broadcast", roles: ["admin",'sales executive',"supervisor",'team lead',], showInMenu: false },
  { path: "/billing/:type/:id", component: Billing, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/edit_product/:id", component: Add_product, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/transaction/:id/:variant", component: Transaction, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/create_group", component: Create_group, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/create_ledger", component: Create_ledgers, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/follow_ups", component: FollowUpsPage, icon: "fa-tv", label: "Broadcast", roles: ["admin"], showInMenu: false },
  { path: "/customer-profile/:customerId", component: CustomerProfilePage, icon: "fa-route", label: "Customer Profile", roles: ["admin","supervisor",'team lead','sales executive','stock keeper'], showInMenu: false },
  { path: "/staff-profile/:id", component: StaffDetails, icon: "fa-route", label: "Customer Profile", roles: ["admin","supervisor",'team lead','sales executive'], showInMenu: false },
  { path: "/update-profile/:id", component: UpdateProfile, icon: "fa-route", label: "Update Profile", roles: ["admin"], showInMenu: false },
  { path: "/attendance/:id", component: AttendanceModule, icon: "fa-route", label: "Update Profile", roles: ["admin"], showInMenu: false },
  { path: "/transaction", component: CustomerTransaction, icon: "fa-route", label: "Update Profile", roles: ["admin"], showInMenu: false },
  { path: "/vouchers", component: Vouchers, icon: "fa-route", label: "Update Profile", roles: ["admin"], showInMenu: false },
  { path: "/territory-managment", component: TerritoryManagment, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
  { path: "/stock-transfer", component: Stocktransfer, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
  { path: "/outlet-order/:id", component: Retailorder, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
  { path: "/edit-outlet-order/:id", component: Retailorder, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
  { path: "/CA/Inventory", component: Inventory, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
  { path: "/stock-adjustment", component: StockAdjustmentPage, icon: "fa-route", label: "Local Area", roles: ["admin"], showInMenu: false },
];
