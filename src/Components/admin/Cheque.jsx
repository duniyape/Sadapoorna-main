import React, { useEffect, useState } from "react";
import { getDatabase, ref, get, update, push, set, runTransaction } from "firebase/database";
import { Link } from "react-router-dom";
import moment from "moment";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";

const Cheque_Management = () => {
  const [cheques, setcheques] = useState([]);
   const [users, setusers] = useState([]);
   const [filterdcheque, setfilterdcheque] = useState([]);
   const {showLoader,hideLoader}=useLoader()
  const db = getDatabase();

   const fetchcheques = async () => {
      const snapshot = await get(ref(db, "cheque_collection"));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const chequeList = Object.values(data).sort((a, b) => new Date(b.date) - new Date(a.date));
        setcheques(chequeList);
        console.log(chequeList)
      } else {
        setcheques([]);
      }
    };
    const fetchUsers = async () => {
            showLoader()
            try {
              const userRef = ref(db, 'users');
              const snapshot = await get(userRef);
              if (snapshot.exists()) {
                let associates=Object.values(snapshot.val())
                setusers(associates.filter(item=>item.approved===true));
                console.log(associates);
              } else {
                console.log('No users found');
              }
            } catch (error) {
              console.error('Error fetching users:', error);
            }finally{
              hideLoader()
            }
          };

  // Fetch all cheques
  useEffect(() => {
    fetchUsers();
    fetchcheques();
  }, [db]);

  const [filter,setfilter]=useState('') 
  useEffect(()=>{
    let chequescopy=[...cheques]
    if(filter!==''){
      chequescopy=chequescopy.filter(item=>item.status===filter)
    }
    setfilterdcheque(chequescopy)
  } ,[filter,cheques])


