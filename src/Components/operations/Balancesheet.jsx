import { get, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react'
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';

const Balancesheet = () => {
     const {showLoader,hideLoader}=useLoader()

     const [list, setlist] = useState(null)
        const [grouplist, setgrouplist] = useState(null)
        const [ledger, setledger] = useState(null)
        const [transaction, settransactions] = useState(null)
    const [filterdate, setfilterdate] = useState({from:'',to:''});

    
    useEffect(() => {
          (async()=>{
            const groupRef = ref(database, "accounting/Groups");
            const ledgerRef = ref(database, "accounting/ledgers");
            const transactionref=ref(database,'stock_movements')
            const res2=await get(transactionref)
            const snapshot=await get(groupRef)
            const snapshot2=await get(ledgerRef)
            if (snapshot.exists()) {
              console.log(snapshot.val())
              setgrouplist(snapshot.val());
            }
            if (snapshot2.exists()) {
              console.log(snapshot2.val())
              setledger(snapshot2.val());
            }
            if (res2.exists()) {
              console.log(Object.values(res2.val()).filter(item=>item.type!=="conversion"))
              settransactions(Object.values(res2.val()).filter(item=>item.type!=="conversion"))
            }
          }
          )()
        }, [])

  const calculateOpeningAndClosingStock = (transactions, startDateStr, endDateStr) => {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  let openingStockValue = 0;
  let closingStockValue = 0;
  let stockMovement = {}; // product_id => { before_stock, updated_stock }

  for (let item of transactions) {
    const itemDate = new Date(item.timestamp);
    let value = Number(item.unitCost || 0) * Number(item.quantity || 0) * Number(item.variant || 0);
    const pid = item.product_id;

    if(item.type==="transfer"){
      let InKg = item.qtInKg || 0;
      value = (item.unitCost * InKg).toFixed(2);
    }

    // --- Track opening stock before startDate ---
    if (itemDate < startDate) {
      if (!stockMovement[pid]) stockMovement[pid] = { before: 0, after: 0 };

      // Update before_stock based on transaction type
      if (item.type === "purchase") {
        stockMovement[pid].before += value;  // purchase adds
      } else if (item.type === "sale") {
        stockMovement[pid].before -= value;
      } else if (item.type === "adjustment") {
      stockMovement[pid].before -= value; 
      } else if (item.type === "return") {
        stockMovement[pid].before += value;  // sale return adds back
      } else if (item.tranfer==="to") { 
        stockMovement[pid].before += value;
      } else if (item.tranfer==="from") {
        stockMovement[pid].before -= value;  
      }
    }

    // --- Track closing stock up to endDate ---
    if (itemDate <= endDate) {
      if (!stockMovement[pid]) stockMovement[pid] = { before: 0, after: 0 };

      if (item.type === "purchase") {
        stockMovement[pid].after += value;
      } else if (item.type === "sale") {
        stockMovement[pid].after -= value;
      } else if (item.type === "adjustment") {
        stockMovement[pid].after -= value;
      } else if (item.type === "return") {
        stockMovement[pid].after += value;
      } else if (item.tranfer==="to") { 
        stockMovement[pid].after += value;
      } else if (item.tranfer==="from") {
        stockMovement[pid].after -= value;  
      }
    }
  }
  console.log("Stock Movement:", stockMovement);

  // --- Sum all product values ---
  for (let pid in stockMovement) {
    openingStockValue += stockMovement[pid].before;
    closingStockValue += stockMovement[pid].after;
  }

  return { openingStockValue, closingStockValue };
};

        

  const buildProfitAndLoss = (balances, ledgerList, groupList) => {
  let statement = { Income: {}, Expenditure: {}, Net: 0 };

  for (let ledger of Object.values(ledgerList)) {
    const ledgerId = ledger.Pushkey;
    const closing = balances[ledgerId]?.closing || 0;
    const opening = balances[ledgerId]?.opening || 0;
    const balance = closing - opening
    const group = groupList[ledger.GroupName];

    if (!group) continue;

    if (group.Pushkey === "G9") { //Indirect Income
      statement.Income[ledger.LedgerName] = -balance; // Income usually has credit balance
      statement.Net += -balance;
    }
    else if (group.Pushkey === "G11") { //Indirect Expense
      statement.Expenditure[ledger.LedgerName] = balance; // Expenditure usually debit
      statement.Net -= balance;
    }
  }

  return statement;
};

  const buildtrading = (balances, ledgerList, groupList) => {
  let statement = { Income: {}, Expenditure: {}, Net: 0 ,Total_Expense:0, Total_Income:0 };
  const result = calculateOpeningAndClosingStock(transaction, filterdate.from, filterdate.to);
  console.log(result)

  for (let ledger of Object.values(ledgerList)) {
    const ledgerId = ledger.Pushkey;
    const closing = balances[ledgerId]?.closing || 0;
    const opening = balances[ledgerId]?.opening || 0;
    const balance = closing - opening
    const group = groupList[ledger.GroupName];
    if (!group) continue;

    if (group.Pushkey === "G10") { //Direct Income
      statement.Income[ledger.LedgerName] = -balance; // Income usually has credit balance
      statement.Net += -balance;
    }
    else if (group.Pushkey === "G12") {//Direct Expense
      statement.Expenditure[ledger.LedgerName] = balance; // Expenditure usually debit
      statement.Net -= balance;
    }
  }
  const net_stock= result.closingStockValue - result.openingStockValue
  statement.Income["Closing Stock"]= result.closingStockValue||0
  statement.Expenditure["Opening Stock"]= result.openingStockValue||0 
  const Gross=statement.Net + net_stock

  if(Gross>0){
    statement.Expenditure["Gross Profit"]= Gross
  }else{
    statement.Income["Gross Loss"]= -Gross
  }

  const totalExpenditure = Object.values(statement.Expenditure).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );

  const totalIncome = Object.values(statement.Income).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );
  statement.Total_Expense += totalExpenditure
  statement.Total_Income += totalIncome
  statement.Net += net_stock

  return statement;
};

