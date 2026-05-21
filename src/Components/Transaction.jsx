import React, { useEffect, useState } from 'react'
import { database } from '../Database/firebase'
import { get, ref, remove, update } from 'firebase/database'
import { useParams } from 'react-router-dom'
import { useLoader } from '../loader/LoaderContext'
import moment from 'moment'


const Transaction = () => {
    const {id,variant}=useParams()
    const {showLoader, hideLoader } = useLoader();
    const [products, setproducts] = useState([])
    const [transactions, settransactions] = useState([])
    const [filteredtrans, setfilteredtrans] = useState([])
    const [status, setstatus] = useState('sale');
    const [filterdate, setfilterdate] = useState({from:'',to:''});
    const [IsLoose, setIsloose] = useState(true)
    
    useEffect(() => {
    (async() => {
        console.log(id,variant)
        showLoader()
        try {
          const userref=ref(database,'products/' + id)
        const res=await get(userref)
        const product=res.val()
        console.log(product)
        setproducts(product?.name || 'Unknown Product')
        const isLoose = product?.loose ?? true;
        console.log("Is Loose:", isLoose);
        setIsloose(isLoose)

        const transactionref=ref(database,'stock_movements')
        const res2=await get(transactionref)
        const data = Object.entries(res2.val())
       .filter(([key, item]) =>
        item.product_id === id &&
        // item.type !== "conversion" &&
        (isLoose || item.variant === Number(variant)||item.from_variant === `${variant}kg` || item.to_variant === `${variant}kg` )
      )
        .map(([key, item]) => ({
          ...item,
          id2: key
        }));
        console.log(data)
        settransactions(data) 
        } catch (error) {
          console.log(error)
        }finally{
          hideLoader()
        }
      })()
    }, [id])

   useEffect(() => {
  let table_rows = [];
  let running_balance = 0;
  let running_stock = 0;

  let filteredList = [...transactions];

  const hasDateFilter = filterdate.from && filterdate.to;
  let fromDate, toDate;

  if (hasDateFilter) {
    fromDate = new Date(filterdate.from);
    toDate = new Date(filterdate.to);
    fromDate.setHours(0, 0, 0, 0);
    toDate.setHours(23, 59, 59, 999);
  }

  // ✅ Calculate Opening Balance (before fromDate)
  if (hasDateFilter) {
    const openingList = transactions.filter((item) => new Date(item.timestamp) < fromDate);

    for (const item of openingList) {
      let value = Number(item.unitCost || 0) * Number(item.quantity || 0) * Number(item.variant || 0);
      let InKg = Number(item.quantity || 0) * Number(item.variant || 0);
      if(item.type==='transfer'){
        InKg = item.qtInKg || 0;
        value = (item.unitCost * InKg).toFixed(2);
      }

      if (item.type === 'sale'|| item.transfer==='from'|| item.type === 'adjustment') {
        running_balance -= value;
        running_stock -= InKg;
      } else if (item.type === 'purchase' || item.type === 'return'|| item.transfer==='to') {
        running_balance += value;
        running_stock += InKg;
      }
    }

    table_rows.push({
      id: 'opening',
      date: filterdate.from,
      description: 'Opening Balance',
      IN: '-',
      OUT: '-',
      InKg: '-',
      balance: running_balance.toFixed(2),
      stock: running_stock.toFixed(2),
      type: '-'
    });
  }

  // ✅ Filter transactions within the selected range
  if (hasDateFilter) {
    filteredList = filteredList.filter((item) => {
      const createdAtDate = new Date(item.timestamp);
      return createdAtDate >= fromDate && createdAtDate <= toDate;
    });
  }

  // ✅ Sort by date
  filteredList.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  // ✅ Process each transaction
  for (const item of filteredList) {
    if(IsLoose && item.type === "conversion") continue;
    if(!IsLoose && item.type === "conversion"){
      let InKg = 0;
      const fromvariant = item.from_variant?.replace('kg', '') || 0;
      const tovariant = item.to_variant?.replace('kg', '') || 0;
      
      console.log("Matched from variant", fromvariant, variant)
      if(fromvariant === variant){
        InKg = item.bags_converted * fromvariant;
        running_stock -= InKg;  
      }
      if(tovariant === variant){
        InKg = item.quantity_added * tovariant;
        running_stock += InKg;
      }
        table_rows.push({
          ...item,
          variant: `${variant} Kg` || '-',
          IN: '-',
          OUT: '-',
          InKg,
          balance: running_balance.toFixed(2),
          stock: running_stock,
          InvoiceNo :`Conversion from ${item.from_variant} to ${item.to_variant}`
        });
      continue;
    }
    // Skip conversion transactions
    let value = (Number(item.unitCost || 0) * Number(item.quantity || 0) * Number(item.variant || 0)).toFixed(2);
    let InKg = Number(item.quantity || 0) * Number(item.variant || 0);
    if(item.type==='transfer'){
      InKg = item.qtInKg || 0;
      value = (item.unitCost * InKg).toFixed(2);
    }
    let IN = 0;
    let OUT = 0;

    if (item.type === 'purchase' || item.type === 'return'|| item.transfer==='to') {
      IN = Number(value);
      running_balance += IN;
      running_stock += InKg;
    } else if (item.type === 'sale'|| item.transfer==='from'|| item.type === 'adjustment') {
      OUT = Number(value);
      running_balance -= OUT;
      running_stock -= InKg;
    }

    table_rows.push({
      ...item,
      variant: `${item.variant} Kg` || '-',
      IN: IN || '-',
      OUT: OUT || '-',
      InKg,
      balance: running_balance.toFixed(2),
      stock: running_stock,
    });
  }

  // ✅ Add Closing Balance row
  table_rows.push({
    id: 'closing',
    date: hasDateFilter ? filterdate.to : null,
    description: 'Closing Balance',
    IN: '-',
    OUT: '-',
    InKg: '-',
    balance: running_balance.toFixed(2),
    stock: running_stock,
    type: '-'
  });
  console.log(table_rows)

  if (!hasDateFilter) {
    table_rows = table_rows.slice(-30); // Show only last 30 entries if no date filter)
  }
  setfilteredtrans(table_rows);
}, [status, transactions, filterdate]);

    

    // const handledelete=async(item)=>{
    //     try {
    //       const transRef = ref(database, 'stock_movements/' + item.id2);
    //       await remove(transRef)
    //       settransactions(prev=>prev.filter(e => e.id2 !== item.id2))
    //       console.log("Deleted transaction with ID:", item.id2);
    //     } catch (error) {
    //       console.log(error)
    //     }   
    // }
    
  return (
    <div style={{ maxWidth: '1260px', margin: '0px auto', padding: '20px',background:"white",borderRadius:5,fontSize: '14px', }}>
          <h2 style={{textAlign:'center',marginBottom:10}}>Stock Transactions</h2>
        <div style={{display: 'flex', flexWrap: 'wrap',gap:10,margin:'10px 0'}}>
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
          <div style={{overflow:"auto"}}>
          <table width="100%" border={1} style={{ borderCollapse: "collapse" }}>
            <thead>
                <tr style={{ background: "#eee" }}>
                <th style={{ padding: 6 }}>S.No</th>
                <th style={{ padding: 6 }}>Date</th>
                <th style={{ padding: 6 }}>Description</th>
                <th style={{ padding: 6 }}>Type</th>
                <th style={{ padding: 6 }}>Invoice No</th>
                <th style={{ padding: 6 }}>Quantity (Bags)</th>
                <th style={{ padding: 6 }}>Quantity (In Kg)</th>
                <th style={{ padding: 6 }}>IN</th>
                <th style={{ padding: 6 }}>OUT</th>
                <th style={{ padding: 6 }}>Stock</th>
                <th style={{ padding: 6 }}>Balance</th>
                {/* <th style={{ padding: 6 }}>Action</th> */}
                </tr>
            </thead>
            <tbody>
                {filteredtrans.map((item, idx) =>{
                  return (
                    <tr key={idx} style={{ textAlign: "center",fontWeight:item.description&&'bold',backgroundColor: item.description&&"#2d3748", color:item.description&& "#fff" }}>
                        <td style={{ padding: 6 }}>{idx + 1}</td>
                        <td style={{ padding: 6 }}>{moment(item.timestamp).format('DD-MM-YYYY')}</td>
                        <td style={{ padding: 6 }}>{item.description||`${products} - ${item.variant}`}</td>
                        <td style={{ padding: 6 }}>{item.type||"N/A"}</td>
                        <td style={{ padding: 6 }}>{!item.description&&'INV/'}{item.InvoiceNo||item.invoice_id}</td>
                        <td style={{ padding: 6 }}>{item.quantity}</td>
                        <td style={{ padding: 6 }}>{item.InKg} {!item.description&&'Kg'}</td>
                        <td style={{ padding: 6 }}>{item.IN}</td>
                        <td style={{ padding: 6 }}>{item.OUT}</td>
                        <td style={{ padding: 6 }}>{item.stock} {'Kg'}</td>
                        <td style={{ padding: 6 }}>{item.balance}</td>
                        {/* <td style={{ padding: 6 }}><button style={{ color: 'red', border: '1px solid #ccc',padding:"4px" }} onClick={()=>handledelete(item)}>delete</button></td> */}
                     </tr>
                    )})}
            </tbody>
            </table>

              </div>
    
        </div>
  )
}

export default Transaction

  