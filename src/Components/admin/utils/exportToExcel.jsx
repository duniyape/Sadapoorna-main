
import * as XLSX from 'xlsx';

export const exportToExcel = (users, transactions, fromDate, toDate, filename = "Orders") => {
  const from = new Date(fromDate).setHours(0, 0, 0, 0);
  const to = new Date(toDate).setHours(23, 59, 59, 999);

  // ✅ Helper to process transactions
  const processTransactions = (filterStatus) => {
    return transactions
      .filter(t => filterStatus.includes(t.status))
      .map(t => {
        const date = new Date(t.billingdate || t.date);
        return {
          ...t,
          timestamp: isNaN(date.getTime()) ? null : date.getTime(),
          associate: users.find((u) => u.uid === t.associate)?.name || t.associate,
        };
      })
      .filter(t => t.timestamp !== null)
      .filter(t => t.timestamp >= from && t.timestamp <= to);
  };

  // ✅ Main + Returns
  const filtered = processTransactions(["Confirmed", "Completed"]);
  const returns = processTransactions(["Returned"]);
  const formatData = (arr, dateLabel) =>
  arr.map(t => {
    const gstRows = (t.gstreport || []).map(g => ({
      slab: g[0],                 // "0", "5", etc.
      ...g[1]                     // cgst, sgst, taxableAmount, gstAmount
    }));

    // 👉 Exempt (0%) total
    const exemptValue = gstRows
      .filter(r => r.slab === "0")
      .reduce((sum, r) => sum + (r.taxableAmount || 0), 0);

    // 👉 Non-zero slabs taxable value
    const taxableValue = gstRows
      .filter(r => r.slab !== "0")
      .reduce((sum, r) => sum + (r.taxableAmount || 0), 0);

    // 👉 Total CGST & SGST
    const totalCgst = gstRows.reduce((sum, r) => sum + (r.cgst || 0), 0);
    const totalSgst = gstRows.reduce((sum, r) => sum + (r.sgst || 0), 0);
    const totalGst = gstRows.reduce((sum, r) => sum + (r.gstAmount || 0), 0);

    // 👉 Slab list for CA (“0%, 5%”)
    const slabList = gstRows.map(r => r.slab).join(", ");

    return {
      "Invoice No": t.invoiceNo || "-",
      [dateLabel]: new Date(t.billingdate).toLocaleDateString('en-GB') || "-",
      "Ref Invoice": t.ref_invoice || "-",
      "Shop": t.shop || "-",
      "Owner": t.owner || "-",
      // "Associate ID": t.associate || "-",
      "Address": t.address || "-",
      "State": t.state || "-",
      "Contact": t.contact || "-",
      "GSTIN": t.gstin || "-",
      "Total Qty (KG)":t.totalqty||"-",

      // 🟢 CA friendly GST data
      "GST Slabs": slabList,
      "Exempt Value (0%)": Number(exemptValue.toFixed(2)),
      "Taxable Value (Non-Zero)": Number(taxableValue.toFixed(2)),
      "Total CGST": Number(totalCgst.toFixed(2)),
      "Total SGST": Number(totalSgst.toFixed(2)),
      "Total GST": Number(totalGst.toFixed(2)),
      "Invoice Total (₹)": Number(t.total) || 0
    };
  });


  const exportData = formatData(filtered, "Billing Date");
  const returnData = formatData(returns, "Return Date");

  // ✅ Create sheet + styling
  const createStyledSheet = (data) => {
    const ws = XLSX.utils.json_to_sheet(data);

    // Column widths
    const columnWidths = Object.keys(data[0] || {}).map(key => ({ wch: Math.max(key.length, 15) }));
    ws["!cols"] = columnWidths;

    // Header styling
    const headerCells = Object.keys(data[0] || {}).map((_, i) => String.fromCharCode(65 + i) + "1");
    headerCells.forEach(cell => {
      if (ws[cell]) {
        ws[cell].s = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "4CAF50" } },
          alignment: { horizontal: "center" }
        };
      }
    });

    return ws;
  };

  const mainSheet = createStyledSheet(exportData);
  const returnSheet = createStyledSheet(returnData);

  // ✅ Create workbook and append both sheets
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, mainSheet, "Transactions");
  XLSX.utils.book_append_sheet(workbook, returnSheet, "Return Transactions");

  // ✅ Save file
  const fromStr = fromDate.split("-").reverse().join("");
  const toStr = toDate.split("-").reverse().join("");
  const file = `${filename}_${fromStr}_to_${toStr}.xlsx`;

  XLSX.writeFile(workbook, file);
};
