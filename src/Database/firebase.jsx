import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getDatabase } from "firebase/database";

let firebaseConfig = {};

if (import.meta.env.MODE === "development") {
  firebaseConfig = {
    apiKey: "AIzaSyAfdV_1CRxtVC7GHAY7mHYYmD84nqNF9SI",
    authDomain: "testing-4e80d.firebaseapp.com",
    databaseURL: "https://testing-4e80d-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "testing-4e80d",
    storageBucket: "testing-4e80d.firebasestorage.app",
    messagingSenderId: "919198945236",
    appId: "1:919198945236:web:e3e447cfd48c0d131e9041",
    measurementId: "G-6VZP4VGJHC"
  };
  // firebaseConfig = {
  //   apiKey: "AIzaSyCVYzWXY5nff3opzW3AQpkl0Ify059YDog",
  //   authDomain: "sadapoorna-8b5ef.firebaseapp.com",
  //   databaseURL: "https://sadapoorna-8b5ef-default-rtdb.asia-southeast1.firebasedatabase.app",
  //   projectId: "sadapoorna-8b5ef",
  //   storageBucket: "sadapoorna-8b5ef.firebasestorage.app",
  //   messagingSenderId: "472367831136",
  //   appId: "1:472367831136:web:9562492b3d4737e0978b05",
  //   measurementId: "G-EW83E1TGLX"  
  // };
  
} else {
  firebaseConfig = {
    apiKey: "AIzaSyCVYzWXY5nff3opzW3AQpkl0Ify059YDog",
    authDomain: "sadapoorna-8b5ef.firebaseapp.com",
    databaseURL: "https://sadapoorna-8b5ef-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "sadapoorna-8b5ef",
    storageBucket: "sadapoorna-8b5ef.firebasestorage.app",
    messagingSenderId: "472367831136",
    appId: "1:472367831136:web:9562492b3d4737e0978b05",
    measurementId: "G-EW83E1TGLX"  };
}


// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const database = getDatabase(app);

export { auth, provider, database };