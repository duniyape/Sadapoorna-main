import React, { useState } from 'react';
import {  PDFViewer, Document, Page, Text, View, Image } from '@react-pdf/renderer';
import moment from 'moment';
import { child, push, ref, runTransaction, set, update } from 'firebase/database';
import Cookies from 'js-cookie';
import Swal from 'sweetalert2';
import { pdf } from '@react-pdf/renderer';
import axios from 'axios';
import logo from '../../assets/logo.png'
import duniyape from '../../assets/duniyalogo.png'

import { useEffect } from 'react';
import { database } from '../../Database/firebase';
import { useLoader } from '../../loader/LoaderContext';
import { stockMovement } from '../StockMovementhandler';
import Advance_Payment from '../vendor/Advance_payment';
import { updateStockMovement } from '../operations/updateStockMovement';

const phoneNumberId=586145987925206
const accessToken='EAA6rtuUkSgIBOw1ZBKc0daGfX8SSbt86QetCckUtCodtMy2ZA44d9e0nrEUhZAsxaroHpX1217ROdLpkDRD1RwKa0VWMzgy5eMfIBv4WN1CYhXnAfXx7psCzgZB2xJkEZABscWDYYsKRwBHXMnfBdT905ZCLklGOnXS8tCaqsDGpoK7s5XlkOxgh4udFz67qw5aQZDZD'
    
