// src/components/AdminPanel.js
import React, { useEffect, useState } from 'react';
import { ref, onValue, update, get } from 'firebase/database';
import { database } from '../Database/firebase';
import Swal from 'sweetalert2';

const AdminPanel = () => {
  const [users, setUsers] = useState([]);

  const getusers=()=>{
    const usersRef = ref(database, 'users');
    const snapshot = get(usersRef);
    if (!snapshot) return;
    snapshot.then((snapshot) => {
      const data = snapshot.val();
      if (data) {
        const loadedUsers = Object.entries(data).map(([id, user]) => ({
          uid: id,
          ...user,
        }));
        console.log(loadedUsers)
        setUsers(loadedUsers);
      }
    });
  }

  useEffect(() => {
    getusers()
  }, []);

  const toggleSwitch = async(uid,toggle) => {
    const userRef = ref(database, `users/${uid}`);
    await update(userRef, { approved: !toggle });
    Swal.fire({
              title: "Updated!",
              text: "Status Updated successfully!",
              icon: "success",
              timer:1000,
              showConfirmButton: false
            });
            getusers()
  };  
  const toggleSwitch1 = async(uid,toggle) => {
    const userRef = ref(database, `users/${uid}`);
    await update(userRef, { status: !toggle });
    Swal.fire({
              title: "Updated!",
              text: "Updated successfully!",
              icon: "success",
              timer:1000,
              showConfirmButton: false  
            });
            getusers()
  };  

 

  return (
    <div style={styles.container}>
       <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>AUTHORIZATION</h2>
       <div style={{overflow:"auto"}}>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
  <thead>
    <tr>
      <th style={styles.th}>Name</th>
      <th style={styles.th}>Email</th>
      <th style={styles.th}>Display</th>
      <th style={styles.th}>Access</th>
    </tr>
  </thead>
  <tbody>
    {users.map((user) => (
      <tr key={user.uid} style={styles.tr}>
        <td style={styles.td}>{user.name}</td>
        <td style={styles.td}>{user.email}</td>
        <td style={styles.td}>
          <div style={{ display: 'flex', alignItems: 'center',justifyContent:'center' }}>
            <div
              className={`switch ${user.approved ? 'on' : ''}`}
              onClick={() => toggleSwitch(user.uid, user.approved)}
              style={{ marginRight: 10 }}
            >
              <div className="slider"></div>
            </div>
          </div>
        </td>
        <td style={styles.td}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div
              className={`switch ${user.status ? 'on' : ''}`}
              onClick={() => toggleSwitch1(user.uid, user.status)}
              style={{ marginRight: 10 }}
            >
              <div className="slider"></div>

            </div>
            <span>{user.status ? 'Approved' : 'Pending'}</span>
          </div>
        </td>
      </tr>
    ))}
  </tbody>
</table>
</div>
    </div>
  );
};

export default AdminPanel;
 const styles = {
    container: { padding: '20px', fontFamily: 'Arial' },
    card: {
      border: '1px solid #ddd',
      padding: '15px',
      marginBottom: '10px',
      borderRadius: '8px',
      background: '#f9f9f9',
    },
    button: {
      padding: '8px 16px',
      border: 'none',
      background: '#28a745',
      color: 'white',
      borderRadius: '4px',
      cursor: 'pointer',
    },
    th: {
    border: '1px solid #ddd',
    padding: '8px',
    textAlign: 'left',
    backgroundColor: '#f2f2f2'
  },
  td: {
    border: '1px solid #ddd',
    padding: '8px'
  },
  tr: {
    borderBottom: '1px solid #ccc'
  }
  };
