import React, { useEffect, useState } from 'react';
import { database } from '../Database/firebase';
import { child, get, push, ref, runTransaction, set, update } from 'firebase/database';
import Cookies from 'js-cookie';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import useApi from '../api/useApi';
import { stockMovement } from './StockMovementhandler'
import { useLoader } from '../loader/LoaderContext';
import Swal from 'sweetalert2';
const Convertvariant = () => {
  const { showLoader, hideLoader } = useLoader();
  const {id}=useParams()
  const{postData}=useApi()
  const location = useLocation();
  const navigate=useNavigate()
  const [edit, setedit] = useState(false)
  const intialstate={
    product_id: "",
    pkg: "",
    bags: "",
    onekg: "",
    onekgbags: "",
    from_product_id: "",
    to_product_id: "",
    from_pkg: "",
    to_pkg: "",
  }
const [formData, setFormData] = useState(intialstate);
const [mode, setMode] = useState("convert");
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
     const pkg = Number(formData.pkg);     // e.g., 30kg
    const bags = Number(formData.bags);   // number of 30kg bags
    const to = Number(formData.onekg); 
    const totalKg = pkg * bags;
    const quotient = Math.floor(totalKg / to);
    const remainder = totalKg % to; 
    let res = `Convert ${bags} x ${pkg}kg into ${quotient} x ${to}kg` + 
             (remainder ? ` and ${remainder}kg into Loose stock` : "")
    setFormData(prev => ({ ...prev, onekgbags:res }));
  }, [formData.bags,formData.pkg,formData.onekg])
  
  
  const handleConvert = async () => {
  // e.preventDefault();
  showLoader();

  const productId = formData.product_id;
  const pkg = Number(formData.pkg);     // e.g., 30kg
  const bags = Number(formData.bags);   // number of 30kg bags
  const to = Number(formData.onekg); 

  try {
    const productRef = ref(database, `products/${productId}`);
    const snapshot = await get(productRef);

    if (!snapshot.exists()) {
      Swal.fire({
                title: "Error!",
                text: `Product Not Found`,
                icon: "error"
              });
      return;
    }

    const product = snapshot.val();
    const variants = product.variants || {};
    const fromVariant = `${pkg}kg`;
    const toVariant = `${to}kg`;

    if (!variants[fromVariant] || variants[fromVariant].current_stock < bags) {
      Swal.fire({
                title: "Error!",
                text: `Insufficient ${fromVariant} stock`,
                icon: "error"
              });
      return;
    }

    // Calculate total kg available and convert
    const totalKg = pkg * bags;
    const quotient = Math.floor(totalKg / to); // full to-variant units
    const remainder = totalKg % to;            // leftover in kg

    // Update from variant
    variants[fromVariant].current_stock -= bags;
    variants[fromVariant].open_stock = (variants[fromVariant].open_stock || 0) + bags;

    // Update to variant
    if (!variants[toVariant]) {
      variants[toVariant] = {
        size: `${to}`,
        price: 0,
        sold_stock: 0,
        open_stock: 0,
        current_stock: quotient,
      };
    } else {
      variants[toVariant].current_stock += quotient;
    }

    // If remainder exists, update 1kg variant
    if (remainder > 0) {
     const product_ref=ref(database, `products/${productId}/loose_stock`)
     await runTransaction(product_ref, (current) => {
      return (current || 0) + remainder;
    });
    }

    // Update database
    const variantsRef = ref(database, `products/${productId}/variants`);
    const updates = {
      [fromVariant]: variants[fromVariant],
      [toVariant]: variants[toVariant],
    };
    console.log(updates)
    await update(variantsRef, updates);

    // Log the conversion
    const logRef = push(ref(database, "/stock_movements"));
    const timestamp = new Date().toISOString();

    await set(logRef, {
      type: "conversion",
      product_id: productId,
      from_variant: fromVariant,
      to_variant: toVariant,
      bags_converted: bags,
      quantity_added: quotient,
      loose: remainder,
      timestamp,id:logRef.key
    });
    Swal.fire({
        title: "Successful!",
        text: `Converted ${bags} x ${pkg}kg into ${quotient} x ${toVariant}` + 
             (remainder ? ` and ${remainder}kg into ${remainder} x 1kg` : "") + " successfully.",
        icon: "success"
      });
    setFormData(intialstate);
  } catch (error) {
    console.error("Error converting stock:", error);
    alert("Something went wrong while updating stock.");
  } finally {
    hideLoader();
  }
};

