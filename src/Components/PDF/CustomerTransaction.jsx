
    const customerData = {
        name: "Dhupa samsan",
        balance: 7968,
        contact: "9131037870",
        createdAt: "2025-09-10T07:37:23.348Z", // Used in header
        shop: "Rahul kirana Store",
        state: "Madhya Pradesh",
        location: { lat: 23.2109655, lng: 77.3594763 },
        owner: "Rahul",
        type: "Retailer",
        gstin: "No",
        customerId: "CUST001", // NEW: Added Customer ID
    };

    const transactionData = [
        { date: '2025-05-01', particular: 'Opening Balance', dr_amt: '0.00', cr_amt: '0.00', balance: 0 },
        { date: '2025-11-10', particular: 'Goods Sold - INV/247', dr_amt: '1250.00', cr_amt: '0.00', balance: 1250 },
        { date: '2025-11-11', particular: 'Goods Sold - INV/249', dr_amt: '750.00', cr_amt: '0.00', balance: 2000 },
        { date: '2025-11-18', particular: 'Payment Received - Pankaj Ji', dr_amt: '0.00', cr_amt: '100.00', balance: 1900 },
        { date: '2025-11-19', particular: 'Goods Sold - INV/250', dr_amt: '6100.00', cr_amt: '0.00', balance: 8000 },
        { date: '2025-11-20', particular: 'Payment Received - Cash', dr_amt: '0.00', cr_amt: '32.00', balance: 7968 }
    ];

import React, { useState } from 'react';
import {  PDFViewer, Document, Page, Text, View, Image,StyleSheet } from '@react-pdf/renderer';
import moment from 'moment';
// import { useLoader } from '../loader/LoaderContext';
import { pdf } from '@react-pdf/renderer';
import axios from 'axios';
import logo from '../../assets/logo.png'
import duniyape from '../../assets/duniyalogo.png'
import { useEffect } from 'react';

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    backgroundColor: "#1f2937", // gray-800
    color: "white",
    fontWeight: "bold",
    borderBottom: "1px solid #9ca3af",
    fontSize: 10,
    alignItems: "center"
  },
  cellDate: { width: "15%", padding: 6, textAlign: "center" },
  cellParticular: { width: "40%", padding: 6 },
  cellDebit: { width: "15%", padding: 6, textAlign: "right" },
  cellCredit: { width: "15%", padding: 6, textAlign: "right" },
  cellBalance: {
    width: "15%",
    padding: 6,
    textAlign: "right",
    backgroundColor: "#4338ca" // indigo-700
  },
});

const TableHeader = () => (
  <View style={styles.headerRow}>
    <Text style={styles.cellDate}>DATE</Text>
    <Text style={styles.cellParticular}>PARTICULAR</Text>
    <Text style={styles.cellDebit}>DEBIT</Text>
    <Text style={styles.cellCredit}>CREDIT</Text>
    <Text style={styles.cellBalance}>BALANCE </Text>
  </View>
);

const TableRow = ({ transaction, index }) => (
  <View
    style={{
      flexDirection: "row",
      borderBottom: "1px solid #e5e7eb",
      fontSize: 10,
      alignItems: "center",
      backgroundColor: index % 2 === 0 ? "white" : "#f9fafb", // alternating row
    }}
  >
    <Text style={styles.cellDate}>{new Date(transaction.date).toLocaleDateString('en-GB')}</Text>
    <Text style={styles.cellParticular}>{transaction.particular}</Text>

    <Text style={styles.cellDebit}>
      {parseFloat(transaction.dr_amt || 0).toFixed(2)}
    </Text>

    <Text style={styles.cellCredit}>
      {parseFloat(transaction.cr_amt || 0).toFixed(2)}
    </Text>

    <Text
      style={{
        ...styles.cellBalance,
        backgroundColor: "#eff6ff", // blue-50
        fontWeight: "bold",
        color: "#374151",
      }}
    >
      {parseFloat(transaction.balance).toFixed(2)}
    </Text>
  </View>
);


