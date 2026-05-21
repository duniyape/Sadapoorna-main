import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { database } from "../../Database/firebase";
import { get, push, ref, set } from "firebase/database";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";
import moment from "moment";

const ExpenseReimbursement = ({user}) => {
  const [formData, setFormData] = useState({
    date: '',
    category: '',
    amount: '',
    description: ''
  });
  const [list, setList] = useState([]);
  const {showLoader, hideLoader } = useLoader();

  const categoryOptions = ['Travel', 'Food', 'Accommodation', 'Other'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

   useEffect(() => {
      const fetchExpenses = async () => {
        const snapshot = await get(ref(database, "expenses"));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const expenseList = Object.values(data).sort((a, b) => new Date(b.date) - new Date(a.date));
          setList(expenseList.filter(item=>item.user_id===user));
        } else {
          setList([]);
        }
      };
  
      fetchExpenses();
    }, [database]);
  

  const handleSubmit = async(e) => {
    showLoader()
    e.preventDefault();
    try {
    const newRef = push(ref(database, "expenses"));
    console.log(user)
    const userref=ref(database, `users/${user}`)
    const user_data=await get(userref)
    console.log(user_data.val())
    const data = {
        id: newRef.key,
        ...formData,
        date: new Date().toISOString(),
        status: "Pending", // For admin to approve
        user_id: user, // if user is logged in
        name: user_data.val().name
    };
    console.log(data)
    await set(newRef, data);
     Swal.fire({
              title: "Successful",
              text: 'Expense Reimbursement Applied!',
              icon: "success"
            });
    setList(prev => [...prev, data]);
    setFormData({ date: '', category: '', amount: '', description: '' });
     } catch (error) {
       console.log('error') 
    }finally{
        hideLoader()
    }
  };

  return (
    <>
      <Link to="/">
        <div style={{
          background: '#249CA2',
          height: 50,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          color: 'white',
          gap: 10,
          marginBottom: 10
        }}>
          <i style={{ paddingLeft: 20 }} className="fa-solid fa-arrow-left"></i>
          <label style={{ fontWeight: 700, fontSize: 12, color: 'white' }}>Back</label>
        </div>
      </Link>

      <div style={{ maxWidth: 960, fontFamily: "Arial", fontSize: 12, margin: 'auto' }}>
        <h2 style={{ textAlign: "center" }}>EXPENSE CLAIM</h2>

        <form onSubmit={handleSubmit} style={{
          fontSize: 14,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          borderRadius: 5,
          margin: "10px 0"
        }}>
          {[
            { label: 'Date', name: 'date', type: 'date' },
            {
              label: 'Category', name: 'category', options: categoryOptions.map(opt => ({
                id: opt,
                label: opt
              }))
            },
            { label: 'Amount (₹)', name: 'amount', type: 'number' },
          ].map((field, idx) => (
            <div key={idx} style={{
              flex: '1 1 45%',
              display: 'flex',
              flexDirection: 'column',
              margin: '10px',
              minWidth: '280px',
            }}>
              <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>{field.label}</label>
              {field.options ? (
                <select
                  required
                  name={field.name}
                  value={formData[field.name]}
                  onChange={handleChange}
                  style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                  }}
                >
                  <option value={''}>select</option>
                  {field.options.map(item => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  type={field.type || 'text'}
                  name={field.name}
                  value={formData[field.name]}
                  onChange={handleChange}
                  style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                  }}
                />
              )}
            </div>
          ))}

          <div style={{
            flex: '1 1 100%',
            display: 'flex',
            flexDirection: 'column',
            margin: '10px',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>Description</label>
            <textarea
              required
              name="description"
              value={formData.description}
              onChange={handleChange}
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                resize: 'vertical',
                minHeight: 60
              }}
            />
          </div>

          <div style={{ width: '100%', textAlign: 'center', display: 'grid', placeItems: 'center' }}>
            <button
              type="submit"
              style={{
                backgroundColor: '#249CA2',
                color: 'white',
                padding: '8px 30px',
                fontSize: '14px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              SUBMIT
            </button>
          </div>
        </form>

        {/* Expense Table */}
        <div style={{ border: "1px solid #ccc", borderRadius: "10px", overflow: "auto", marginTop: 20,marginBottom:20 }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f4f4f4", fontWeight: "bold" }}>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>S No</th>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Date</th>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Category</th>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Amount</th>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Description</th>
                <th style={{ padding: "10px", borderBottom: "1px solid #ddd", textAlign: "left" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.length > 0 ? (
                list.map((item, index) => (
                  <tr key={index} style={{ background: index % 2 === 0 ? "#fff" : "#f9f9f9" }}>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{index + 1}</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{moment(item.date).format("DD/MM/YYYY")}</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.category}</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>₹{item.amount}</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.description}</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" style={{ padding: "10px", textAlign: "center" }}>No Expenses Found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default ExpenseReimbursement;
