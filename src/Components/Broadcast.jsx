import React, { useEffect, useState } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { Link } from "react-router";
import { push,ref,onValue,get, update} from "firebase/database";
import { database } from "../Database/firebase";
import { useLoader } from "../loader/LoaderContext";

const Broadcast = () => {
  const [recipients, setRecipients] = useState("");
  const [template, settemplate] = useState("");
  const [message, setMessage] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [users, setusers] = useState([])
  const [associates, setassociates] = useState([])
  const [Toast, setToast] = useState('Send Broadcast')
  const [selectedFile, setSelectedFile] = useState(null);
  const { showLoader, hideLoader } = useLoader();
  const [previewUrl, setPreviewUrl] = useState(null);
  const phoneNumberId=670517682822062
  const accessToken='EAA6rtuUkSgIBOw1ZBKc0daGfX8SSbt86QetCckUtCodtMy2ZA44d9e0nrEUhZAsxaroHpX1217ROdLpkDRD1RwKa0VWMzgy5eMfIBv4WN1CYhXnAfXx7psCzgZB2xJkEZABscWDYYsKRwBHXMnfBdT905ZCLklGOnXS8tCaqsDGpoK7s5XlkOxgh4udFz67qw5aQZDZD'
    

    const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {

    if (!selectedFile) {
      alert('Please select an image first');
      return;
    }
    showLoader()
    try {
      // === 1. Upload image to WhatsApp Cloud API ===
      const uploadUrl = `https://graph.facebook.com/v22.0/${phoneNumberId}/media`;
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('messaging_product', 'whatsapp');
      formData.append('type', selectedFile.type); // e.g., image/jpeg

      const uploadResp = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        body: formData
      });

      const uploadData = await uploadResp.json();
      if (!uploadResp.ok) {
        console.error('Upload failed:', uploadData);
        alert('Image upload failed');
        return;
      }

      const mediaId = uploadData.id;
      console.log('Image uploaded, media ID:', mediaId);
      return mediaId
    } catch (error) {
      console.error('Error:', error);
      alert('Something went wrong!');
    }finally{
      hideLoader()
    }
  };

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

