import { pdf } from '@react-pdf/renderer';
import { get, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { database } from '../../Database/firebase';
import DownloadPdf from '../DownloadPdf';
import { useLoader } from '../../loader/LoaderContext';
import Return_Download from '../PDF/Return_Download';

const BillDownload = () => {
    const { id } = useParams();
  const {hideLoader,showLoader} = useLoader() 
  const [Data, setData] = useState('')
  const [loading, setLoading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  useEffect(() => {
   (async()=>{
    showLoader()
    try {
    const retailerRef = ref(database, 'retailers/' + id);
    const snapshot = await get(retailerRef);

    if (snapshot.exists()) {
      const data = snapshot.val();
      console.log("Retailer Data:", data);
      setData(data)
    } else {
      console.log("No data available for this retailer.");
      return null;
    }
  } catch (error) {
    console.error("Error fetching retailer data:", error);
    return null;
  }finally{
    hideLoader()
  }
   })()
  }, [id])
  
 const handleDownload = async () => {
    setLoading(true);
    setDownloaded(false);

    try {
      const blob = await pdf(Data.status==="Returned"?<Return_Download data={Data} />:<DownloadPdf data={Data} type="sale" />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'invoice.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloaded(true);
    } catch (error) {
      console.error('Failed to download PDF:', error);
    } finally {
      setLoading(false);
    }
  };
  if(!Data){
    return <h1>Internal Server Error</h1>
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Download Your Bill</h2>
      <p style={styles.text}>Click the button below to download your bill.</p>
      <button onClick={handleDownload} style={styles.button} disabled={loading} >
         <i className='fa fa-download' style={{marginRight:5}}/>
         {loading ? 'Downloading...' : 'Download Bill'}
       </button>
    {downloaded && !loading && (
        <p style={{ color: 'green', marginTop: 20 }}>✅ PDF Downloaded Successfully!</p>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: 30,
    textAlign: 'center',
    maxWidth: 500,
    margin: '50px auto',
    border: '1px solid #ccc',
    borderRadius: 12,
    backgroundColor: '#f9f9f9',
  },
  heading: {
    marginBottom: 10,
    color: '#333',
  },
  text: {
    marginBottom: 20,
    color: '#666',
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontWeight: 'bold',
    cursor: 'pointer',
  },

};

export default BillDownload;