const Purchase_Invoice = ({parentdata,close}) =>{
    const [data, setdata] = useState({...parentdata})
    const { showLoader, hideLoader } = useLoader();
    const [gstreport, setgstreport] = useState([])

useEffect(() => {
  const gstSummary = {};

  data.items.forEach((item) => {
    const gstRate = item.pkg > 25 ? 0 : item.gst || 0;
    const gstPercent = Number(gstRate);
    const amount = Number(item.amount);
    const gstType = data.gstType || "inclusive"; // default type

    if (!gstSummary[gstRate]) {
      gstSummary[gstRate] = {
        taxableAmount: 0,
        gstAmount: 0,
        cgst: 0,
        sgst: 0,
        exempted: gstPercent === 0,
      };
    }

    if (gstPercent === 0) {
      // Exempted: treat full amount as taxable (no GST)
      gstSummary[gstRate].taxableAmount += amount;
    } else {
      if (gstType === "inclusive") {
        // ✅ Inclusive GST: amount already includes GST
        const taxable = amount / (1 + gstPercent / 100);
        const gstAmount = amount - taxable;
        const halfGST = gstAmount / 2;

        gstSummary[gstRate].taxableAmount += taxable;
        gstSummary[gstRate].gstAmount += gstAmount;
        gstSummary[gstRate].cgst += halfGST;
        gstSummary[gstRate].sgst += halfGST;
      } else {
        // ✅ Exclusive GST: GST to be added over taxable amount
        const gstAmount = (amount * gstPercent) / 100;
        const halfGST = gstAmount / 2;
        const totalWithGST = amount + gstAmount;

        gstSummary[gstRate].taxableAmount += amount;
        gstSummary[gstRate].gstAmount += gstAmount;
        gstSummary[gstRate].cgst += halfGST;
        gstSummary[gstRate].sgst += halfGST;
        gstSummary[gstRate].totalWithGST =
          (gstSummary[gstRate].totalWithGST || 0) + totalWithGST;
      }
    }
  });

  const summaryEntries = Object.entries(gstSummary);
    // ✅ Calculate total GST amount across all rates
    if(data.gstType==="exclusive"){
    const totalGST = summaryEntries.reduce(
      (acc, [rate, summary]) => acc + summary.gstAmount,
      0
    );
    let updatedData={...data}
    updatedData.gstAmount=totalGST
    updatedData.balance+=totalGST
    setdata(updatedData)
  }
  console.log(summaryEntries,gstSummary);
  setgstreport(summaryEntries);

}, [parentdata]);


// Fill empty rows
const getFilledItems = (items, targetRows = 12) => {
    const filled = [...items];
    while (filled.length < targetRows) {
      filled.push({
        description: '',
        hsn: '',
        bags: '',
        pkg: '',
        qty: '',
        rate: '',
        per: '',
        amount: ''
      });
    }
    return filled;
  };

  const filledItems = getFilledItems(data.items);
    function convertToIndianWords(num) {
      const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
      const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
                    'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    
      if (num === 0) return 'zero';
    
      const getWords = (n) => {
        if (n < 10) return ones[n];
        if (n < 20) return teens[n - 10];
        if (n < 100) return `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim();
        return '';
      };
    
      let output = '';
      if (num >= 10000000) {
        output += getWords(Math.floor(num / 10000000)) + ' crore ';
        num %= 10000000;
      }
      if (num >= 100000) {
        output += getWords(Math.floor(num / 100000)) + ' lakh ';
        num %= 100000;
      }
      if (num >= 1000) {
        output += getWords(Math.floor(num / 1000)) + ' thousand ';
        num %= 1000;
      }
      if (num >= 100) {
        output += getWords(Math.floor(num / 100)) + ' hundred ';
        num %= 100;
      }
      if (num > 0) {
        output += 'and ' + getWords(num);
      }
      let str=output.trim()
      const words= str
      .split(" ")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
      return words;
    }



  const updateRetailer = async () => {
      // setpayment(false)
      showLoader()
      try {
          const newPostKey = data.id?data.id:push(child(ref(database), 'Purchase/')).key;
          const result=await stockMovement({items:data.items,type:'purchase',invoice_id:data.invoiceNo,invoiceNo:data.invoiceNo});
          await updateStockMovement(data.items, "purchase", "VEND#123");
          if (result.error) {
              console.error("Failed:", result);
                    Swal.fire({
                    title: "Error!",
                    text: "Something went wrong!",
                    icon: "error"
                    });
            } else {
                console.log("Success:", result);
                const newLedgerRef = push(ref(database, "ledgers"));
                const gstAmount = gstreport.reduce((sum, [rate, details]) => sum + details.gstAmount, 0);
                const purchaseamt = data.total;
                const Total = data.total + gstAmount;
                    const ledgerData = {
                  id: newLedgerRef.key,
                  date: new Date().toISOString(),
                  dr: [
                    {
                      ledger: "A6", particular: `advance paid - INV/${data.invoiceNo}`,amt: data.advance,
                    },
                     {
                      ledger: "A5",particular: `Goods purchased - INV/${data.invoiceNo}`,amt: purchaseamt.toFixed(2),
                    },
                    {
                      ledger: "A9", // GST ITC ledger
                      particular: `GST on Purchase - INV/${data.invoiceNo}`,
                      amt: gstAmount.toFixed(2), // GST portion
                    }
                  ],
                  cr: [
                   {
                      ledger: "A11", particular: `Advance Adjusted - INV/${data.invoiceNo}`,amt: data.advance,
                    },
                    {
                      ledger: "A6", particular: `Goods purchased  - INV/${data.invoiceNo}`,amt: data.balance.toFixed(2),
                    },
                  ],
                  customer_id: data.contact,
                  total_amount: data.balance,
                  // vendor_name: optional
                };
                    await set(newLedgerRef, ledgerData);
                    await runTransaction(ref(database, `vendors/${data.contact}/balance`), (currentBalance) => {
                      return (currentBalance || 0) + data.total;
                    });
                    await update(ref(database, 'Purchase/'+ newPostKey+'/'),{...data,date:new Date(),status:'Confirmed',associate:Cookies.get("user"),id:newPostKey,gstreport})
                     Swal.fire({
                    title: "Approved!",
                    text: "Stock Updated successfully.",
                    icon: "success"
                    });   
                    close()
            }
        
      } catch (error) {
        alert("Error updating retailer:", error);
      }finally{
        hideLoader()
      }
    };


      //   if(payment){
      //   return <Advance_Payment id={data.contact} advance={data.advance}  close={()=>setpayment(false)} paid={()=>updateRetailer()}/>
      // }

    return (
  <div style={{width:"80vw",height:'99vh',margin:"auto"}}>
    <PDFViewer width="100%" height="90%">
        <Document>
            <Page size="A4" style={{ padding: 20, fontSize: 10, fontFamily: 'Helvetica',position:'relative' }}>
            <Image style={{width:100,position:'absolute',top:15,left:27}} src={logo} alt="logo..."/>

            <Text style={{ fontSize: 10, textAlign: 'center', marginBottom: 2,fontWeight:'bold' }}>
               PURCHASE INVOICE
            </Text>
            <Text style={{ fontSize: 8, textAlign: 'center', marginBottom: 6}}>
                Subject to BHOPAL JURIDICTION
            </Text>
            <View style={{flexDirection:"row",justifyContent:'space-between'}}>
                    <Text>GSTIN: 23AFNFS7799Q1ZM</Text>
                    <Text>9977233055,7553524977</Text>
            </View>

            <Text style={{ fontSize: 14, textAlign: 'center',borderBottom:'1px solid black', marginBottom: 6, textTransform: 'uppercase',fontWeight:'bold'  }}>
                SADAPOORNA TRADERS
            </Text>

            {/* Basic Info */}
            <View style={{flexDirection:"row",borderBottom:'1px solid black'}}>
            <View style={{width:'50%',padding:"5px 10px 5px 0px" }}>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >Seller</Text>  
                        <Text style={{width:'80%'}}>: {data.owner}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >Address</Text>  
                        <Text style={{width:'80%'}}>: {data.address}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >State</Text>  
                        <Text style={{width:'80%'}}>: {data.state}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >Contact</Text>  
                        <Text style={{width:'80%'}}>: {data.contact}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >GSTIN</Text>  
                        <Text style={{width:'80%'}}>: {data.gstin}</Text>   
                    </View>
                    
                </View>
              
                <View style={{flexDirection:"row",padding:"5px 0px 5px 10px" }}>
                    <View style={{ marginBottom: 6,marginRight:5}}>
                        <Text>Invoice No</Text>
                        <Text>Date</Text>
                    </View>
                    <View style={{ marginBottom: 6 }}>
                        <Text>: {data.invoiceNo}</Text>
                        <Text>: {moment(data.billingdate).format("DD-MM-YYYY")}</Text>
                    </View>
                </View>
                </View>
            <View style={{flexDirection:"row",borderBottom:'1px solid black',marginBottom:5}}>
                <View style={{flexDirection:"row",width:"50%",padding:"5px 10px 5px 0px" }}>
                    <View style={{ marginBottom: 6,marginRight:5}}>
                        {data.truckNumber&&<Text>Truck Number</Text>}
                        {data.driverName&&<Text>Truck Driver Name</Text>}
                        {data.driverLicense&&<Text>Driver Licence Number</Text>}
                        {data.truckOwner&&<Text>Truck Owner Name</Text>}
                        {data.garage&&<Text>Garage Name</Text>}
                        {data.driverContact&&<Text>Driver Contact</Text>}
                        {data.ownerContact&&<Text>Owner Contact</Text>} 
                    </View>
                    <View style={{ marginBottom: 6 }}>
                        {data.truckNumber&&<Text>: {data.truckNumber}</Text>}
                        {data.driverName&&<Text>: {data.driverName}</Text>}
                        {data.driverLicense&&<Text>: {data.driverLicense}</Text>}
                        {data.truckOwner&&<Text>: {data.truckOwner}</Text>}
                        {data.garage&&<Text>: {data.garage}</Text>}
                        {data.driverContact&&<Text>: {data.driverContact}</Text>}
                        {data.ownerContact&&<Text>: {data.ownerContact}</Text>} 
                    </View>
                </View>
                <View style={{flexDirection:"row",width:"50%",padding:"5px 0px 5px 10px" }}>
                    <View style={{ marginBottom: 6,marginRight:5}}>
                        {data.mandiAnugya&&<Text>Mandi Anugya</Text>}
                        {data.permitNo&&<Text>Permit No</Text>}
                        {data.insDecNo&&<Text>Ins Dec No</Text>}
                        {data.broker&&<Text>Broker</Text>}
                        {/* {data.frightAmount&&<Text>Fright Amount</Text>}
                        {data.lessAdvance&&<Text>Less Advance</Text>}
                        {data.balanceAmount&&<Text>Bal. Amount</Text>} */}
                    </View>
                    <View style={{ marginBottom: 6 }}>
                        {data.mandiAnugya&&<Text>: {data.mandiAnugya} </Text>}
                        {data.permitNo&&<Text>: {data.permitNo}</Text>}
                        {data.insDecNo&& <Text>: {data.insDecNo}</Text>}
                        {data.broker&&<Text>: {data.broker}</Text>}
                        {/* {data.frightAmount&&<Text>: {data.frightAmount}</Text>}
                        {data.lessAdvance&&<Text>: {data.lessAdvance}</Text>}   
                        {data.balanceAmount&&<Text>: {data.balanceAmount}</Text>}     */}
                    </View>
                </View>
            </View>
     
            {/* Table Header */}
            <View style={{
                display: 'table',
                width: 'auto',
                borderStyle: 'solid',
                borderWidth: 1,
                borderRightWidth: 0,
                borderBottomWidth: 1,
                marginTop: 10,
            }}>
                <View style={{ flexDirection: 'row', }}>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '5%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>No</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '50%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Description</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '14%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>HSN</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '14%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Bags</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '14%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Package (Kg)</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '14%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Quantity (Kg)</Text>
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '14%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Rate</Text>
                {/* <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '8%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Per</Text> */}
                <Text style={{borderStyle: 'solid',borderBottomWidth: 1, borderRightWidth: 1, width: '20%',textAlign: 'center', fontWeight: 'bold',padding: 3}}>Amount</Text>
                </View>

                {/* Table Rows */}
               
               {filledItems.map((item,index)=>( <View key={index}  style={{ flexDirection: 'row' }}>
                    <Text  style={{width:"5%",minHeight:16,borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.description&&index+1}</Text>
                    <Text  style={{width:"50%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'left',padding: 3}}>{item.description} {item.description&&`- ${item.pkg}kg `}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.hsn}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.bags}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.pkg}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.qty}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.rate}</Text>
                    {/* <Text  style={{width:"8%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'center',padding: 3}}>{item.description&&(item.per==="1"?"Kg":item.per==="100"?"Quintal":"Ton")}</Text> */}
                    <Text  style={{width:"20%",borderStyle: 'solid',borderRightWidth: 1, textAlign: 'right',padding: 3}}>{item.amount&&parseInt(item.amount).toFixed(2)}</Text>
                </View>))}
                <View style={{ flexDirection: 'row' }}>
                    <Text  style={{width:"5%",minHeight:16,borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}></Text>
                    <Text  style={{width:"50%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'left',padding: 3}}>Total</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}></Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}>{data.totalbags}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}></Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}>{data.totalqty}</Text>
                    <Text  style={{width:"14%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}></Text>
                    {/* <Text  style={{width:"8%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'center',padding: 3}}></Text> */}
                    <Text  style={{width:"20%",borderStyle: 'solid',borderTopWidth: 1,borderRightWidth: 1, textAlign: 'right',padding: 3}}>{parseInt(data.total).toFixed(2)}/-</Text>
                </View>
            </View>
  <View style={{flexDirection:'row',justifyContent:"space-between",marginTop: 10,gap:20}}>
          <View style={{flex:3}}>
          
              {/* Table Header */}
         <View style={{
          display: "flex",
          flexDirection: "row",
          borderWidth: 1,
          borderColor: "#000",
          fontSize: 8,
          fontWeight: "bold",
          marginTop:3
        }}>
          <Text style={{ flex: 1, padding: 5, borderRightWidth: 1 }}>GST %</Text>
          <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>Taxable Amount</Text>
          <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>GST Amount</Text>
          <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>CGST</Text>
          <Text style={{ flex: 2, padding: 5 }}>SGST</Text>
        </View>

        {/* Table Rows */}
         {gstreport.map(([rate, data], i) => (
         <View key={i} style={{
    display: "flex",
    flexDirection: "row",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#000",
    fontSize: 10
  }}>
    <Text style={{ flex: 1, padding: 5, borderRightWidth: 1 }}>{rate === "0" ? "Exempted" : `${rate}%`}</Text>
    <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>{data.taxableAmount.toFixed(2)}</Text>
    {data.exempted ? (
      <>
        <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>-</Text>
        <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>-</Text>
        <Text style={{ flex: 2, padding: 5 }}>-</Text>
      </>
    ) : (
      <>
        <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>{data.gstAmount.toFixed(2)}</Text>
        <Text style={{ flex: 2, padding: 5, borderRightWidth: 1 }}>{data.cgst.toFixed(2)}</Text>
        <Text style={{ flex: 2, padding: 5 }}>{data.sgst.toFixed(2)}</Text>
      </>
    )}
  </View>
))}
</View>
{data.gstType==="exclusive"&&<View style={{flex:1,marginRight:5,gap:5}}>
        <View style={{flexDirection:'row',justifyContent:'space-between'}}>
            <Text>Total:</Text>
            <Text style={{fontWeight:'bold'}}>{(data.total).toFixed(2)}/-</Text>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',borderBottom:"1px solid black" }}>
            <Text>GST Amt:</Text>
            <Text style={{fontWeight:'bold'}}>{(Number(data.gstAmount||0)).toFixed(2)}/-</Text>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',borderBottom:"1px solid black"}}>
            <Text>Net Amt:</Text>
            <Text style={{fontWeight:'bold'}}>{(data.balance).toFixed(2)}/-</Text>
        </View>
</View>}
</View>
  {/* Total Amount */}
            {/* <View style={{flexDirection:'row',justifyContent:"space-between",marginTop: 12}}>
                <View style={{flexDirection:'row' }}>
                    <Text>Total Amount:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.total}/-</Text>
                </View>
                <View style={{flexDirection:'row' }}>
                    <Text>Received Amount:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.advance}/-</Text>
                </View>
                <View style={{flexDirection:'row' }}>
                    <Text>Balance Amount:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.balance}/-</Text>
                </View>
            </View> */}
            {/* <View style={{flexDirection:'row',justifyContent:"space-between",marginTop: 12 ,borderBottom:"1px solid black" ,borderTop:"1px solid black",padding:"8px 0"}}>
                <View style={{flexDirection:'row' }}>
                    <Text>Fright Amount:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.frightAmount||0}/-</Text>
                </View>
                <View style={{flexDirection:'row' }}>
                    <Text>Fright Advance:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.lessAdvance||0}/-</Text>
                </View>
                <View style={{flexDirection:'row' }}>
                    <Text>Fright Balance:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.balanceAmount}/-</Text>
                </View>
            </View> */}
            <View style={{ marginTop: 12,flexDirection:'row' }}>
                    <Text>Total Balance:</Text>
                    <Text style={{fontWeight:'bold'}}>{data.balance}/-</Text>
                </View>
            <View style={{flexDirection:'row' }}>
                <Text>Balance Amt In Words:</Text>
                <Text style={{fontWeight:'bold'}}>INR {convertToIndianWords(data.balance)} Only</Text>
            </View>

            {/* Bank Details */}
            <View style={{ margin: "6px 0" ,borderBottom:"1px solid black",borderTop:"1px solid black",padding:"8px 0" }}>
                <Text>Please deposit cheque in your city</Text>
                <Text>Bank: Indian Overseas Bank, Branch: Arera Colony, A/C: 372802000000555  IFSC: IOBA0003728</Text>
                <Text></Text>
            </View>

            {/* Footer Signature */}
            <View style={{flexDirection:'row',justifyContent:"space-between"}}>
                <View style={{width:"60%"}} >
                    <Text style={{fontWeight:'bold'}}>Terms & Condition :</Text>
                    <Text>1. We will not be responsible after goods are despatchd from Godown.</Text>
                    <Text>2. Payment should be made within 7 days otherwise Interest @24% P.A. will be charged from the date of bill.</Text>
                    <Text>3. Payment should be made on our demand.</Text>
                </View>
                <View style={{ textAlign: 'right' }}>
                    <Image style={{width:75,marginTop:-10,marginBottom:-10,transform:"rotate(-10)"}} src="/sign.png"/>
                    <Text>For Sadapoorna</Text>
                    <Text style={{ marginTop: 4 }}>(Authorised Signatory)</Text>
                </View>
            </View>
            <View style={{flexDirection:'row', alignItems: 'center', marginTop: 10,fontSize:8 }}>
                     <Text>
                        * This is a computer-generated Bill And managed by
                      </Text>
                       <Image
                        style={{
                          width: 60,
                        }}
                        src={duniyape} // Ensure this is an accessible path or a base64 string
                      />
                      
                    </View>
           

            </Page>
        </Document>
    </PDFViewer>
    <div style={{display:'flex',gap:20,justifyContent:'center'}}>
        <button onClick={close} style={{padding:"7px 15px",background:"red",border:"none",borderRadius:15,color:"white"}}>X Close</button>
        <button  onClick={updateRetailer} style={{padding:"7px 15px",background:"green",border:"none",borderRadius:15,color:"white"}}>Proceed</button>
    </div>

  </div>
)};

export default Purchase_Invoice;

