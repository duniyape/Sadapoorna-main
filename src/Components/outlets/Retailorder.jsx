import React, { useEffect, useState } from 'react';
import { database } from '../../Database/firebase';
import { child, get, ref, runTransaction, update } from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLoader } from '../../loader/LoaderContext';
import Swal from 'sweetalert2';
import { updateStockMovement } from '../operations/updateStockMovement';

const Addretailer = ({ user }) => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showLoader, hideLoader } = useLoader();

  const [customerId, setCustomerId] = useState(id || '');
  const [edit, setedit] = useState(false);
  const [edit_items, setedit_items] = useState([]);
  const [list, setlist] = useState([]);
  const [outlet, setoutlet] = useState([]);
  const [show, setshow] = useState(true);

  const intialstate = {
    shop: '',
    owner: '',
    address: '',
    state: '',
    gstin: '',
    contact: '',
    type: 'Retailer',
    date: new Date(),
    weightagetype: 'Kg',
    items: [
      {
        description: '',
        hsn: '',
        bags: '',
        pkg: '',
        qty: '',
        rate: '',
        per: '',
        amount: '',
        product_id: '',
      }
    ],
    total: 0,
    count: 1,
    balance: '',
    advance: '',
    remark: '',
    status: 'Pending',
    order: false,
    associate: Cookies.get("user")
  }

  const [formData, setFormData] = useState(intialstate);

  useEffect(() => {
    if (id) {
      if (location.pathname.includes('/edit-outlet-order')) {
        setedit(true);
        getRetailerById(id, "edit");
      } else if (location.pathname.includes('/outlet-order')) {
        handleSearch();
      }
    }
  }, [id]);

  useEffect(() => {
    const getData = async () => {
      showLoader();
      try {
        const userRef = ref(database, 'products');
        const outletRef = ref(database, 'outlets/inventory/OUT001');
        const snapshot = await get(userRef);
        const snapshot1 = await get(outletRef);
        if (snapshot.exists()) {
          setlist(Object.values(snapshot.val()).filter(item => item.status));
        }
        if (snapshot1.exists()) {
          setoutlet(snapshot1.val());
          console.log(snapshot1.val());
        }
      } catch (error) {
        console.error(error);
      } finally {
        hideLoader();
      }
    }
    getData();
  }, []);

  const handleSearch = async () => {
    if (!customerId) return;
    showLoader();
    const customerRef = ref(database, `customers/${customerId}`);
    const snapshot = await get(customerRef);

    if (snapshot.exists()) {
      const e = snapshot.val();
      // Removed locat reference here
      setFormData({ 
        ...formData, 
        type: e.type || "Retailer", 
        shop: e.shop, 
        owner: e.owner, 
        address: e.address, 
        state: e.state, 
        contact: e.contact, 
        gstin: e.gstin || '', 
        cid: e.id ,
        outlet: 'OUT001'
      });
    } else {
      Swal.fire({ title: "Error", text: 'Customer Not Found', icon: "error" });
    }
    hideLoader();
  };

  const getRetailerById = async (retailerId, type) => {
    showLoader();
    try {
      const dbRef = ref(database);
      const snapshot = await get(child(dbRef, `retailers/${retailerId}`));
      if (snapshot.exists()) {
        let e = snapshot.val();
        if (type === "edit") {
          setFormData(snapshot.val());
          setedit_items(snapshot.val()?.items);
          setshow(true);
        } else {
          setFormData({ ...formData, type: e.type, shop: e.shop, owner: e.owner, address: e.address, state: e.state, contact: e.contact });
        }
        return snapshot.val();
      }
      return null;
    } catch (error) {
      console.error("Error fetching retailer:", error);
      return null;
    } finally {
      hideLoader();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    let balance = formData.total - formData.advance;
    setFormData(prev => ({ ...prev, balance: parseFloat(balance.toFixed(2)) }));
  }, [formData.advance, formData.total]);

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index][field] = value;

    if (field === "product_id") {
      let product = list.find(item => item.product_id === value);
      let loose = product?.loose ?? true;
      updatedItems[index]["description"] = product?.name || " ";
      updatedItems[index]["hsn"] = product?.hsn || " ";
      updatedItems[index]["gst"] = product?.gst || 0;
      updatedItems[index]["loose"] = loose;
      updatedItems[index]["stock"] = 0;
      updatedItems[index]["price"] = product?.B2C  || 0;
      updatedItems[index]["bags"] = '';
      updatedItems[index]["pkg"] = '';
      
    }

    if (field === "pkg") {
      let product = list.find(item => item.product_id === updatedItems[index]['product_id']);
      let outletProduct = outlet[updatedItems[index]['product_id']];
      let variants = outletProduct?.variants;
      let loose = product?.loose ?? true;
      updatedItems[index]["price"] = product?.B2C || 0;
      if (!loose) {
        updatedItems[index]["stock"] = variants[`${value}kg`]?.current_stock*value || 0;
      } else {
        updatedItems[index]["stock"] = Object.values(variants || {}).reduce((acc, variant) => acc + (variant.current_stock*variant.size || 0), 0);
      }
    }

    let total = 0;
    const recalculatedItems = updatedItems.map(item => {
      const bags = parseFloat(item.bags) || 0;
      const pkg = parseFloat(item.pkg) || 0;
      const rate = parseFloat(item.rate) || 0;
      const per = parseFloat(item.per) || 1;
      const qty = bags * pkg;
      const amount = (qty * rate) / per;
      total += amount;
      return {
        ...item,
        qty: qty ? qty : '',
        amount: amount ? parseFloat(amount.toFixed(2)) : ''
      };
    });

    setFormData(prev => ({
      ...prev,
      items: recalculatedItems,
      total: parseFloat(total.toFixed(2)),
      totalbags: recalculatedItems.reduce((acc, curr) => acc + (parseFloat(curr.bags) || 0), 0),
      totalqty: recalculatedItems.reduce((acc, curr) => acc + (parseFloat(curr.qty) || 0), 0)
    }));
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      count: prev.count + 1,
      items: [...prev.items, { description: '', qty: '', rate: '', per: '', amount: '', product_id: '' }]
    }));
  };

  const removeItem = (index) => {
    const updatedItems = [...formData.items];
    updatedItems.splice(index, 1);
    
    let total = 0;
    const recalculatedItems = updatedItems.map(item => {
      const bags = parseFloat(item.bags) || 0;
      const pkg = parseFloat(item.pkg) || 0;
      const rate = parseFloat(item.rate) || 0;
      const per = parseFloat(item.per) || 1;
      const qty = bags * pkg;
      const amount = (qty * rate) / per;
      total += amount;
      return { ...item, qty: qty ? qty : '', amount: amount ? parseFloat(amount.toFixed(2)) : '' };
    });

    setFormData(prev => ({
      ...prev,
      count: updatedItems.length,
      items: recalculatedItems,
      total: parseFloat(total.toFixed(2))
    }));
  };

  async function generateOrderCounterKey() {
    const counterRef = ref(database, 'counter/orderCounter');
    const newCounter = await runTransaction(counterRef, (currentValue) => {
      return (currentValue || 800) + 1;
    });
    return `ORD-${newCounter.snapshot.val()}`;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      Swal.fire({ title: "Error!", text: 'Add at least one item to proceed.', icon: "error" });
      return;
    }
    showLoader();
    try {
      const action = e.nativeEvent.submitter?.value;
    //   if (edit) {
    //     await updateStockMovement(edit_items, "reverse", id);
    //   }
      const newPostKey = edit ? id : await generateOrderCounterKey();
    //   await updateStockMovement(formData.items, "sale", newPostKey);
      await update(ref(database, 'retailers/' + newPostKey + '/'), { ...formData, id: newPostKey });

      if (action === "payment") {
        navigate(`/payment/${customerId}/${newPostKey}/${formData.total}`);
      } else {
        Swal.fire({
          title: "Successful!",
          text: edit ? "Updated successfully!" : 'Order Placed Successfully!',
          icon: "success",
          timer: 1000,
        });
        setFormData(intialstate);
      }
      edit ? navigate('/orders') : navigate('/');
    } catch (error) {
      Swal.fire({ title: "Error!", text: error.message, icon: "error" });
    } finally {
      hideLoader();
    }
  };

  const getMinValue = (item, product, fieldName, loose) => {
    if (fieldName === 'rate') {
      if (!loose) return item["price"];
      return item['pkg'] < 10 ? Number(product?.B2B) + 2 : product?.B2B;
    }
    return 0;
  };

  const inputClass = "w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm disabled:bg-gray-100 disabled:cursor-not-allowed transition-all";
  const labelClass = "block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider";

  return (
    <div className="max-w-4xl mx-auto my-5 p-4 bg-white rounded-lg shadow-md">
      <div className="flex justify-center mb-4">
        <img className="max-w-[150px]" src='/logo.png' alt='logo' />
      </div>
      
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-6 uppercase tracking-tight">
        {edit ? "Edit" : "New"} Order (OUTLET)
      </h2>

      {formData.contact && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: formData.type === "Retailer" ? 'Shop Name' : "Firm Name", name: 'shop' },
              { label: 'Owner Name', name: 'owner' },
              { label: 'Remark', name: 'remark' },
            ].map((field, idx) => (
              (field.name === 'shop' && formData.type === 'Customer') ? null : (
                <div key={idx}>
                  <label className={labelClass}>{field.label}</label>
                  <input
                    required
                    type="text"
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              )
            ))}
          </div>

          {show && (
            <div className="space-y-4">
              <div className="border-b pb-2">
                <h3 className="text-lg font-semibold text-gray-700">Order Items</h3>
              </div>

              {formData.items.map((item, index) => {
                const product = list.find(it => it.product_id === item.product_id);
                const variants = product?.variants ? Object.values(product.variants) : [];
                const loose = Boolean(product?.loose ?? true);
                const price = item.price || 0;
                const stock = item.stock || 0;

                return (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg bg-gray-50 relative group">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      
                      <div className="col-span-2">
                        <label className={labelClass}>Description</label>
                        <select
                          required
                          value={item.product_id}
                          onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                          className={inputClass}
                        >
                          <option value="">Select Product</option>
                          {list.map((p, idx) => <option key={idx} value={p.product_id}>{p.name}</option>)}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Package</label>
                        <select
                          required
                          value={item.pkg}
                          onChange={(e) => handleItemChange(index, 'pkg', e.target.value)}
                          className={inputClass}
                        >
                          <option value="">Size</option>
                          {variants.map((v, idx) => (
                            <option key={idx} value={v.size}>{v.size}Kg</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Bags</label>
                        <input
                          required
                          type="number"
                          value={item.bags}
                          max={item.pkg ? Math.floor(stock / item.pkg) : undefined}
                          onChange={(e) => handleItemChange(index, 'bags', e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Rate (₹{price})</label>
                        <input
                          required
                          type="number"
                          min={getMinValue(item, product, 'rate', loose)}
                          value={item.rate}
                          onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Amount</label>
                        <input
                          disabled
                          type="text"
                          value={item.amount}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="mt-2 flex justify-between items-center">
                       <span className="text-[10px] text-gray-500 font-medium italic">
                        Av. Stock: {stock} kg | Total Qty: {item.qty || 0} kg
                       </span>
                       <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold transition-colors"
                      >
                        ✕ Remove Item
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={addItem}
                className="w-full md:w-auto px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded shadow transition-colors font-medium text-sm"
              >
                + Add Another Item
              </button>

              <div className="bg-gray-100 p-4 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>No of Items</label>
                  <input disabled value={formData.count} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Grand Total (₹)</label>
                  <input disabled value={formData.total} className={`${inputClass} font-bold text-blue-600`} />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-center pt-4">
            <button
              type="submit"
              name="action"
              value="submit"
              className="px-12 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-lg transition-all transform hover:scale-105 active:scale-95"
            >
              SUBMIT ORDER
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default Addretailer;