const buildBalanceSheet = (balances, ledgerList, groupList) => {
  let sheet = { Assets: {}, Liabilities: {} };

  // Step 1: P&L
  const trading = buildtrading(balances, ledgerList, groupList);
  const pnl = buildProfitAndLoss(balances, ledgerList, groupList);

  // Step 2: Assets & Liabilities
  for (let ledger of Object.values(ledgerList)) {
    const ledgerId = ledger.Pushkey;
    const balance = balances[ledgerId]?.closing || 0;
    const group = groupList[ledger.GroupName];

    if (!group) continue;

    if (group.GroupType === "Assets") {
      sheet.Assets[ledger.LedgerName] = balance;
    }
    else if (group.GroupType === "Liabilities") {
      sheet.Liabilities[ledger.LedgerName] = -balance;
    }
  }

  // Step 3: Move Net Profit/Loss into Liabilities
  
  const net=pnl.Net+trading.Net
  if(trading.Net>0){
    pnl.Income["Gross Profit"]=trading.Net
    pnl.Expenditure["Profit"]=net
  }else{
    pnl.Expenditure["Gross Loss"]=-trading.Net
    pnl.Income["Loss"]=-net
  }
  pnl.Net+=trading.Net
  const totalExpenditure = Object.values(pnl.Expenditure).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );

  const totalIncome = Object.values(pnl.Income).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );
  pnl["Total_Expense"] = totalExpenditure
  pnl['Total_Income'] = totalIncome

  sheet.Assets["Closing Stock"] = trading.Income["Closing Stock"];
  sheet.Liabilities["Net Profit/Loss"] = pnl.Net

   const totalAssets = Object.values(sheet.Assets).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );

  const totalLiabilties = Object.values(sheet.Liabilities).reduce(
    (sum, value) => sum + (Number(value) || 0),0
  );
  sheet['Total_Assets'] = totalAssets
  sheet['Total_Liabilities'] = totalLiabilties
  return { balanceSheet: sheet, profitAndLoss: pnl,trading };
};

