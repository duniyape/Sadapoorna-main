import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { routesConfig } from "../../app/routesConfig";
const ADMIN_UIDS = import.meta.env.VITE_ADMIN_UIDS.split(",");


const HomePage = ({user,role}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);


 const menuItems = routesConfig.filter(route=>route.showInMenu).filter(route =>
    route.roles.includes(role)
  );

  // useEffect(() => {
  //  try {
  //  const orderref=ref(database,'retailers')
  //  get(orderref).then(data=>{
  //   const record=Object.values(data.val()).filter(item=>item.discount&&Number(item.discount)!==0)
  //   console.log(record.length,record)
  //  })
  //  } catch (error) {
  //   console.error(error)
  //  }
  // }, []);

  return (
    <div style={styles.container}>
      {/* Header with Logo */}
      <header style={styles.header}>
        <img src='/logo.png' alt="Sadapoorna Traders Logo" style={styles.logo} />
        <p style={styles.subtitle}>
          Trusted partner in rice, grains, and essential commodities.
        </p>
      </header>

      {/* Navigation Cards Grid */}
      <section
        style={{
          ...styles.grid,
          gridTemplateColumns: isMobile ? "1fr 1fr 1fr" : "1fr 1fr 1fr 1fr 1fr",
        }}
      >
         {menuItems.map((item) => (
        <Link key={item.path} to={item.path} style={styles.card}>
          <i className={`fa ${item.icon}`} style={styles.icon}></i>
          <span style={styles.label}>{item.label}</span>
        </Link>
      ))}
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>
            &copy; {new Date().getFullYear()} Sadapoorna Traders. All rights reserved.
        </p>
        <p>
            Managed By - <a style={{textDecoration:'underline'}} href="https://duniyape.in" target="_blank">Duniyape Technologies</a>
        </p>
      </footer>
    </div>
  );
};


const styles = {
  container: {
    padding: 15,
    fontFamily: "sans-serif",
    maxWidth: 1100,
    margin: "auto",
    fontSize: 14,
  },
  header: {
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    height: 70,
    marginBottom: 10,
  },
  title: {
    color: "#ef0000",
    fontSize: "2rem",
    margin: 0,
  },
  subtitle: {
    fontSize: "1rem",
    color: "#555",
    marginTop: 5,
  },
  grid: {
    display: "grid",
    gap: 15,
    justifyContent: "center",
  },
  card: {
    background: "#fff",
    border: "1px solid #ddd",
    borderRadius: 10,
    padding: "20px 10px",
    textAlign: "center",
    textDecoration: "none",
    color: "#333",
    boxShadow: "0 1px 6px rgba(0,0,0,0.1)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    fontSize: 14,
    transition: "transform 0.2s",
  },
  icon: {
    fontSize: 25,
    marginBottom: 10,
    color: "#ef0000",
  },
  label: {
    marginTop: 4,
    fontWeight: "bold",
    textTransform: "capitalize",
  
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    marginTop: 50,
    color: "#999",
  },
};

export default HomePage;

import { getDatabase, ref, get, update } from "firebase/database";
import { database } from "../../Database/firebase";

const db = getDatabase();

const updateStockMovementUnitCosts = async () => {
  try {
    const [movSnap, batchSnap] = await Promise.all([
      get(ref(db, "stock_movements")),
      get(ref(db, "stock_batches")),
    ]);

    if (!movSnap.exists() || !batchSnap.exists()) {
      console.log("❌ Missing data: one of the collections is empty");
      return;
    }

    const movements = movSnap.val();
    const batchesGrouped = batchSnap.val();

    // 🔹 Flatten stock_batches into one list
    const allBatches = Object.values(batchesGrouped)
      .map((group) => Object.values(group))
      .flat();

      console.log("Total batches loaded:", allBatches.length,Object.keys(batchesGrouped).length);
    const updates = {};
    const unmatchedMovements = [];

    Object.keys(movements).forEach((movId) => {
      const mov = movements[movId];

      const matchedBatch = allBatches.find(
        (b) =>
          b.productId === mov.product_id 
      );
      // console.log("Matched Batch for Movement", movId, matchedBatch);
      if (matchedBatch) {
        const unitCost = parseFloat(matchedBatch.unitCost);
        updates[`stock_movements/${movId}/unitCost`] = unitCost;
      }else{
        unmatchedMovements.push(mov.product_id);
      }
    });
    console.log("Prepared updates for stock movements:",Object.keys(movements).length,Object.keys(updates).length,new Set(unmatchedMovements));

    if (Object.keys(updates).length > 0) {
      await update(ref(db), updates);
      console.log(
        `✅ Updated ${Object.keys(updates).length} stock movements with unit costs.`
      );
    } else {
      console.log("⚠️ No matching batches found for stock movements.");
    }
  } catch (error) {
    console.error("❌ Error updating stock movement unit costs:", error);
  }
};

