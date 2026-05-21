// FollowUpsPage.jsx
import React from "react";

const followUpsData = [
  {
    phone: "6232970119",
    id: "-OVHM99Ec3YN-PzX4aSL",
    associateId: "9aI4jdZ2kdUwJdqx1F5kbgVR9N33",
    createdAt: 1752654717733,
    date: "2025-07-16",
    notes: "Abhi rakhe h nhi chahiye",
    status: "Interested",
  },
  {
    phone: "6261326369",
    id: "followup2",
    associateId: "unknown",
    createdAt: Date.now(),
    date: "2025-07-18",
    notes: "Pending response",
    status: "Pending",
  },
];

const FollowUpsPage = () => {
  const containerStyle = {
    padding: "20px",
    backgroundColor: "#f9f9f9",
    minHeight: "100vh",
    fontFamily: "Arial, sans-serif",
  };

  const titleStyle = {
    fontSize: "24px",
    fontWeight: "bold",
    marginBottom: "20px",
  };

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "16px",
  };

  const cardStyle = {
    backgroundColor: "#fff",
    border: "1px solid #ddd",
    borderRadius: "12px",
    padding: "16px",
    boxShadow: "0 2px 5px rgba(0, 0, 0, 0.05)",
  };

  const badgeStyle = {
    display: "inline-block",
    marginLeft: "8px",
    padding: "2px 8px",
    borderRadius: "8px",
    fontSize: "12px",
    fontWeight: "bold",
  };

  const getStatusStyle = (status) => {
    if (status === "Interested") {
      return {
        ...badgeStyle,
        backgroundColor: "#d4f4dd",
        color: "#2e7d32",
      };
    } else {
      return {
        ...badgeStyle,
        backgroundColor: "#fff8d0",
        color: "#a67c00",
      };
    }
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Admin: Follow-ups</h1>
      <div style={gridStyle}>
        {followUpsData.map((followup, index) => (
          <div key={followup.id || index} style={cardStyle}>
            <p><strong>Phone:</strong> {followup.phone}</p>
            <p><strong>Date:</strong> {followup.date}</p>
            <p><strong>Notes:</strong> {followup.notes}</p>
            <p>
              <strong>Status:</strong>
              <span style={getStatusStyle(followup.status)}>{followup.status}</span>
            </p>
            <p><strong>Associate ID:</strong> {followup.associateId}</p>
            <p><strong>Created At:</strong> {new Date(followup.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FollowUpsPage;