const calculateLedgerWiseBalances = async (startDateStr, endDateStr) => {
  const ledgerRef = ref(database, "ledgers");
  const snapshot = await get(ledgerRef);
  if (!snapshot.exists()) return null;

  const entries = Object.values(snapshot.val());
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);
  // console.log(entries,startDateStr,endDateStr)
  // Ledger-wise data structure
  const ledgerSummary = {};

  for (const entry of entries) {
    if (!entry.date) continue;
    const entryDate = new Date(entry.date);
    if (isNaN(entryDate)) continue;

    // ✅ Process DR entries
    for (const dr of entry?.dr || []) {
      const ledger = dr.ledger;
      const amt = parseFloat(dr.amt || 0);
      if (!ledgerSummary[ledger])
        ledgerSummary[ledger] = {
          opening: 0,
          totalDr: 0,
          totalCr: 0,
          closing: 0,
        };

      if (entryDate < startDate) {
        // Before period = affects opening balance
        ledgerSummary[ledger].opening += amt;
      } else if (entryDate >= startDate && entryDate <= endDate) {
        // Within period = Dr during period
        ledgerSummary[ledger].totalDr += amt;
      }
    }

    // ✅ Process CR entries
    for (const cr of entry?.cr || []) {
      const ledger = cr.ledger;
      const amt = parseFloat(cr.amt || 0);
      if (!ledgerSummary[ledger])
        ledgerSummary[ledger] = {
          opening: 0,
          totalDr: 0,
          totalCr: 0,
          closing: 0,
        };

      if (entryDate < startDate) {
        ledgerSummary[ledger].opening -= amt; // Cr reduces opening
      } else if (entryDate >= startDate && entryDate <= endDate) {
        ledgerSummary[ledger].totalCr += amt;
      }
    }
  }

  // ✅ Calculate closing balance for each ledger
  for (const ledger in ledgerSummary) {
    const { opening, totalDr, totalCr } = ledgerSummary[ledger];
    ledgerSummary[ledger].closing = opening + totalDr - totalCr;
  }

  console.log("Ledger Summary:", ledgerSummary);
  return ledgerSummary;
};

 const TrialBalance = (balances, ledgerList, groupList) => {
  let statement = { Income: {}, Expenditure: {},Assets: {}, Liabilities: {} ,TotalDr:0,TotalCr:0  };

  for (let ledger of Object.values(ledgerList)) {
    const ledgerId = ledger.Pushkey;
    const balance_obj=balances[ledgerId]
    const dr=balance_obj?.totalDr||0
    const cr=balance_obj?.totalCr||0
    statement.TotalDr +=dr
    statement.TotalCr +=cr
    const Cr_Type={
      opening:balance_obj?.opening||0,
      totalDr:dr,
      totalCr:cr,
      closing:balance_obj?.closing||0
    };
    const Dr_Type={
      opening:-balance_obj?.opening||0,
      totalDr:balance_obj?.totalDr||0,
      totalCr:balance_obj?.totalCr||0,
      closing:-balance_obj?.closing||0
    };
    const group = groupList[ledger.GroupName];

    if (!group) continue;
    switch (group.GroupType) {
    case "Income":
      statement.Income[ledger.LedgerName] = Dr_Type
      break;

    case "Expenditure":
      statement.Expenditure[ledger.LedgerName] = Cr_Type;
      break;

    case "Assets":
      statement.Assets[ledger.LedgerName] = Cr_Type;
      break;

    case "Liabilities":
      statement.Liabilities[ledger.LedgerName] = Dr_Type; // Cr side
      break;

    default:
      // Any ungrouped ledgers can go here if needed
      break;
  }
  }

  return statement;
};





