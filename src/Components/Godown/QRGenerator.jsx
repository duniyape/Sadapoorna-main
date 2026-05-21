import React, { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useLoader } from "../../loader/LoaderContext";
import { get, ref } from "firebase/database";
import { database } from "../../Database/firebase";

export default function QRLabelGenerator() {
  const [productName, setProductName] = useState("");
  const [productWeight, setProductWeight] = useState("");
  const [count, setCount] = useState(1);
  const [labels, setLabels] = useState([]);
  const { showLoader, hideLoader } = useLoader();

  const [list, setlist] = useState([])
  useEffect(() => {
    const getData=async()=>{
      showLoader()
      try {
       const userRef = ref(database, 'products');
        const snapshot = await get(userRef);
        console.log(Object.values(snapshot.val()))
        setlist(Object.values(snapshot.val()))
      } catch (error) {
        console.error(error)
      }finally{
        hideLoader()
      }
    }
    getData()
  }, [])

  const generateUniqueKey = (index) => {
    return (
      Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "-" + index
    );
  };

  const variants = list.find(p => p.product_id === productName)?.variants ?? {};
  const handleGenerate = (e) => {
    e.preventDefault();
    if (!productName || !productWeight ) {
      alert("Please fill all fields.");
      return;
    }
    const n = Math.max(1, Math.min(150, Number(count) || 1));
    const uniqueKey = productName + productWeight
    const Name = list.find(p => p.product_id === productName)?.name || productName;
    const newLabels = Array.from({ length: n }).map((_, i) => {
      const payload = {
        productName:Name,
        productWeight,
        itemCode:productName,
        uniqueKey,
      };
      const qrValue = JSON.stringify(payload);
      return { id: uniqueKey, qrValue, payload };
    });
    console.log(newLabels)
    setLabels(newLabels);

    setTimeout(() => {
      const el = document.getElementById("print-area");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 250);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{padding:20}} className="min-h-screen p-6 bg-gray-50">
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <h1 style={{ fontSize: 22, marginBottom: 12 }}>QR Label Generator (A4)</h1>

        <form onSubmit={handleGenerate} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
             <select
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                }}
                >
                <option value=" ">Select Product</option>
                {list.map((item, index) => (
                    <option key={index} value={item.product_id}>
                    {item.name}
                    </option>
                ))}
                </select>

                <select
                    required
                    value={productWeight}
                    onChange={(e) => setProductWeight(e.target.value)}
                    style={{
                        padding: '8px',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        fontSize: '14px',
                    }}
                    >
                    <option value="">Select Variant</option>
                    {Object.values(variants).map((variant, index) => (
                    <option key={index} value={variant.size}>
                        {variant.size} Kg 
                    </option>
                    ))}
                </select>

            <input
              placeholder="Item code"
              value={productName}
              style={{ width: 180, padding: 8 }}
            />
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <label>
              Count (1–150):
              <input
                type="number"
                min={1}
                max={150}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                style={{ marginLeft: 8, width: 80, padding: 6 }}
              />
            </label>

            <button type="submit" style={{ padding: "8px 14px" }}>
              Generate {`(${count} labels)`}
            </button>

            <button type="button" onClick={handlePrint} style={{ padding: "8px 14px" }}>
              Print
            </button>

            <button
              type="button"
              onClick={() => setLabels([])}
              style={{ padding: "8px 14px" }}
            >
              Clear
            </button>
          </div>
        </form>

        <hr style={{ margin: "18px 0" }} />

        <div id="print-area">
          {labels.length > 0 && (
            <div
              className="a4"
              style={{
                width: "210mm",
                minHeight: "297mm",
                boxShadow: "0 0 0 1px #ddd",
                padding: 12,
                marginBottom: 20,
                background: "white",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(1, 1fr)",
                  gap: 10,
                }}
              >
                {labels.map((lbl,index) => (
                  <div
                    key={index}
                    style={{
                      border: "1px solid #eee",
                      padding: 8,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: 90,
                    }}
                  >
                    <div style={{ marginBottom: 6 }}>
                      <QRCodeCanvas value={lbl.qrValue} size={450} includeMargin={false} />
                    </div>
                    <div style={{ fontSize: 25, textAlign: "center", wordBreak: "break-word" }}>
                      <strong>{lbl.payload?.productName}</strong>
                      <div>pkg - {lbl.payload?.productWeight} Kg</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <p style={{ color: "#666", fontSize: 13 }}>
          Tip: Use browser Print (Ctrl/Cmd + P). Set margins to <strong>minimum</strong> and scale 100% to
          fit an A4 sheet. If labels overflow, increase columns or reduce count.
        </p>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; }
          @page { size: A4; margin: 5mm; }
        }
      `}</style>
    </div>
  );
}
