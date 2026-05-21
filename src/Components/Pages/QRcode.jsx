import React from 'react'

const QRcode = () => {
 return (
  <div 
    style={{
      textAlign: "center", 
      marginTop: 30, 
      padding: "0 20px"  // adds horizontal padding on small screens
    }}
  >
    <img 
      src="/QR.jpg" 
      alt="Payment QR Code" 
      style={{ 
        maxWidth: 350, 
        width: "100%", 
        borderRadius: 10,
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
      }} 
    />
    <p style={{ marginTop: 10, fontSize: "1rem" }}>
      <strong>Scan this QR code to make payment</strong>
    </p>
  </div>
)
}

export default QRcode