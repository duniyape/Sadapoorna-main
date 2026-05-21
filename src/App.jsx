import React ,{ useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, database } from './Database/firebase'
import './App.css'
import Login from './Components/Login';
import Waiting from './Components/Waiting';
import { get, onChildChanged, onValue, ref } from 'firebase/database';
import Navbar from './Components/Navbar';
import Cookies from 'js-cookie';
import Sidebar from './Components/Sidebar';
import BillDownload from './Components/customers/BillDownload';
import NotFound from './Components/Pages/NotFound';
import { ToastContainer } from 'react-toastify';
import HomePage from './Components/Pages/Home';
import Tracking from './Components/operations/Tracking';
import { routesConfig } from './app/routesConfig';
import AdminHomePage from './Components/Pages/AdminHomePage';
import logo from './assets/logo.png'
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");
function App() {
  const [user, setUser] = useState(null);
  const [role, setrole] = useState("sales executive");
  const [username, setusername] = useState(null);
  const [approved, setApproved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
   useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const snapshot = await get(ref(database, 'users/' + currentUser.uid));
        if (snapshot.exists()) {
          setApproved(snapshot.val().status === true);
          setUser(snapshot.val().uid);
          setusername(snapshot.val().name);
          setrole(snapshot.val().role||"sales executive");
          console.log(snapshot.val())
          Cookies.set('user', snapshot.val().uid, { path: '/' });
        }
      }else{
        setUser(null)
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  //  useEffect(() => {
  //   if ("Notification" in window) {
  //   Notification.requestPermission().then(permission => {
  //     if (permission === "granted") {
  //     } 
  //     else if (permission === "denied") {
  //       alert("Notifications are blocked. Please enable them in your browser settings.");
  //     } 
  //     else {
  //       console.log("Notifications permission dismissed.");
  //     }
  //   });
  // }

  // }, []);

  useEffect(() => {
    if (!ADMIN_UIDS.includes(user)) return;
      const notifyref = ref(database, "notifications");
    // Listen for updates on existing orders
    const unsubscribe = onChildChanged(notifyref, (snapshot) => {
      const updatednotify = snapshot.val();
      console.log("Order updated:", updatednotify);
      notifyAdmin(updatednotify);
    });
    console.log("Listening for notifications...");
    return () => unsubscribe();
  }, []);

   const styles = {
    appLayout: {
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow:'auto',
      margin: 0,
    },
    navbar: {
      height: '60px',
      backgroundColor: '#2c3e50',
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px',
      position: 'fixed',
      width: '100%',
      top: 0,
      zIndex: 1000,
    },
    mainContainer: {
      display: 'flex',
      marginTop: '8px',
      flex: 1,
    },
    sidebar: {
      width: '220px',
      backgroundColor: '#34495e',
      color: '#fff',
      height: 'calc(100vh - 60px)',
      position: 'sticky',
      top: '60px',
      left: 0,
      paddingTop: '20px',
      overflowY: 'auto',
      display:isMobile?"none":'block'
    },
    content: {
      // marginLeft: '260px',
      // padding: '20px',
      flex: 1,
      // height: 'calc(100vh -60px)',
      overflowY: 'auto',
      position: 'relative',
    },
  };

const DynamicRoutes = () => {
  return (
    <Routes>
      {/* Publicly accessible */}
      <Route path="/bill/:id" element={<BillDownload />} />
      {/* <Route path="/waiting" element={<Waiting />} /> */}

      {/* Private Routes */}
      {!user ? (
        <Route path="*" element={<Login />} />
      ) : !approved ? (
        <Route path="*" element={<Waiting />} />
      ) : (
        <>
          {/* <Route path="/" element={<HomePage user={user} role={role} />} /> */}
          <Route path="/" element={role==='admin'?<AdminHomePage user={user} role={role} />:<HomePage user={user} role={role} />} />
          {routesConfig.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                route.roles.includes(role) ? (
                  <route.component user={user} name={username} role={role} />
                ) : (
                  <NotFound />
                )
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </>
      )}
    </Routes>
  );
};


  
  if (loading) return(
 <div 
    className="fixed inset-0 z-40 flex items-center justify-center p-4"
    style={{
      // Applying the specific theme gradient
      background: 'linear-gradient(to right, #f4eec7ff, white, #f4f8c7ff)'
    }}
  >
    
    <div className="flex flex-col items-center p-10 rounded-xl max-w-sm w-full">
      
      {/* 2. Logo Integration */}
      <img 
        src={logo} // **ASSUMES your logo file is named this**
        alt="Sadapoorna Traders Logo"
        className="w-auto mb-8" // Adjust size as needed
      />

      {/* 3. Branded Spinner (Subtle Indigo) */}
      <div className="relative flex items-center justify-center">
        {/* Outer Ring (Subtle, professional indigo) */}
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
      
      {/* 4. Loading Message (Dark text for readability) */}
      <p className="mt-8 text-xl text-gray-800 font-semibold tracking-wide">
        Verifying Credentials...
      </p>
      <p className="mt-2 text-sm text-gray-600">
        Securing your session. Please wait.
      </p>
    </div>
  </div>
  )

  return (
   <Router>
      <div style={styles.appLayout}>
        <div >
          <Navbar user={user} approval={approved} />
        </div>
         <ToastContainer/>
          <div className='w-full text-[40px]'>asfd</div>
        <div style={styles.mainContainer}>
          {(approved&&user)&&<div style={styles.sidebar}>
            <Sidebar user={user} />
          </div>}
          <div style={styles.content}>
            
            {user&&<Tracking userId={user} />}
            <DynamicRoutes />
          </div>
        </div>
      </div>
    </Router>
  );

}

export default App;

// Notification helper
function notifyAdmin(notify) {
  if (Notification.permission === "granted") {
    if (document.hidden) {
      const notification=new Notification("Bill Request", { body: notify.message||"unknown", tag: Date.now() });
      notification.onclick = () => {
        window.open(`/billing/sale/${notify.orderId}`, "_blank")
        notification.close();
      };
    } else {
      const toast = document.createElement("div");
      toast.innerText = notify.message||"unknown";
      toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #333;
        color: #fff;  
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 1000;
      `;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 5000);
    }
  } else {
    Notification.requestPermission();
  }
}

 