const handleTransfer = async () => {
  showLoader();

  const fromProductId = formData.from_product_id;
  const toProductId = formData.to_product_id;
  const fromVariantSize = Number(formData.from_pkg);
  const toVariantSize = Number(formData.to_pkg);
  const bags = Number(formData.bags);

  try {
    // 1️⃣ Fetch products
    const fromRef = ref(database, `products/${fromProductId}`);
    const toRef = ref(database, `products/${toProductId}`);
    const [fromSnap, toSnap] = await Promise.all([get(fromRef), get(toRef)]);

    if (!fromSnap.exists() || !toSnap.exists()) {
      Swal.fire({ title: "Error!", text: "One or both products not found.", icon: "error" });
      return;
    }

    const fromProduct = fromSnap.val();
    const toProduct = toSnap.val();

    const fromVariant = `${fromVariantSize}kg`;
    const toVariant = `${toVariantSize}kg`;

    // 2️⃣ Check source stock
    if (!fromProduct.variants?.[fromVariant] || fromProduct.variants[fromVariant].current_stock < bags) {
      Swal.fire({
        title: "Error!",
        text: `Insufficient ${fromVariant} stock in source product.`,
        icon: "error"
      });
      return;
    }

    // 3️⃣ Calculate total kg being transferred
    const totalKg = fromVariantSize * bags;
    const toBags = Math.floor(totalKg / toVariantSize);
    const remainder = totalKg % toVariantSize;

    // 4️⃣ Deduct from source variant (keeping open_stock logic)
    fromProduct.variants[fromVariant].current_stock -= bags;
    fromProduct.variants[fromVariant].open_stock = (fromProduct.variants[fromVariant].open_stock || 0) + bags;

    // 5️⃣ Add to destination variant
    if (!toProduct.variants) toProduct.variants = {};
    if (!toProduct.variants[toVariant]) {
      toProduct.variants[toVariant] = {
        size: `${toVariantSize}`,
        price: 0,
        sold_stock: 0,
        open_stock: 0,
        current_stock: toBags,
      };
    } else {
      toProduct.variants[toVariant].current_stock += toBags;
    }

    // 6️⃣ FIFO COGS and batch deduction
    let totalCOGS = 0;
    let remainingQty = totalKg;
    const batchesRef = ref(database, `stock_batches/${fromProductId}`);
    const snapshot = await get(batchesRef);

    if (!snapshot.exists()) throw new Error(`No batches available for ${fromProductId}`);

    let batches = Object.entries(snapshot.val()).sort(
      ([, a], [, b]) => new Date(a.purchaseDate) - new Date(b.purchaseDate)
    );

    const batchUpdates = {};
    for (const [batchId, batch] of batches) {
      if (remainingQty <= 0) break;
      const usedQty = Math.min(batch.qtyInKg, remainingQty);
      totalCOGS += usedQty * batch.unitCost;
      remainingQty -= usedQty;
      batchUpdates[`stock_batches/${fromProductId}/${batchId}/qtyInKg`] = batch.qtyInKg - usedQty;
    }

    // 7️⃣ Prepare main product updates (variants + total stock)
    const mainProductUpdates = {
      [`products/${fromProductId}/variants/${fromVariant}`]: fromProduct.variants[fromVariant],
      [`products/${toProductId}/variants/${toVariant}`]: toProduct.variants[toVariant],
      [`products/${fromProductId}/current_stock`]: (fromProduct.current_stock || 0) - totalKg,
      [`products/${toProductId}/current_stock`]: (toProduct.current_stock || 0) + totalKg,
      ...batchUpdates, // Deducted qtyInKg from batches
    };

    await update(ref(database), mainProductUpdates);

    // 8️⃣ Warehouse stock updates (separate, safe)
    const from_key = fromVariantSize >= 25 ? fromProductId + fromVariantSize : fromProductId;
    const to_key = toVariantSize >= 25 ? toProductId + toVariantSize : toProductId;

    await Promise.all([
      runTransaction(ref(database, `warehouses/products/${from_key}/currentStockKg`), (current) => (current || 0) - totalKg),
      runTransaction(ref(database, `warehouses/products/${to_key}/currentStockKg`), (current) => (current || 0) + totalKg)
    ]);

    // 9️⃣ Add new batch to destination product
    const batchRef = push(ref(database, `/stock_batches/${toProductId}`));
    await set(batchRef, {
      toProductId,
      variant: toVariantSize,
      quantity: toBags,
      qtyInKg: totalKg,
      Remark: `Transferred from ${fromProduct.name} (${fromVariant})`,
      unitCost: Number(totalCOGS / totalKg || 0),
      purchaseDate: new Date().toISOString(),
      id: batchRef.key,
    });

    // 🔟 Handle remainder → loose stock
    if (remainder > 0) {
      const looseRef = ref(database, `products/${toProductId}/loose_stock`);
      await runTransaction(looseRef, (current) => (current || 0) + remainder);
    }

    // 1️⃣1️⃣ Log the transfer
    const logRef = push(ref(database, "/stock_movements"));
    await set(logRef, {
      type: "transfer",
      transfer:'from',
      product_id: fromProductId,
      from_product_id: fromProductId,
      to_product_id: toProductId,
      variant: fromVariantSize,
      qtInKg: totalKg,
      bags_transferred: bags,
      quantity_added: toBags,
      remainder_to_loose: remainder,
      timestamp: new Date().toISOString(),
      InvoiceNo: `Transferred to ${toProduct.name}`,
      unitCost: Number(totalCOGS / totalKg || 0),
      id: logRef.key,
    });
    const logRef1 = push(ref(database, "/stock_movements"));
    await set(logRef1, {
      type: "transfer",
      transfer:'to',
      product_id: toProductId,
      from_product_id: fromProductId,
      to_product_id: toProductId,
      variant: toVariantSize,
      qtInKg: totalKg,
      bags_transferred: bags,
      quantity_added: toBags,
      remainder_to_loose: remainder,
      timestamp: new Date().toISOString(),
      InvoiceNo: `Transferred from ${fromProduct.name}`,
      unitCost: Number(totalCOGS / totalKg || 0),
      id: logRef1.key,
    });

    Swal.fire({
      title: "Success!",
      text: `Transferred ${bags} x ${fromVariant} from ${fromProduct.name} to ${toBags} x ${toVariant} in ${toProduct.name}` +
            (remainder ? ` and ${remainder}kg added to loose stock.` : ""),
      icon: "success",
    });

    setFormData(intialstate);

  } catch (error) {
    console.error("Error transferring stock:", error);
    Swal.fire({
      title: "Error!",
      text: "Something went wrong while transferring stock.",
      icon: "error",
    });
  } finally {
    hideLoader();
  }
};

