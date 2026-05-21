import React, { useState, useEffect } from "react";

const Denomination = ({ onTotalChange }) => {
  const denominations = [
    { label: "₹ 2000", value: 2000 },
    { label: "₹ 500", value: 500 },
    { label: "₹ 200", value: 200 },
    { label: "₹ 100", value: 100 },
    { label: "₹ 50", value: 50 },
    { label: "₹ 20", value: 20 },
    { label: "₹ 10", value: 10 },
    { label: "₹ 5", value: 5 },
    { label: "₹ 2", value: 2 },
    { label: "₹ 1", value: 1 },
  ];

  const [counts, setCounts] = useState({});

  const handleChange = (value, count) => {
    setCounts((prev) => ({ ...prev, [value]: Number(count) || 0 }));
  };

  const totalNotes = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalAmount = Object.entries(counts).reduce(
    (a, [deno, count]) => a + deno * count,
    0
  );

  // Send totals to parent whenever they change
  useEffect(() => {
    if (onTotalChange) {
      onTotalChange({ totalNotes, totalAmount,counts});
    }
  }, [ totalAmount]); 

  return (
    <div style={{ fontFamily: "Arial" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
        }}
      >
        <thead>
          <tr style={{ background: "#000", color: "#fff" }}>
            <th style={{padding:5}}>Currency</th>
            <th>Count</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {denominations.map((deno) => (
            <tr key={deno.value}>
              <td>{deno.label}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  value={counts[deno.value] || ""}
                  onChange={(e) => handleChange(deno.value, e.target.value)}
                  style={{
                    width: "60px",
                    padding: "3px",
                    margin: "2px 0",
                    textAlign: "center",
                    border: "1px solid #ccc",
                  }}
                />
              </td>
              <td>
                ₹{" "}
                {((counts[deno.value] || 0) * deno.value).toLocaleString(
                  "en-IN"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
       <h3>Total Notes / Coins : {totalNotes}</h3>
      <h3>Total Amount : ₹ {totalAmount.toLocaleString("en-IN")}/-</h3>
    </div>
  );
};

export default Denomination;
