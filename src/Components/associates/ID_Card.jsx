import React, { useRef, useState } from "react";
import { QrCode, Download } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const App = ({data,onChildClick}) => {
  const cardFrontRef = useRef(null);
  const cardBackRef = useRef(null);
    const [profileImageSrc, setProfileImageSrc] = useState(null);
  const [showUploadPopup, setShowUploadPopup] = useState(false);

  const employeeData = {
    id: data.empID||"SP0001",
    name: data.name,
    title: data.jobTitle,
    department: data.department,
    contact: data.contact,
    issueDate: "01/09/2025",
    expiryDate: "01/01/2027",
    bloodGroup: data.bloodgroup||'',
    emergency: data.emergencyContact,
  };

   const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setProfileImageSrc(objectUrl);
    setShowUploadPopup(false); // close popup after upload
  };  

  const cardWidth = 200;
  const cardHeight = 320;
  const margin = 10;

  const handleDownloadPDF = async () => {
    if (!cardFrontRef.current || !cardBackRef.current) return;

    const canvasFront = await html2canvas(cardFrontRef.current, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
      letterRendering: true,
    });
    const canvasBack = await html2canvas(cardBackRef.current, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
      letterRendering: true,
    });

    const imgFront = canvasFront.toDataURL("image/png");
    const imgBack = canvasBack.toDataURL("image/png");

    const pdfWidth = cardWidth + margin * 2;
    const pdfHeight = cardHeight * 2 + margin * 3;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "px",
      format: [pdfWidth, pdfHeight],
    });

    pdf.addImage(imgFront, "PNG", margin, margin, cardWidth, cardHeight);
    pdf.addImage(imgBack, "PNG", margin, cardHeight + margin * 2, cardWidth, cardHeight);

    pdf.save("IDCard_Front_Back.pdf");
  };

  const cardStyle = {
    width: cardWidth,
    height: cardHeight,
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    display: "flex",
    flexDirection: "column",
    fontFamily: "sans-serif",
  };