const handleSubmit = (e) => {
    e.preventDefault();
    mode === "convert" ? handleConvert() : handleTransfer();
  };

  return (
    <div className="max-w-4xl mx-auto my-5 p-6 bg-white rounded-md shadow">
      {/* Logo */}
      <div className="flex justify-center items-center mb-4">
        <img src="/logo.png" alt="logo" width={250} className="mx-auto" />
      </div>

      <h2 className="text-center text-2xl font-semibold mb-4">
        {mode === "convert" ? "STOCK CONVERTER" : "STOCK TRANSFER"}
      </h2>

      {/* Mode Toggle */}
      <div className="flex justify-center mb-6">
        <div className="flex bg-gray-100 rounded-md overflow-hidden">
          <button
            type="button"
            onClick={() => setMode("convert")}
            className={`px-6 py-2 font-medium ${
              mode === "convert"
                ? "bg-green-600 text-white"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            Convert Within Product
          </button>
          <button
            type="button"
            onClick={() => setMode("transfer")}
            className={`px-6 py-2 font-medium ${
              mode === "transfer"
                ? "bg-green-600 text-white"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            Transfer Between Products
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="text-sm flex flex-wrap justify-between gap-4"
      >
        {mode === "convert" ? (
          // 🔁 Conversion fields (within same product)
          <>
            {[
              { label: "Product", name: "product_id" },
              { label: "From Package", name: "pkg", type: "number" },
              { label: "From Bags", name: "bags", type: "number" },
              { label: "To Package", name: "onekg" },
              { label: "Converted Bags", name: "onekgbags" },
            ].map((field, idx) => (
              <div
                key={idx}
                className="flex flex-col flex-1 min-w-[280px] sm:min-w-[45%]"
              >
                <label className="font-semibold mb-1">{field.label}</label>

                {field.name === "pkg" ||
                field.name === "product_id" ||
                field.name === "onekg" ? (
                  <select
                    required
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className="p-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none"
                  >
                    <option value="">Select</option>

                    {field.name === "onekg" &&
                      [1, 5, 26, 30].map((item) => (
                        <option key={item} value={item}>
                          {item}Kg
                        </option>
                      ))}

                    {field.name === "product_id" &&
                      list.map((items, idx) => (
                        <option key={idx} value={items.product_id}>
                          {items.name}
                        </option>
                      ))}

                    {field.name === "pkg" &&
                      (() => {
                        const item = list.find(
                          (item) => item.product_id === formData.product_id
                        );
                        const variants = item?.variants
                          ? Object.values(item.variants)
                          : [];
                        return variants
                          .filter((e) => e.size !== "1" && e.size !== "5")
                          .map((variant, idx) => (
                            <option key={idx} value={variant.size}>
                              {variant.size}Kg
                            </option>
                          ));
                      })()}
                  </select>
                ) : (
                  <input
                    required
                    type={field.type || "text"}
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    disabled={field.name === "onekgbags"}
                    className={`p-2 border rounded text-sm focus:ring-2 focus:ring-green-500 focus:outline-none ${
                      field.name === "onekgbags"
                        ? "bg-gray-100 cursor-not-allowed"
                        : "bg-white"
                    }`}
                  />
                )}
              </div>
            ))}
          </>
        ) : (
          // 🔀 Transfer fields (between products)
          <>
            {[
              { label: "From Product", name: "from_product_id" },
              { label: "From Variant", name: "from_pkg" },
              { label: "From Bags", name: "bags", type: "number" },
              { label: "To Product", name: "to_product_id" },
              { label: "To Variant", name: "to_pkg" },
            ].map((field, idx) => (
              <div
                key={idx}
                className="flex flex-col flex-1 min-w-[280px] sm:min-w-[45%]"
              >
                <label className="font-semibold mb-1">{field.label}</label>
                {field.name.includes("product") ||
                field.name.includes("pkg") ? (
                  <select
                    required
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className="p-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none"
                  >
                    <option value="">Select</option>

                    {field.name === "from_product_id" ||
                    field.name === "to_product_id"
                      ? list.map((items, idx) => (
                          <option key={idx} value={items.product_id}>
                            {items.name}
                          </option>
                        ))
                      : (() => {
                          const item = list.find(
                            (item) =>
                              item.product_id ===
                              formData[
                                field.name.startsWith("from")
                                  ? "from_product_id"
                                  : "to_product_id"
                              ]
                          );
                          const variants = item?.variants
                            ? Object.values(item.variants)
                            : [];
                          return variants.map((variant, idx) => (
                            <option key={idx} value={variant.size}>
                              {variant.size}Kg
                            </option>
                          ));
                        })()}
                  </select>
                ) : (
                  <input
                    required
                    type={field.type || "text"}
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className="p-2 border rounded text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                  />
                )}
              </div>
            ))}
          </>
        )}

        {/* Submit button */}
        <div className="w-full text-center mt-6">
          <button
            type="submit"
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-md text-base font-medium transition duration-200"
          >
            {mode === "convert" ? "CONVERT" : "TRANSFER"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Convertvariant