const sendBroadcast = async () => {
  const numbers = recipients.split(",").map((num) => num.trim());

  let url = "";
  if (previewUrl) {
    url = await handleUpload();
  }

  // if (!url && !message) {
  //   alert("Message is required!");
  //   return;
  // }

  showLoader();

  const batchSize = 20; // send 20 numbers in parallel
  const delayMs = 1000; // wait 1 sec between batches

  try {
    for (let i = 0; i < numbers.length; i += batchSize) {
      const batch = numbers.slice(i, i + batchSize);

      try {
        // run the batch in parallel
        await Promise.all(
          batch.map(async (number) => {
            setToast(`Sending to ${number}...`);

            const messageData = {
              messaging_product: "whatsapp",
              to: `91${number}`,
              type: "template",
              template: {
                name: "text_me",
                language: { code: "en" },
                components: [
                  {
                    type: "body",
                    parameters: [{ type: "text", text: message }],
                  },
                ],
              },
            };

            const imagedata = {
              messaging_product: "whatsapp",
              to: `91${number}`,
              type: "template",
              template: {
                name: template,
                language: { code: "hi" },
                components: [
                  {
                    type: "header",
                    parameters: [{ type: "image", image: { id: url } }],
                  },
                  { type: "body", parameters: [] },
                ],
              },
            };

            const payload = {
                      messaging_product: "whatsapp",
                      to: `91${number}`,
                      type: "template",
                      template: {
                        name: template,
                        language: {
                          code: "hi"
                        },
                        components: [
                          {
                            type: "body",
                            parameters: []
                         }
                        ]
                      }
                    }

            await axios.post(
              `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`,
              url ? imagedata : payload,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  "Content-Type": "application/json",
                },
              }
            );

            console.log(`✅ Sent to ${number}`);
          })
        );
      } catch (error) {
        const errMsg = error.response?.data?.error?.message;

        if (errMsg && errMsg.includes("Template name does not exist in the translation")) {
          alert("❌ Template not exists! Broadcast stopped.");
        } else {
          alert("❌ Error occurred, broadcast stopped.");
        }

        throw new Error("Abort Broadcast"); // stop everything
      }

      if (i + batchSize < numbers.length) {
        console.log("⏳ Waiting before next batch...");
        await delay(delayMs);
      }
    }

    alert("✅ Broadcast Sent!");
  } catch (e) {
    console.log("⛔ Broadcast aborted:", e.message);
  } finally {
    hideLoader();
    setToast("Send Broadcast");
  }
};





  const getlistdata = async () => {
    const usersRef = ref(database, "customers");
    // Fetch all users
    onValue(usersRef, async (snapshot) => {
    const usersData = Object.values(snapshot.val());
    const uniqueContacts = Array.from(
        new Map(usersData.map(contact => [contact.contact, contact])).values()
        );
     const updatedUsers = uniqueContacts.map(user => {
      if (!user.hasOwnProperty("type")) {
        return { ...user, type: "Retailer" };
      }
      return user;
    });
    setusers(updatedUsers);
    console.log(updatedUsers)
    });

    const AssociateRef = ref(database, "users");
    const snapshot= await get(AssociateRef)
    if(snapshot.exists()){
        const usersData = Object.values(snapshot.val());
        const uniqueContacts = Array.from(
        new Map(usersData.filter(item=>item.approved===true && item.contact).map(contact => [contact.contact, contact])).values()
        );
    setassociates(uniqueContacts);
    console.log(uniqueContacts)
    }
   
  };
      useEffect(() => {
          getlistdata()
        }, []);



 const [checked, setChecked] = useState(false);
 const [checked2, setChecked2] = useState(false);
 const [checked3, setChecked3] = useState(false);

  const handleChange = () => {
    setChecked(!checked);
  };

  useEffect(() => {
    let arr=[]
    if (checked) {
        arr = [...users.filter(item=>item.type==="Customer")]
    }
    if (checked2) {
        arr=[...arr,...users.filter(item=>item.type==="Retailer")]
    }
    if (checked3) {
        arr=[...arr,...associates]
    }
    const numbersString = arr.map(item => item.contact).join(", ");
    setRecipients(numbersString)
  }, [checked,checked2])


  const [selectedUsers, setSelectedUsers] = useState([]);

  const handleCheckboxChange = (userName, isChecked) => {
    setSelectedUsers((prev) =>
      isChecked ? [...prev, userName] : prev.filter((name) => name !== userName)
    );
  };

  useEffect(() => {
    setRecipients(selectedUsers.length > 0 ? selectedUsers.join(", ") : "None")
  }, [selectedUsers])

   const [searchTerm, setSearchTerm] = useState(''); // ✅ Single search input state
      
        // Handle search input change
        const handleSearchChange = (e) => {
          setSearchTerm(e.target.value.toLowerCase());
        };
  
        const filteredAppointments = users.filter((item) => {
          const valuesToCheck = [
            item.owner?.toLowerCase(),
            item.shop?.toLowerCase(),
            item.contact?.toString(),
          ];
          // Check if any value matches searchTerm
          const matchesSearchTerm = searchTerm
            ? valuesToCheck.some((value) => value && value.includes(searchTerm.toLowerCase()))
            : true;
        
          return matchesSearchTerm;
        });
  
  return (
    <div style={{maxWidth: '960px', margin: '20px auto', padding: '20px',background:"white",borderRadius:5 ,fontSize:12}}>
      <h2 style={{ textAlign: "center" }}>WhatsApp Broadcast</h2>
    <div style={{display:"flex",alignItems:'center',gap:10,marginBottom:15}}>
      <input
        type="text"
        value={searchTerm}
        onChange={handleSearchChange}
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: "5px",
          border: "1px solid #ccc",
          outline: "none",
          backgroundColor:'white',
          color:'black'
        }}
        placeholder="Search by Name, Number..."
      />
       
      </div>

      {/* <div style={{ fontFamily: "Arial", padding: "0px 10px" }}>
      <label>
        <input style={{marginRight:5}} type="checkbox" checked={checked} onChange={handleChange} />
        All Users
      </label>
    </div> */}

    <div style={{margin:'10px 0',border:'1px solid grey' }}>
      <h2 style={{ fontSize: "12px", fontWeight: "bold",padding:'5px 10px', marginBottom: "5px",background:'#eee' }}>
        <label>
      </label>Select All Customers : {filteredAppointments.filter(item=>item.type==="Customer").length} </h2>
      <div style={{height:100,overflow:'auto',marginLeft:10}}>
        {filteredAppointments.filter(item=>item.type==="Customer").map((user) => (
          <label key={user.id} style={{ display: "block", marginBottom: "8px" }}>
            <input style={{marginRight:5}}
              type="checkbox"
              onChange={(e) => handleCheckboxChange(user.contact, e.target.checked)}
            />  {user.contact} - {user.owner}
          </label>
        ))}
      </div>
    </div>
    <div style={{margin:'10px 0',border:'1px solid grey' }}>
      <h2 style={{ fontSize: "12px", fontWeight: "bold",padding:'5px 10px', marginBottom: "5px",background:'#eee' }}>
        <label>
        <input style={{marginRight:5}} type="checkbox" checked={checked2} onChange={()=>setChecked2(!checked2)} />
      </label>Select All Retailers : {filteredAppointments.filter(item=>item.type==="Retailer").length}  </h2><div style={{height:100,overflow:'auto',marginLeft:10}}>
        {filteredAppointments.filter(item=>item.type==="Retailer").map((user) => (
          <label key={user.contact} style={{ display: "block", marginBottom: "8px" }}>
            <input style={{marginRight:5}}
              type="checkbox"
              onChange={(e) => handleCheckboxChange(user.contact, e.target.checked)}
            />  {user.contact} - {user.owner}
          </label>
        ))}
      </div>
    </div>
    <div style={{margin:'10px 0',border:'1px solid grey' }}>
      <h2 style={{ fontSize: "12px", fontWeight: "bold",padding:'5px 10px', marginBottom: "5px",background:'#eee' }}>
        <label>
        <input style={{marginRight:5}} type="checkbox" checked={checked3} onChange={()=>setChecked3(!checked3)} />
      </label>Select All Associates : {associates.length} </h2><div style={{height:100,overflow:'auto',marginLeft:10}}>
        {associates.map((user) => (
          <label key={user.contact} style={{ display: "block", marginBottom: "8px" }}>
            <input style={{marginRight:5}}
              type="checkbox"
              onChange={(e) => handleCheckboxChange(user.contact, e.target.checked)}
            />  {user.contact} - {user.name}
          </label>
        ))}
      </div>
    </div>

    

      <div style={{ marginBottom: "10px" }}>
        <label>Recipients (comma-separated):</label>
        <input
          type="text"
          value={recipients}
          onChange={(e) => setRecipients(e.target.value)}
          placeholder="Ex: 918XXXXX, 917XXXXX"
          style={{ width: "100%", padding: "8px", marginTop: "5px" }}
        />
      </div>
      <div style={{ marginBottom: "10px" }}>
        <label>Message Template Name:</label>
        <input
          type="text"
          value={template}
          onChange={(e) => settemplate(e.target.value)}
          style={{ width: "100%", padding: "8px", marginTop: "5px" }}
        />
      </div>

      {/* <div style={{ marginBottom: "10px" }}>
        <label>Message:</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message..."
          style={{ width: "100%", padding: "8px", marginTop: "5px", height: "80px" }}
        ></textarea>
      </div> */}

      <div style={{ marginBottom: "10px" }}>
        <label>Media URL (Optional):</label>
        <input style={{ width: "100%", marginTop: "5px" }}  type="file" accept="image/*" onChange={handleFileChange} />
        {previewUrl && (
        <div style={{ margin: '20px 0' }}>
          <img
            src={previewUrl}
            alt="Preview"
            style={{ maxWidth: '100px', borderRadius: '8px' }}
          />
        </div>
      )}
        {/* <input
          type="text"
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          placeholder="Enter image/video URL"
          style={{ width: "100%", padding: "8px", marginTop: "5px" }}
        /> */}
      </div>

      <button
        onClick={sendBroadcast}
        style={{
          width: "100%",
          padding: "10px",
          background: "#249CA2",
          color: "white",
          border: "none",
          fontSize: "12px",
          cursor: "pointer",
        }}
      >
        <span>{Toast}</span>
      </button>


      </div>

  )
}

export default Broadcast