const Invoice = ({data,back,transactions}) =>{
   console.log("data in invoice pdf...",data,transactions)
   const amt = transactions[transactions.length - 1]?.balance || 0;

    return (
  <div className='bg-white shadow-lg' style={{width:"80%",height:'70vh',margin:"auto"}}>
    <PDFViewer width="100%" height="100%">
        <Document>
            <Page size="A4" style={{ padding: 20, fontSize: 10, fontFamily: 'Helvetica',position:'relative' }}>
            <Image style={{width:100,position:'absolute',top:15,left:27}} src={logo} alt="logo..."/>

            <Text style={{ fontSize: 10, textAlign: 'center', marginBottom: 2,fontWeight:'bold' }}>
                STATEMENT OF ACCOUNT
            </Text>
            <Text style={{ fontSize: 8, textAlign: 'center', marginBottom: 6}}>
                Subject to BHOPAL JURISDICTION
            </Text>
            <View style={{flexDirection:"row",justifyContent:'space-between'}}>
                    <Text>GSTIN: 23AFNFS7799Q1ZM</Text>
                    <Text>9977233055,7553524977</Text>
            </View>

            <Text style={{ fontSize: 14, textAlign: 'center',borderBottom:'1px solid black', marginBottom: 6, textTransform: 'uppercase',fontWeight:'bold'  }}>
                SADAPOORNA TRADERS
            </Text>

            {/* Basic Info */}
            <View style={{flexDirection:"row",borderBottom:'1px solid black',marginBottom:5}}>
            <View style={{width:'50%',padding:"5px 10px 5px 0px" }}>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >To</Text>  
                        <Text style={{width:'80%',fontWeight:'bold'}}>: {data.shop||data.owner}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >Address</Text>  
                        <Text style={{width:'80%',fontWeight:'bold'}}>: {data.address}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >State</Text>  
                        <Text style={{width:'80%',fontWeight:'bold'}}>: {data.state}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >Contact</Text>  
                        <Text style={{width:'80%',fontWeight:'bold'}}>: {data.contact}</Text>   
                    </View>
                    <View style={{flexDirection:"row",width:"100%" }}>
                        <Text style={{width:"20%"}} >GSTIN</Text>  
                        <Text style={{width:'80%',fontWeight:'bold'}}>: {data.gstin}</Text>   
                    </View>
                    
                </View>
              
                <View style={{flexDirection:"row",padding:"5px 0px 5px 10px" }}>
                    <View style={{ marginBottom: 6,marginRight:5}}>
                        <Text>Customer ID</Text>
                        <Text>Date</Text>
                        <Text>Due Amount</Text>
                    </View>
                    <View style={{ marginBottom: 6,fontWeight:'bold' }}>
                        <Text>: {data.cid||data.contact}</Text>
                        <Text>: {moment().format("DD-MM-YYYY")}</Text>
                        <Text>: {amt.toFixed(2)}</Text>
                    </View>
                </View>
                </View>

     
           {/* Transaction Table */}
            <div className="border border-gray-300 rounded-md overflow-hidden shadow-md">
                <TableHeader />
                 {transactions.map((t, index) => (
                    <TableRow key={index} transaction={t} index={index} /> 
                ))}
            </div>
           {/* <View style={{flexDirection:'row', alignItems: 'center', marginTop: 10,fontSize:8 }}>
            
         <Text>
            * This is a computer-generated Statement And managed by
          </Text>
           <Image
            style={{
              width: 50,
            }}
            src={duniyape} // Ensure this is an accessible path or a base64 string
          />
        </View> */}

            </Page>
        </Document>
    </PDFViewer>
    <div style={{display:'flex',gap:20,justifyContent:'center',margin:10}}>
        <button onClick={back} style={{padding:"7px 15px",background:"red",border:"none",borderRadius:15,color:"white"}}>X Close</button>
    </div>

  </div>
)};

export default Invoice;