const handleStatusChange = async (cheque, newStatus) => {
  // Show confirmation for critical actions
  if (newStatus === "Cleared" || newStatus === "Rejected") {
    const result = await Swal.fire({
      title: `Are you sure?`,
      text: `You are about to mark cheque #${cheque.reference} as ${newStatus}.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: newStatus === "Cleared" ? "#4CAF50" : "#f44336",
      cancelButtonColor: "#9e9e9e",
      confirmButtonText: `Yes, ${newStatus} it!`,
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return; // Exit if user cancels
  }

  try {
    // Optimistically update UI
    setcheques((prev) =>
      prev.map((chq) => (chq.id === cheque.id ? { ...chq, status: newStatus } : chq))
    );

    // 🔥 IMPORTANT: Update the SPECIFIC cheque node, not the whole collection!
    const chequeRef = ref(db, `cheque_collection/${cheque.id}`);
    await update(chequeRef, { status: newStatus });

    let successMessage = `Cheque #${cheque.reference} marked as ${newStatus}.`;

    // Handle ledger creation for Cleared or Rejected
    if (newStatus === "Cleared") {
      const newLedgerRef = push(ref(db, "ledgers"));
      const ledgerData = {
        id: newLedgerRef.key,
        date: new Date().toISOString(),
        dr: [
          {
            ledger: "A1",
            particular: `Cheque - ${cheque.reference} Cleared`,
            amt: Number(cheque.amt),
          },
        ],
        cr: [
          {
            ledger: "A18",
            particular: `Cheque - ${cheque.reference} Cleared`,
            amt: Number(cheque.amt),
          },
        ],
        total_amount: Number(cheque.amt),
      };
      await set(newLedgerRef, ledgerData);
      successMessage += " Ledger entry created.";
    }

    if (newStatus === "Rejected") {
      const newLedgerRef = push(ref(db, "ledgers"));
      const ledgerData = {
        id: newLedgerRef.key,
        date: new Date().toISOString(),
        dr: [
          {
            ledger: "A3",
            particular: `Cheque - ${cheque.reference} Bounced`,
            amt: Number(cheque.amt),
          },
        ],
        cr: [
          {
            ledger: "A18",
            particular: `Cheque - ${cheque.reference} Bounced`,
            amt: Number(cheque.amt),
          },
        ],
        customer_id: cheque.customer_id,
        total_amount: Number(cheque.amt),
      };
      await set(newLedgerRef, ledgerData);
      await runTransaction(ref(db, `customers/${cheque.customer_id}/balance`), (currentBalance) => {
                            return (currentBalance || 0) + Number(cheque.amt);
                          });
      successMessage += " Ledger entry created.";
    }

    // Show success alert
    await Swal.fire({
      title: "Success!",
      text: successMessage,
      icon: "success",
      confirmButtonColor: "#249CA2",
      timer:2000
    });

  } catch (error) {
    // Revert optimistic update on error
    setcheques((prev) =>
      prev.map((chq) => (chq.id === cheque.id ? { ...chq, status: cheque.status } : chq))
    );

    // Show error alert
    await Swal.fire({
      title: "Oops! Something went wrong.",
      text: error.message || "Failed to update cheque status.",
      icon: "error",
      confirmButtonColor: "#f44336",
    });
  }
};

 


  const th = {
    padding: "10px",
    borderBottom: "1px solid #ddd",
    textAlign: "left",
  };

  const td = {
    padding: "10px",
    borderBottom: "1px solid #eee",
    fontSize: "13px",
  };

  return (
    <>
      <Link to="/">
        <div
          style={{
            background: "#249CA2",
            height: 50,
            width: "100%",
            display: "flex",
            alignItems: "center",
            color: "white",
            gap: 10,
            marginBottom: 10,
          }}
        >
          <i className="fa-solid fa-arrow-left" style={{ paddingLeft: 20 }} />
          <label style={{ fontWeight: 700, fontSize: 12 }}>Back</label>
        </div>
      </Link>

      <div
        style={{
          maxWidth: 960,
          fontFamily: "Arial",
          fontSize: 12,
          margin: "auto",
          padding:10
        }}
      >
        <h2 style={{ textAlign: "center" }}>MANAGE CHEQUES</h2>

        <div style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            Status
          </label>
            <select
              name={filter}
              value={filter}
              onChange={(e)=>setfilter(e.target.value)}
              style={{
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">select</option>
             { ['Pending','Cleared','Rejected'].map(item=>(<option key={item} value={item}>{item}</option>))}
            </select>
          </div>
        {/* <div style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            // margin: '10px 0',
            minWidth: '280px',
          }}>
            <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            Associates
          </label>
            <select
              name={filter}
              value={filter}
              onChange={(e)=>setfilter(e.target.value)}
              style={{
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              <option value="">select</option>
              {users.length>0&&users.map(item=>(<option key={item.uid} value={item.uid}>{item.name}</option>))}
            </select>
          </div> */}

                <div
            style={{
                border: "1px solid #ccc",
                borderRadius: "10px",
                overflowX: "auto",
                marginTop: 20,
                marginBottom: 20,
            }}
            > 
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                <tr style={{ background: "#f4f4f4", fontWeight: "bold" }}>
                    <th style={th}>S No</th>
                    <th style={th}>Date</th>
                    <th style={th}>Associate</th>
                    <th style={th}>Cheque No</th>
                    <th style={th}>Chq. Date</th>
                    <th style={th}>Description</th>
                    <th style={th}>Amount</th>
                    <th style={th}>Status</th>
                    <th style={th}>Action</th> {/* Added header for action column */}
                </tr>
                </thead>
                <tbody>
                {filterdcheque.length > 0 ? (
                    filterdcheque.map((item, index) => (
                    <tr
                        key={item.id}
                        style={{ background: index % 2 === 0 ? "#fff" : "#f9f9f9" }}
                    >
                        <td style={td}>{index + 1}</td>
                        <td style={td}>{moment(item.date).format("DD/MM/YYYY")}</td>
                        <td style={td}>{item.name || "-"}</td>
                        <td style={td}>{item.reference}</td>
                        <td style={td}>{moment(item.chq_date).format("DD/MM/YYYY")}</td>
                        <td style={td}>{item.particular}</td>
                        <td style={td}>₹{item.amt}</td>

                        {/* Status Text */}
                        <td style={td}>{item.status}</td>

                        {/* ACTION BUTTONS — based on status */}
                        <td style={td}>
                        {item.status === "Pending" && (
                            <button
                            onClick={() => handleStatusChange(item, "Deposited")}
                            style={{
                                padding: "5px 12px",
                                borderRadius: 5,
                                border: "none",
                                color: "white",
                                background: "#249CA2",
                                cursor: "pointer",
                            }}
                            >
                            Deposit
                            </button>
                        )}

                        {item.status === "Deposited" && (
                            <>
                            <button
                                onClick={() => handleStatusChange(item, "Cleared")}
                                style={{
                                padding: "5px 12px",
                                borderRadius: 5,
                                border: "none",
                                color: "white",
                                background: "#4CAF50",
                                marginRight: 5,
                                cursor: "pointer",
                                }}
                            >
                                Cleared
                            </button>
                            <button
                                onClick={() => handleStatusChange(item, "Rejected")}
                                style={{
                                padding: "5px 12px",
                                borderRadius: 5,
                                border: "none",
                                color: "white",
                                background: "#f44336",
                                cursor: "pointer",
                                }}
                            >
                                Reject
                            </button>
                            </>
                        )}

                        {(item.status === "Cleared" || item.status === "Rejected") && (
                            <button
                            disabled
                            style={{
                                padding: "5px 12px",
                                borderRadius: 5,
                                border: "none",
                                color: "white",
                                background: "#ccc",
                                cursor: "not-allowed",
                            }}
                            >
                            {item.status}
                            </button>
                        )}
                        </td>
                    </tr>
                    ))
                ) : (
                    <tr>
                    <td colSpan="8" style={{ textAlign: "center", padding: 20 }}>
                        No Cheque found.
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
            </div>
      </div>
    </>
  );
};

export default Cheque_Management;
