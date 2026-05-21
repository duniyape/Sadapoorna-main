import React, { useEffect } from 'react'
import { signInWithPopup, signInWithRedirect, onAuthStateChanged} from "firebase/auth";
import { auth, database ,provider } from '../Database/firebase';
import { get, ref, set } from 'firebase/database';
import { useNavigate } from 'react-router-dom';

const Login = () => {
   const navigate=useNavigate()
    const handleGoogleLogin = async () => {
        try {
          const result = await signInWithPopup(auth, provider);
          const user = result.user;
          const userRef = ref(database, `users/${user.uid}`);
          const snapshot = await get(userRef);
      
          if (!snapshot.exists()) {
            // Only write user info if it's not already there
            await set(userRef, {
              name: user.displayName,
              email: user.email,
              approved: false,
              uid:userRef.key,
              created_at: new Date().toISOString()
            });
            navigate('/')
            console.log("New user saved to DB");
          } else {
            console.log("User already exists, skipping write");
            navigate('/')
          }
        } catch (error) {
          console.error("Google Sign-In Error:", error);
        }
      };
      
    
      const styles = {
        container: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: '20px',
          fontFamily: 'sans-serif',
          backgroundColor: '#f9f9f9',
        },
        logo: {
          maxWidth: '250px',
          marginBottom: '20px',
        },
        card: {
          width: '100%',
          maxWidth: '400px',
          backgroundColor: '#fff',
          padding: '30px',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          textAlign: 'center',
        },
        title: {
          fontSize: '1.5rem',
          marginBottom: '20px',
        },
        button: {
          backgroundColor: '#4285F4',
          color: '#fff',
          border: 'none',
          padding: '12px 20px',
          borderRadius: '5px',
          cursor: 'pointer',
          fontSize: '1rem',
          marginTop: '20px',
          width: '100%',
        },
        '@media (max-width: 600px)': {
          card: {
            padding: '20px',
          },
          title: {
            fontSize: '1.2rem',
          },
        },
      };
    
      return (
        <div style={styles.container}>
          <img
            src="logo.png"
            alt="Sadapoorna Traders"
            style={styles.logo}
          />
          <div style={styles.card}>
            <div style={styles.title}>Welcome to Sadapoorna Traders</div>
            <button style={styles.button} onClick={handleGoogleLogin}>
              Sign in with Google
            </button>
          </div>
        </div>
      );
    };
    

export default Login