const ProfileImage = () =>(
    <div style={{ textAlign: "center" }}>
      {/* Upload Popup */}
      {showUploadPopup && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "white",
              padding: "20px 30px",
              borderRadius: "10px",
              textAlign: "center",
              boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            }}
          >
            <h3 style={{ marginBottom: "15px" }}>Upload Profile Photo</h3>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{
                display: "block",
                margin: "auto",
                marginBottom: "15px",
                outline:'1px solid grey',
                padding:3
              }}
            />
            <button
              onClick={() => setShowUploadPopup(false)}
              style={{
                backgroundColor: "#444",
                color: "white",
                padding: "8px 15px",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )


  const IDCardFront = () => (
    <div
      ref={cardFrontRef}
      style={{
        ...cardStyle,
        background: "linear-gradient(to bottom right, rgb(255,255,255), rgb(254,242,242))",
      }}
    >
      {/* Header */}
      <div
        style={{
          height: 40,
          background: "linear-gradient(to right, #B91C1C, #991B1B)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(255,153,153,0.2)",
          }}
        ></div>
         <div style={{display:'flex',placeItems:"center"}}>
         <img style={{margin:"auto",textAlign:"center",maxWidth:100}} src='/logo.png' alt='logo'/>
      </div>
        {/* <h1 style={{ color: "white", fontWeight: 800, fontSize: 18, zIndex: 1,marginTop:10}}>Sadapoorna</h1> */}
      </div>

      {/* Content */}
      <div
        style={{
          height: 240,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: "50%",
            overflow: "hidden",
            border: "2px solid #B91C1C",
            marginBottom: 12,
          }}
        >
          <img
            src={profileImageSrc}
            alt={`${employeeData.name}'s Profile`}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "https://placehold.co/96x96/f0f0f0/333333?text=Err";
            }}
          />
        </div>

        <p style={{ fontSize: 16, fontWeight: 700, color: "#DC2626", margin: 2,textTransform:'uppercase',textAlign:'center'}}>{employeeData.name}</p>
        <p style={{ fontSize: 12, fontWeight: 600, margin: 2,textAlign:'center' }}>{employeeData.title}</p>
        <p
          style={{
            fontSize: 10,
            background: "linear-gradient(to right, #fee2e2, #fecaca)",
            padding: "0px 6px 10px",
            borderRadius: 4,
            marginTop: 4,
            textAlign:'center'
          }}
        >
          {employeeData.department}
        </p>
      </div>

      {/* Footer */}
      <div
        style={{
          height: 40,
          background: "linear-gradient(to right, #B91C1C, #991B1B)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ color: "white", fontSize: 10, fontWeight: 500,marginBottom:10 }}>ID: {employeeData.id}</span>
      </div>
    </div>
  );

  const IDCardBack = () => (
    <div
      ref={cardBackRef}
      style={{
        ...cardStyle,
        background: "linear-gradient(to top left, rgb(255,255,255), rgb(254,226,226))",
        padding: 16,
      }}
    >
      {/* QR and Title */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          borderBottom: "1px solid #FECACA",
          paddingBottom: 8,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            background: "linear-gradient(to bottom right, #fee2e2, #fecaca)",
            borderRadius: 8,
            border: "1px solid #FECACA",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 4,
          }}
        >
          <QrCode size={32} color="#B91C1C" />
        </div>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#B91C1C", margin: 0 }}>Sadapoorna</p>
        <p style={{ fontSize: 8, margin: 0, color: "#6B7280" }}>Corporate Identity Card</p>
      </div>

      {/* Key Info */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          fontSize: 10,
        }}
      >
        {[
          ["Contact:", employeeData.contact],
          ["Emergency:", employeeData.emergency],
          ["Office:", '9977233055'],
          ["Blood Group:", employeeData.bloodGroup],
          ["Issue Date:", employeeData.issueDate],
        ].map(([label, value], i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", width: "100%",marginBottom:8 }}>
            <span style={{ fontWeight: 500, color: "#6B7280" }}>{label}</span>
            <span style={{ fontWeight: 600, color: i === 2 || i === 4 ? "#B91C1C" : "#111" }}>{value}</span>
          </div>
        ))}
      </div>


      {/* Footer */}
        <p style={{ fontStyle: "italic", margin: 0,fontSize: 8, color: "#6B7280",textAlign: "center",marginTop:10 }}>
          This card is the property of Sadapoorna. If found, please return to the address below.
        </p>
        
      <div style={{ borderTop: "1px solid #FECACA",color:"#B91C1C", textAlign: "center",marginTop:10, fontSize: 8 }}>
        <p style={{ margin: 0 }}>LIG B-301, E7 Arera Colony, Bhopal, 462016</p>
        <p style={{ margin: 0 }}>www.sadapoorna.in</p>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minHeight: "100vh", padding: 16, background: "#F3F4F6" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Sadapoorna Double-Sided ID Preview</h1>
      <div style={{ display: "flex", gap: 16 }}>
        <IDCardFront />
        <IDCardBack />
      </div>
      <ProfileImage/>
       <div style={{ display: "flex", gap: 16,marginTop:20 }}>
        <button
        onClick={()=>setShowUploadPopup(true)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px",
          borderRadius: 9999,
          fontWeight: 600,
          background: "#16A34A",
          color: "white",
          marginBottom: 24,
          cursor: "pointer",
        }}
      >
        <span>Upload Image</span>
      </button>
      <button
        onClick={handleDownloadPDF}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px",
          borderRadius: 9999,
          fontWeight: 600,
          background: "#16A34A",
          color: "white",
          marginBottom: 24,
          cursor: "pointer",
        }}
      >
        <Download size={16} />
        <span>Download PDF</span>
      </button>
       <button
        onClick={onChildClick}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px",
          borderRadius: 9999,
          fontWeight: 600,
          background: "#16A34A",
          color: "white",
          marginBottom: 24,
          cursor: "pointer",
        }}
      >
        <span>Back</span>
      </button>
      </div>
     
    </div>
  );
};

export default App;
