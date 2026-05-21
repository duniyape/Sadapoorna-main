// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCmg_kZLBd4-n2pIJRn1EfHYt0pRJsJwO8",
  authDomain: "medi-cruze.firebaseapp.com",
  projectId: "medi-cruze",
  storageBucket: "medi-cruze.firebasestorage.app",
  messagingSenderId: "85406005345",
  appId: "1:85406005345:web:56d2dad551f76f11d49220",
  measurementId: "G-96WDFHV0NG",
  databaseURL: "https://medi-cruze-default-rtdb.firebaseio.com/"
};

// Initialize Firebase
// const app = initializeApp(firebaseConfig);
// const storage = getStorage(app);

// export { storage };

export const app = initializeApp(firebaseConfig);




