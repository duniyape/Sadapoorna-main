import React, { useState } from "react";
import { getDatabase, ref, update,onValue,get,set } from "firebase/database";
import { useEffect } from "react";

const initialRetailers = [
  { id: "r1", name: "Anand Traders", contact: "9876543210", lastVisit: "2025-06-10", notes: "Interested in discount", followUp: true },
  { id: "r2", name: "Suresh Mart", contact: "9876500000", lastVisit: "2025-06-15", notes: "Asked to call back next week", followUp: false },
  { id: "r3", name: "Bharat Kirana", contact: "9999900000", lastVisit: "2025-06-12", notes: "", followUp: true },
];
const db=getDatabase()

export default function RetailerVisitPage({user}) {
  const [retailers, setRetailers] = useState(initialRetailers);

  const toggleFollowUp = (retailer) => {
    const id=retailer.id
    setRetailers((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, followUp: !r.followUp } : r
      )
    );
    addRetailerVisit(retailer)
  };

  const handleNoteChange = (id, value) => {
    setRetailers((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, notes: value } : r
      )
    );
  };

  const saveCustomer = async (userData) => {
  const {
    contact,
    owner,
    shop,
    address,
    state,
    Location,
    associate,
    date
  } = userData;

  if (!contact) return;

  const customerRef = ref(db, `customers/${contact}`);

  try {
    const snapshot = await get(customerRef);
    if (!snapshot.exists()) {
      await set(customerRef, {
        owner: owner?.trim(),
        shop: shop?.trim(),
        address,
        contact,
        state,
        location: Location || null,
        createdBy: associate,
        createdAt: date
      });
      console.log(`✅ Customer ${contact} saved.`);
    } else {
      console.log(`⚠️ Customer ${contact} already exists.`);
    }
  } catch (err) {
    console.error("❌ Error saving customer:", err);
  }
};

   const getlistdata = async () => {
    
    const usersRef = ref(db, "customers");
    // Fetch all users
    onValue(usersRef, async (snapshot) => {
    const usersData = Object.values(snapshot.val());
    // setusers(uniqueContacts);
    // uniqueContacts.forEach(user => {
    //   saveCustomer(user);
    // });
    console.log(usersData)
    });
  }

  useEffect(() => {
    getlistdata();
  }, [])

  

  const addRetailerVisit = async (retailer) => {
  const db = getDatabase();
  // const visitRef = ref(db, `retailer_visits/${retailer.id}/${date}`);
  // const visitData = {
  //   ...retailer,
  //   notes,
  //   visited_by: user,
  //   follow_up: followUp,
  // };

  // await update(visitRef, visitData);
};

  return (
    <div style={{ maxWidth: 800, margin: "20px auto", padding: 20 }}>
      <h2>Retailer Visit Tracker</h2>
      {retailers.map((retailer) => (
        <div
          key={retailer.id}
          style={{
            border: "1px solid #ccc",
            borderRadius: 10,
            padding: 15,
            marginBottom: 15,
            background: retailer.followUp ? "#fff3f3" : "#f9f9f9",
          }}
        >
          <h3 style={{ marginBottom: 5 }}>{retailer.name}</h3>
          <p>📞 Contact: {retailer.contact}</p>
          <p>📅 Last Visit: {retailer.lastVisit}</p>
          <textarea
            style={{ width: "100%", padding: 8, marginBottom: 8 }}
            placeholder="Visit notes..."
            value={retailer.notes}
            onChange={(e) => handleNoteChange(retailer.id, e.target.value)}
          />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <button
              onClick={() => toggleFollowUp(retailer)}
              style={{
                background: retailer.followUp ? "#dc3545" : "#198754",
                color: "white",
                border: "none",
                padding: "6px 12px",
                borderRadius: 4,
                cursor: "pointer",
              }}
            >
              {retailer.followUp ? "Clear Follow-up" : "Mark for Follow-up"}
            </button>
            <small style={{ color: "#777" }}>
              {retailer.followUp ? "🔁 Needs revisit" : "✅ Up-to-date"}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}