const handleBalanceSheet = async () => {
    showLoader()
    const ledgerbalances= await calculateLedgerWiseBalances(filterdate.from, filterdate.to)
    const { balanceSheet, profitAndLoss,trading } = buildBalanceSheet(ledgerbalances, ledger, grouplist);
    const TB = TrialBalance(ledgerbalances, ledger, grouplist)

  console.log("P&L Statement:", profitAndLoss);
  console.log("Balance Sheet:", balanceSheet);
  console.log("Trial Balance:", ledgerbalances);
  console.log("Trading:", trading);
  setlist({TB,trading,profitAndLoss,balanceSheet}); // show in UI
 hideLoader()
};
  useEffect(() => {
   if(ledger&&grouplist&&transaction){
    if(filterdate.from && filterdate.to){
      handleBalanceSheet()
    }
   }
  }, [filterdate])

  const containerStyle = {
        fontFamily: "'Segoe UI', Roboto, sans-serif",
        backgroundColor: '#f5f7fa',
        padding: '1rem 0', 
        color: '#333',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        margin: 'auto ',
    };

     const headingStyle = {
        fontSize: '1.2rem',
        marginBottom: '1rem',
        borderBottom: '2px solid #e0e0e0',
        paddingBottom: '0.5rem',
        color: '#1a202c',
    };
  

  return (<>
    <div style={containerStyle}>
            <h1 style={{ ...headingStyle, textAlign: 'center' }}>Financial Statements</h1>
   <div style={{display: 'flex', flexWrap: 'wrap',gap:10,margin:'10px auto',maxWidth:960}}>

           {[
            { label: 'From Date', name: 'from',type: 'date' },
            { label: 'To Date', name: 'to',type: 'date'}
         ].map((field,i)=>(<div
          key={i}
          style={{
            flex: '1 1 22%',
            display: 'flex',
            flexDirection: 'column',
            // marginBottom: '10px',
            minWidth: '120px',
            // marginRight: '10px'
          }}
        >
          <label style={{ fontWeight: 'bold', marginBottom: '6px' }}>
            {field.label}
          </label>
          <input
              required
              type={field.type || 'text'}
              name={field.name} // ✅ Add this
              value={filterdate[field.name] || ''}
              onChange={(e) =>
                setfilterdate((prev) => ({
                  ...prev,
                  [e.target.name]: e.target.value,
                }))
              }
              style={{
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                backgroundColor: '#fff',
              }}
            />

            </div>))}
            </div>

   {list&&<FinancialStatementUI data={list} />}
   </div>
  </>
  )
}

export default Balancesheet