const removeLedgersFromAllVouchers = async (LedgerToRemove,type) => {
   const vouchersRef = ref(db, "ledgers");
  const snapshot = await get(vouchersRef);

  if (!snapshot.exists()) {
    console.error("No vouchers found!");
    return;
  }

  const vouchers = snapshot.val();
  const updates = {}; // Prepare bulk updates

  for (const voucherId of Object.keys(vouchers)) {
    const voucher = vouchers[voucherId];
    // Filter CR and DR
    const filteredCr = Object.values(voucher[type] || {}).filter(e => e.ledger !== LedgerToRemove);
    const newCr = Object.fromEntries(filteredCr.map((e, i) => [i, e]));

    // Prepare update paths
    updates[`${voucherId}/${type}`] = newCr;
    // updates[`${voucherId}/dr`] = newDr;
  }
  console.log(`Prepared updates for ${Object.keys(updates).length} vouchers.`);
  // Single bulk update
  await update(vouchersRef, updates);

  console.log(`Bulk update completed:`);
};

const updateStockMovementInvoiceNo = async () => {
  try {
    const [movSnap, orderSnap] = await Promise.all([
      get(ref(db, "stock_movements")),
      get(ref(db, "retailers")),
    ]);

    if (!movSnap.exists() || !orderSnap.exists()) {
      console.log("❌ Missing data: stock movements or orders are empty");
      return;
    }

    const movements = movSnap.val();
    const orders = orderSnap.val();

    const updates = {};

    Object.keys(movements).forEach((movId) => {
      const mov = movements[movId];
      if(new Date(mov.timestamp)>new Date('2025-10-15')) return; //only before june 2024
      const invoiceId = mov.invoice_id;

      if (orders[invoiceId]) {
        const order = orders[invoiceId];
        updates[`stock_movements/${movId}/InvoiceNo`] = order.invoiceNo || "";
      }else{
        updates[`stock_movements/${movId}/InvoiceNo`] = mov.invoice_id || "";
      }
    });
    console.log("Prepared updates for stock movements:",Object.keys(movements).length,Object.keys(updates).length,updates);

    if (Object.keys(updates).length > 0) {
      await update(ref(db), updates);
      console.log(`✅ Updated ${Object.keys(updates).length} stock movements with InvoiceNo`);
    } else {
      console.log("⚠️ No matching orders found for stock movements");
    }
  } catch (error) {
    console.error("❌ Error updating stock movements:", error);
  }
};

const updateAllUsersEmpID = async () => {
  try {
    const db = getDatabase();
    const usersRef = ref(db, "users");

    const snapshot = await get(usersRef);
    if (!snapshot.exists()) {
      console.log("No users found.");
      return;
    }

    const users = snapshot.val();
    let counter = 1; // Start from SP001

    const updates = {};
    Object.keys(users).forEach((userId) => {
    counter++;
    let empID = `SADA${String(counter).padStart(3, "0")}`; // SP002, SP003...
    updates[`${userId}/empID`] = empID;
    updates[`${userId}/doj`] = new Date().toISOString();
    });
    await update(usersRef, updates);
    console.log("All users emp_ID updated successfully.");
  } catch (error) {
    console.error("Error updating users:", error);
  }
};



export const normalizeRetailerDates = async () => {
  try {
    const retailersRef = ref(db, "retailers");
    const snapshot = await get(retailersRef);

    if (!snapshot.exists()) {
      console.log("No retailers found.");
      return;
    }

    const retailers = snapshot.val();

    const updates = {};
    let counter = 0;
    let Invalid = []  
    Object.keys(retailers).forEach((key) => {
      const retailer = retailers[key];
      const parsedDate = new Date(retailer.date);
          if (retailer.date) {
        let billingdate = new Date(retailer.billingdate||retailer.date); 
        // If invalid date, skip
        if (!isNaN(parsedDate)) {
          updates[`${key}/date`] = parsedDate.toISOString();
          updates[`${key}/billingdate`] = billingdate.toISOString();
        } else {
          counter++;  
          Invalid.push(retailer);  
        }
      }
    });

    if (Object.keys(updates).length > 0) {
      await update(ref(db, "retailers"), updates);
      console.log("Dates normalized successfully!", Object.keys(updates).length, "records updated.", counter, "invalid dates skipped.",Invalid  );
    } else {
      console.log("No dates needed normalization.");
    }
  } catch (error) {
    console.error("Error normalizing dates:", error);
  }
};