const FinancialStatementUI = ({data}) => {

    const sectionStyle = {
        backgroundColor: '#fff',
        padding: '1.5rem 1rem',
        borderRadius: '6px',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
        maxWidth: '960px',
        margin:'auto',
        marginBottom: '2rem',
    };

    const headingStyle = {
        fontSize: '1.2rem',
        marginBottom: '1rem',
        borderBottom: '2px solid #e0e0e0',
        paddingBottom: '0.5rem',
        color: '#1a202c',
    };

    const subHeadingStyle = {
        fontSize: '1rem',
        marginTop: '1.5rem',
        marginBottom: '0.8rem',
        color: '#4a5568',
    };

    const dataItemStyle = {
        fontSize:'.8rem',
        display: 'flex',
        justifyContent: 'space-between',
        padding: '0.5rem 0',
        borderBottom: '1px solid #edf2f7',
    };

    const keyStyle = {
        fontWeight: '500',
        color: '#2d3748',
        flex:2
    };

    const subhead = {
        fontWeight: 'bold',
        flex:1,
        textAlign:'right',
    };
    const valueStyle = (value) => ({
        fontWeight: 'bold',
        flex:1,
        textAlign:'right',
        color: value < 0 ? '#e53e3e' : '#2f855a', // Red for negative, green for positive
    });

    const netValueStyle = (value) => ({
        ...dataItemStyle,
        marginTop: '1rem',
        borderTop: '2px solid #a0aec0',
        fontSize: '1rem',
        fontWeight: 'bold',
        color: value < 0 ? '#e53e3e' : '#2f855a',
    });

    // Helper function to render data items
    const renderDataItems2 = (items,type) => (
        Object.entries(items).map(([key, value]) => (
            <div key={key} style={dataItemStyle}>
                <span style={keyStyle}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}:</span>
                <span style={valueStyle(value)}>{value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
            </div>
        ))
    );
    const renderDataItems = (items,type) => (
        Object.entries(items).map(([key, item]) => (
            <div key={key} style={dataItemStyle}>
                <span style={keyStyle}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}:</span>
                <span style={valueStyle(item.opening)}>{item.opening.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {item.opening>=0?type:type==="Dr"?"Cr":"Dr"}</span>
                <span style={valueStyle(item.totalDr)}>{item.totalDr.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
                <span style={valueStyle(item.totalCr)}>{item.totalCr.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
                <span style={valueStyle(item.closing)}>{item.closing.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {item.closing>=0?type:type==="Dr"?"Cr":"Dr"}</span>
            </div>
        ))
    );

    return (
      <>
            

            {/* Trial Balance  Section */}
            <div style={sectionStyle}>
              <h2 style={headingStyle}>Trial Balance</h2>
              <div style={dataItemStyle}>
                <span style={{
                        fontWeight: 'bold',
                        color: '#2d3748',
                        flex:2
                    }}>LedgerName</span>
                <span style={subhead} >Opening Bal</span>
                <span style={subhead}>Total Dr</span>
                <span style={subhead}>Total Cr</span>
                <span style={subhead}>Balance</span>
            </div>
                <h3 style={subHeadingStyle}>Expenditure</h3>
                {renderDataItems(data.TB.Expenditure,'Dr')}
                <h3 style={subHeadingStyle}>Income</h3>
                {renderDataItems(data.TB.Income,"Cr")}
                <h3 style={subHeadingStyle}>Assets</h3>
                {renderDataItems(data.TB.Assets,'Dr')}
                <h3 style={subHeadingStyle}>Liabilities</h3>
                {renderDataItems(data.TB.Liabilities,'Cr')}
                <div  style={{...dataItemStyle,background:'grey',color:'white'}}>
                <span style={{...keyStyle,color:'white',paddingLeft:5}}>Total:</span>
                <span style={subhead}></span>
                <span style={subhead}>{data.TB.TotalDr.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
                <span style={subhead}>{data.TB.TotalCr.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
                <span style={subhead}></span>
            </div>
            </div>
            

            {/* Trading Statement Section */}
            <div style={sectionStyle}>
                <h2 style={headingStyle}>Trading Statement</h2>
                <div style={{display:'flex',gap:30}}> 
                <div style={{flex:1}}>
                <h3 style={subHeadingStyle}>Direct Expenditure</h3>
                {renderDataItems2(data.trading.Expenditure,"Dr")}
                </div>
                <div style={{flex:1}}>
                 <h3 style={subHeadingStyle}>Direct Income</h3>
                {renderDataItems2(data.trading.Income,"Cr")}
                </div>
                </div>
                <div style={{background:'grey',color:'white',display:'flex',gap:30,fontWeight:'bold',padding:'0 5px'}}> 
                  <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.trading.Total_Expense.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                 <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.trading.Total_Income.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                </div>
            </div>
            {/* P&L Statement Section */}
            <div style={sectionStyle}>
                <h2 style={headingStyle}>P&L Statement</h2>
                <div style={{display:'flex',gap:30}}> 
                <div style={{flex:1}}>
                <h3 style={subHeadingStyle}>Indirect Expenditure</h3>
                {renderDataItems2(data.profitAndLoss.Expenditure,'Dr')}
                </div>
                <div style={{flex:1}}>
                <h3 style={subHeadingStyle}>Indirect Income</h3>
                {renderDataItems2(data.profitAndLoss.Income,'Cr')}
                </div>
                </div>
                <div style={{background:'grey',color:'white',display:'flex',gap:30,fontWeight:'bold',padding:'0 5px'}}> 
                  <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.profitAndLoss.Total_Expense.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                 <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.profitAndLoss.Total_Income.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                </div>
            </div>

            {/* Balance Sheet Section */}
            <div style={sectionStyle}>
               <h2 style={headingStyle}>Balance Sheet</h2>
                <div style={{display:'flex',gap:30}}> 
                <div style={{flex:1}}>
               <h3 style={subHeadingStyle}>Assets</h3>
                {renderDataItems2(data.balanceSheet.Assets,"Dr")}
                </div>
                <div style={{flex:1}}>
                <h3 style={subHeadingStyle}>Liabilities</h3>
                {renderDataItems2(data.balanceSheet.Liabilities,"Cr")}
                </div>
                </div>
                <div style={{background:'grey',color:'white',display:'flex',gap:30,fontWeight:'bold',padding:'0 5px'}}> 
                  <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.balanceSheet.Total_Assets.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                 <div style={{...dataItemStyle,flex:1}}>
                    <span>Total:</span>
                    <span>{data.balanceSheet.Total_Liabilities.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                </div>
            </div>
            </>
    );  
};


