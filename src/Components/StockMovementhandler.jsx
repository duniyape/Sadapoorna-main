import { getDatabase, ref, get, update, push, set } from "firebase/database";
export const stockMovement = async (data) => {
  const db = getDatabase();
  const movementType = data?.type; // "sale" or "purchase"
  const items = data?.items;

  if (!["sale", "purchase", "return"].includes(movementType)) {
    return { error: "Invalid movement type" };
  }

  if (!Array.isArray(items) || items.length === 0) {
    return { error: "Invalid items list" };
  }

  const errors = [];
  const updates = [];
  const logs = [];
  const batchUpdates = [];
  const productFallbackTracker = {}; // Tracks fallback usage per product

  for (const item of items) {
    const productId = item.product_id;
    const variant = Number(item.pkg);
    const qty = Number(item.bags);
    const amount = Number(item.amount);
    const rate = Number(item.rate);
    const taxable = rate

    if (!productId || !variant || typeof qty !== "number" || qty <= 0) {
      errors.push({ ...item, error: "Missing or invalid fields" });
      continue;
    }

    const variantKey = `${variant}kg`;
    const variantRef = ref(db, `/products/${productId}/variants/${variantKey}`);
    const snapshot = await get(variantRef);

    if (!snapshot.exists()) {
      errors.push({ ...item, error: "Variant not found" });
      continue;
    }

    const variantData = snapshot.val();
    const currentStock = variantData.current_stock || 0;
    const purchase_stock = variantData.purchase_stock || 0;
    const sold_stock = variantData.sold_stock || 0;
    const return_stock = variantData.return_stock || 0;

    if (movementType === "sale") {
      let qtyToSell = qty;
      let soldFromCurrent = Math.min(qtyToSell, currentStock);
      let remainingQty = qtyToSell - soldFromCurrent;
      const mainProductRef = ref(db, `/products/${productId}`);
      const mainProductSnap = await get(mainProductRef);
      const mainProductData = mainProductSnap.val() || {};
      const mainLoose = mainProductData.loose_stock || 0;

      const productVariantsRef = ref(db, `/products/${productId}/variants`);
      const variantsSnap = await get(productVariantsRef);
      const variantsData = variantsSnap.val() || {};

      const highestVariantKey = Object.keys(variantsData).sort((a, b) => {
        return parseFloat(b.replace("kg", "")) - parseFloat(a.replace("kg", ""));
      })[0];
      
      if(variantKey===highestVariantKey){
      // if(highestVariantKey){
          const highestVariant = variantsData[highestVariantKey];
          const highestWeight = parseFloat(highestVariantKey.replace("kg", ""));
          const highestRef = ref(db, `/products/${productId}/variants/${highestVariantKey}`);
          if (!productFallbackTracker[productId]) {
          const productRef = ref(db, `/products/${productId}`)
          productFallbackTracker[productId] = {
            productId,
            variant:highestWeight,
            productRef,
            ref: highestRef,
            currentsold: highestVariant.sold_stock || 0,
            currentLoose: mainLoose, // main loose stock
            currentStock: highestVariant.current_stock || 0,
            currentOpen: highestVariant.open_stock || 0,
            looseUsed: 0,
            openUsed: 0,
            sold: 0,
            unitCost: Number(item.unitcost||0)
          };
        }
  // if (soldFromCurrent > 0||productFallbackTracker[productId]) {
      if (productFallbackTracker[productId]) {
        let tracker = productFallbackTracker[productId];
        tracker.currentsold += soldFromCurrent;
        tracker.sold += soldFromCurrent;
      }
      }
      if (remainingQty > 0) {
        const productVariantsRef = ref(db, `/products/${productId}/variants`);
        const variantsSnap = await get(productVariantsRef);
        const variantsData = variantsSnap.val() || {};

        const highestVariantKey = Object.keys(variantsData).sort((a, b) => {
          return parseFloat(b.replace("kg", "")) - parseFloat(a.replace("kg", ""));
        })[0];

        const highestVariant = variantsData[highestVariantKey];
        const highestWeight = parseFloat(highestVariantKey.replace("kg", ""));
        const highestRef = ref(db, `/products/${productId}/variants/${highestVariantKey}`);

        if (!productFallbackTracker[productId]) {
          const productRef = ref(db, `/products/${productId}`)
          productFallbackTracker[productId] = {
            productId,
            variant:highestWeight,
            productRef,
            ref: highestRef,
            currentsold: highestVariant.sold_stock || 0,
            currentLoose: mainLoose || 0, // main loose stock
            currentStock: highestVariant.current_stock || 0,
            currentOpen: highestVariant.open_stock || 0,
            looseUsed: 0,
            openUsed: 0,
            sold: 0,
            unitCost: Number(item.unitcost||0)
          };
        }

        let tracker = productFallbackTracker[productId];
        let requiredKg = remainingQty * variant;
        let looseAvailable = tracker.currentLoose - tracker.looseUsed;

        let looseUsed = 0;
        if (looseAvailable >= requiredKg) {
          looseUsed = requiredKg;
          tracker.looseUsed += looseUsed;
          requiredKg = 0;
        } else {
          looseUsed = looseAvailable;
          tracker.looseUsed += looseUsed;
          requiredKg -= looseUsed;
        }

        if (requiredKg > 0) {
          let bagsNeeded = Math.ceil(requiredKg / highestWeight);
          let totalKgTaken = bagsNeeded * highestWeight;
          let availableBags = tracker.currentStock - tracker.openUsed;

          if (bagsNeeded > availableBags) {
            errors.push({ ...item, error: "Not enough fallback stock in highest variant" });
            continue;
          }

          tracker.openUsed += bagsNeeded;
          let leftoverLoose = totalKgTaken - requiredKg;
          tracker.looseUsed -= leftoverLoose;

          logs.push({
            type: "conversion",
            product_id: productId,
            invoice_id: data.invoice_id,
            InvoiceNo: data.invoiceNo,
            variant:parseInt(highestVariantKey.replace("kg", "")),
            amount: 0,
            quantity: bagsNeeded,
            before_stock: tracker.currentStock,
            updated_stock: tracker.currentStock - bagsNeeded,
            timestamp: new Date().toISOString(),
          });
        }
      }
      if(variantKey!==highestVariantKey){
        updates.push({
          ref: variantRef,
          newStock: currentStock-soldFromCurrent,
          purchase_new_stock: purchase_stock,
          sold_new_stock: sold_stock + qty,
        });
        logs.push({
          type: "sale",
          product_id: productId,
          invoice_id: data.invoice_id,
          InvoiceNo: data.invoiceNo,
          variant: variant,
          amount,
          quantity: qty,
          before_stock: currentStock,
          updated_stock: currentStock,
          timestamp: new Date().toISOString(),
          unitCost: Number(item.unitcost||0)
        });
      }
          
    } else if (movementType === "purchase") {
      updates.push({
        ref: variantRef,
        newStock: currentStock + qty,
        purchase_new_stock: purchase_stock + qty,
        sold_new_stock: sold_stock,
      });

      logs.push({
        type: "purchase",
        product_id: productId,
        invoice_id: data.invoice_id,
        InvoiceNo: data.invoiceNo||" ",
        variant: variant,
        amount,
        unitCost: taxable.toFixed(2),
        quantity: qty,
        before_stock: currentStock,
        updated_stock: currentStock + qty,
        timestamp: new Date().toISOString(),
      });

      batchUpdates.push({
          productId,
          variant: variant,
          quantity: qty,
          qtyInKg: qty*variant,
          unitCost: taxable.toFixed(2),
          purchaseDate: new Date().toISOString() ,
        })

    } else if (movementType === "return") {
      updates.push({
        ref: variantRef,
        newStock: currentStock + qty,
        purchase_new_stock: purchase_stock,
        sold_new_stock: sold_stock,
        return_stock: return_stock + qty,
      });

      logs.push({
        type: "return",
        product_id: productId,
        invoice_id: data.invoice_id,
        InvoiceNo: data.invoiceNo,
        variant: variant,
        amount,
        unitCost: Number(item.unitcost||0),
        quantity: qty,
        before_stock: currentStock,
        updated_stock: currentStock + qty,
        timestamp: new Date().toISOString(),
      });

      batchUpdates.push({
          productId,
          variant: variant,
          quantity: qty,
          qtyInKg: qty*variant,
          unitCost: Number(item.unitcost||0),
          purchaseDate: new Date().toISOString() ,
      })
    }
  }

  if (errors.length > 0) {
    return { error: "Operation aborted due to errors", details: errors };
  }

  for (const tracker of Object.values(productFallbackTracker)) {
  // console.log(tracker)

  updates.push({
    ref: tracker.ref,
    newStock: tracker.currentStock - tracker.openUsed - tracker.sold,
    open_stock: tracker.currentOpen + tracker.openUsed,
    loose_stock: tracker.currentLoose - tracker.looseUsed,
    sold_new_stock: tracker.currentsold
  });
   logs.push({
    type: "sale",
    product_id: tracker.productId,
    invoice_id: data.invoice_id,
    InvoiceNo: data.invoiceNo,
    variant: tracker.variant,
    amount:0,
    quantity: tracker.sold,
    before_stock: tracker.currentStock,
    updated_stock: tracker.currentStock - tracker.sold,
    timestamp: new Date().toISOString(),
    unitCost: tracker.unitCost||0
  });

  // Update for main product loose stock (if different from variant)
  if (tracker.ref !== tracker.productRef) {
    updates.push({
      ref: tracker.productRef,
      loose_stock: tracker.currentLoose - tracker.looseUsed,
    });
  }
}

  console.log("Updates",updates)
  for (const updateItem of updates) {
    const dataToUpdate = {};
    if (typeof updateItem.newStock === "number") dataToUpdate.current_stock = updateItem.newStock;
    if (typeof updateItem.purchase_new_stock === "number") dataToUpdate.purchase_stock = updateItem.purchase_new_stock;
    if (typeof updateItem.sold_new_stock === "number") dataToUpdate.sold_stock = updateItem.sold_new_stock;
    if (typeof updateItem.open_stock === "number") dataToUpdate.open_stock = updateItem.open_stock;
    if (typeof updateItem.loose_stock === "number") dataToUpdate.loose_stock = updateItem.loose_stock;
    if (typeof updateItem.return_stock === "number") dataToUpdate.return_stock = updateItem.return_stock;
    await update(updateItem.ref, dataToUpdate);
  }
  console.log(logs)

  for (const log of logs) {
    if(log.quantity===0) continue
    const logRef = push(ref(db, "/stock_movements"));
    await set(logRef, {
      ...log,
      id: logRef.key,
    });
  }
   for (const batch of batchUpdates) {
    const batchRef = push(ref(db, `/stock_batches/${batch.productId}`));
    await set(batchRef, { ...batch, id: batchRef.key });
  }

  return {
    message: `${movementType} successful`,
    details: updates.map((u) => u.ref.key),
  };
};


export const outletstockMovement = async (data) => {
  const db = getDatabase();
  const movementType = data?.type; // "sale" or "purchase"
  const items = data?.items;

  if (!["sale", "purchase", "return"].includes(movementType)) {
    return { error: "Invalid movement type" };
  }

  if (!Array.isArray(items) || items.length === 0) {
    return { error: "Invalid items list" };
  }

  const errors = [];
  const updates = [];
  const logs = [];
  const batchUpdates = [];
  const productFallbackTracker = {}; // Tracks fallback usage per product

  for (const item of items) {
    const productId = item.product_id;
    const variant = Number(item.pkg);
    const qty = Number(item.bags);
    const amount = Number(item.amount);
    const rate = Number(item.rate);
    const taxable = rate

    if (!productId || !variant || typeof qty !== "number" || qty <= 0) {
      errors.push({ ...item, error: "Missing or invalid fields" });
      continue;
    }

    const variantKey = `${variant}kg`;
    const variantRef = ref(db, `outlets/inventory/OUT001/${productId}/variants/${variantKey}`);
    const snapshot = await get(variantRef);

    // if (!snapshot.exists()) {
    //   errors.push({ ...item, error: "Variant not found" });
    //   continue;
    // }

    const variantData = snapshot.val()||{};
    const currentStock = variantData.current_stock || 0;
    const purchase_stock = variantData.purchase_stock || 0;
    const sold_stock = variantData.sold_stock || 0;
    const return_stock = variantData.return_stock || 0;

    if (movementType === "sale") {
      let qtyToSell = qty;
      let soldFromCurrent = Math.min(qtyToSell, currentStock);
      let remainingQty = qtyToSell - soldFromCurrent;
      const mainProductRef = ref(db, `outlets/inventory/OUT001/${productId}`);
      const mainProductSnap = await get(mainProductRef);
      const mainProductData = mainProductSnap.val() || {};
      const mainLoose = mainProductData.loose_stock || 0;

      const productVariantsRef = ref(db, `outlets/inventory/OUT001/${productId}/variants`);
      const variantsSnap = await get(productVariantsRef);
      const variantsData = variantsSnap.val() || {};

      const highestVariantKey = Object.keys(variantsData).sort((a, b) => {
        return parseFloat(b.replace("kg", "")) - parseFloat(a.replace("kg", ""));
      })[0];
      
      if(variantKey===highestVariantKey){
      // if(highestVariantKey){
          const highestVariant = variantsData[highestVariantKey];
          const highestWeight = parseFloat(highestVariantKey.replace("kg", ""));
          const highestRef = ref(db, `outlets/inventory/OUT001/${productId}/variants/${highestVariantKey}`);
          if (!productFallbackTracker[productId]) {
          const productRef = ref(db, `outlets/inventory/OUT001/${productId}`)
          productFallbackTracker[productId] = {
            productId,
            variant:highestWeight,
            productRef,
            ref: highestRef,
            currentsold: highestVariant.sold_stock || 0,
            currentLoose: mainLoose, // main loose stock
            currentStock: highestVariant.current_stock || 0,
            currentOpen: highestVariant.open_stock || 0,
            looseUsed: 0,
            openUsed: 0,
            sold: 0,
            unitCost: Number(item.unitcost||0)
          };
        }
  // if (soldFromCurrent > 0||productFallbackTracker[productId]) {
      if (productFallbackTracker[productId]) {
        let tracker = productFallbackTracker[productId];
        tracker.currentsold += soldFromCurrent;
        tracker.sold += soldFromCurrent;
      }
      }
      if (remainingQty > 0) {
        const productVariantsRef = ref(db, `outlets/inventory/OUT001/${productId}/variants`);
        const variantsSnap = await get(productVariantsRef);
        const variantsData = variantsSnap.val() || {};

        const highestVariantKey = Object.keys(variantsData).sort((a, b) => {
          return parseFloat(b.replace("kg", "")) - parseFloat(a.replace("kg", ""));
        })[0];

        const highestVariant = variantsData[highestVariantKey];
        const highestWeight = parseFloat(highestVariantKey.replace("kg", ""));
        const highestRef = ref(db, `outlets/inventory/OUT001/${productId}/variants/${highestVariantKey}`);

        if (!productFallbackTracker[productId]) {
          const productRef = ref(db, `outlets/inventory/OUT001/${productId}`)
          productFallbackTracker[productId] = {
            productId,
            variant:highestWeight,
            productRef,
            ref: highestRef,
            currentsold: highestVariant.sold_stock || 0,
            currentLoose: mainLoose || 0, // main loose stock
            currentStock: highestVariant.current_stock || 0,
            currentOpen: highestVariant.open_stock || 0,
            looseUsed: 0,
            openUsed: 0,
            sold: 0,
            unitCost: Number(item.unitcost||0)
          };
        }

        let tracker = productFallbackTracker[productId];
        let requiredKg = remainingQty * variant;
        let looseAvailable = tracker.currentLoose - tracker.looseUsed;

        let looseUsed = 0;
        if (looseAvailable >= requiredKg) {
          looseUsed = requiredKg;
          tracker.looseUsed += looseUsed;
          requiredKg = 0;
        } else {
          looseUsed = looseAvailable;
          tracker.looseUsed += looseUsed;
          requiredKg -= looseUsed;
        }

        if (requiredKg > 0) {
          let bagsNeeded = Math.ceil(requiredKg / highestWeight);
          let totalKgTaken = bagsNeeded * highestWeight;
          let availableBags = tracker.currentStock - tracker.openUsed;

          if (bagsNeeded > availableBags) {
            errors.push({ ...item, error: "Not enough fallback stock in highest variant" });
            continue;
          }

          tracker.openUsed += bagsNeeded;
          let leftoverLoose = totalKgTaken - requiredKg;
          tracker.looseUsed -= leftoverLoose;

          logs.push({
            type: "conversion",
            product_id: productId,
            invoice_id: data.invoice_id,
            InvoiceNo: data.invoiceNo,
            variant:parseInt(highestVariantKey.replace("kg", "")),
            amount: 0,
            quantity: bagsNeeded,
            before_stock: tracker.currentStock,
            updated_stock: tracker.currentStock - bagsNeeded,
            timestamp: new Date().toISOString(),
          });
        }
      }
      if(variantKey!==highestVariantKey){
        updates.push({
          ref: variantRef,
          newStock: currentStock-soldFromCurrent,
          purchase_new_stock: purchase_stock,
          variant,
          sold_new_stock: sold_stock + qty,
        });
        logs.push({
          type: "sale",
          product_id: productId,
          invoice_id: data.invoice_id,
          InvoiceNo: data.invoiceNo,
          variant: variant,
          amount,
          quantity: qty,
          before_stock: currentStock,
          updated_stock: currentStock,
          timestamp: new Date().toISOString(),
          unitCost: Number(item.unitcost||0)
        });
      }
          
    } else if (movementType === "purchase") {
      updates.push({
        ref: variantRef,
        newStock: currentStock + qty,
        purchase_new_stock: purchase_stock + qty,
        sold_new_stock: sold_stock,
      });

      logs.push({
        type: "purchase",
        product_id: productId,
        invoice_id: data.invoice_id,
        InvoiceNo: data.invoiceNo||" ",
        variant: variant,
        amount,
        unitCost: taxable.toFixed(2),
        quantity: qty,
        before_stock: currentStock,
        updated_stock: currentStock + qty,
        timestamp: new Date().toISOString(),
      });

      batchUpdates.push({
          productId,
          variant: variant,
          quantity: qty,
          qtyInKg: qty*variant,
          unitCost: taxable.toFixed(2),
          purchaseDate: new Date().toISOString() ,
        })

    } else if (movementType === "return") {
      updates.push({
        ref: variantRef,
        newStock: currentStock + qty,
        purchase_new_stock: purchase_stock,
        sold_new_stock: sold_stock,
        return_stock: return_stock + qty,
      });

      logs.push({
        type: "return",
        product_id: productId,
        invoice_id: data.invoice_id,
        InvoiceNo: data.invoiceNo,
        variant: variant,
        amount,
        unitCost: Number(item.unitcost||0),
        quantity: qty,
        before_stock: currentStock,
        updated_stock: currentStock + qty,
        timestamp: new Date().toISOString(),
      });

      batchUpdates.push({
          productId,
          variant: variant,
          quantity: qty,
          qtyInKg: qty*variant,
          unitCost: Number(item.unitcost||0),
          purchaseDate: new Date().toISOString() ,
      })
    }
  }

  if (errors.length > 0) {
    return { error: "Operation aborted due to errors", details: errors };
  }

  for (const tracker of Object.values(productFallbackTracker)) {
  // console.log(tracker)

  updates.push({
    ref: tracker.ref,
    newStock: tracker.currentStock - tracker.openUsed - tracker.sold,
    open_stock: tracker.currentOpen + tracker.openUsed,
    loose_stock: tracker.currentLoose - tracker.looseUsed,
    sold_new_stock: tracker.currentsold
  });
   logs.push({
    type: "sale",
    product_id: tracker.productId,
    invoice_id: data.invoice_id,
    InvoiceNo: data.invoiceNo,
    variant: tracker.variant,
    amount:0,
    quantity: tracker.sold,
    before_stock: tracker.currentStock,
    updated_stock: tracker.currentStock - tracker.sold,
    timestamp: new Date().toISOString(),
    unitCost: tracker.unitCost||0
  });

  // Update for main product loose stock (if different from variant)
  if (tracker.ref !== tracker.productRef) {
    updates.push({
      ref: tracker.productRef,
      loose_stock: tracker.currentLoose - tracker.looseUsed,
    });
  }
}

  console.log("Updates",updates)
  for (const updateItem of updates) {
    const dataToUpdate = {};
    if (typeof updateItem.newStock === "number") dataToUpdate.current_stock = updateItem.newStock;
    if (typeof updateItem.purchase_new_stock === "number") dataToUpdate.purchase_stock = updateItem.purchase_new_stock;
    if (typeof updateItem.sold_new_stock === "number") dataToUpdate.sold_stock = updateItem.sold_new_stock;
    if (typeof updateItem.open_stock === "number") dataToUpdate.open_stock = updateItem.open_stock;
    if (typeof updateItem.loose_stock === "number") dataToUpdate.loose_stock = updateItem.loose_stock;
    if (typeof updateItem.return_stock === "number") dataToUpdate.return_stock = updateItem.return_stock;
    if (updateItem.variant) dataToUpdate.size=updateItem.variant;
    await update(updateItem.ref, dataToUpdate);
  }
  console.log(logs)

  for (const log of logs) {
    if(log.quantity===0) continue
    const logRef = push(ref(db, "/stock_movements"));
    await set(logRef, {
      ...log,
      id: logRef.key,
    });
  }
   for (const batch of batchUpdates) {
    const batchRef = push(ref(db, `/stock_batches/${batch.productId}`));
    await set(batchRef, { ...batch, id: batchRef.key });
  }

  return {
    message: `${movementType} successful`,
    details: updates.map((u) => u.ref.key),
  };
};


/**
 * Calculates Cost of Goods Sold (COGS) for given sale items.
 * Supports simulation mode (no DB write) and commit mode (actual update).
 *
 * @param {Array} saleItems - List of sale items with product_id, bags, pkg
 * @param {Object} [options]
 * @param {boolean} [options.commit=false] - If true, updates Firebase stock batches
 * @returns {Promise<{ total: number, Items: Array }>}
 */

export async function CalculateCOGS(saleItems, { commit = false } = {}) {
  const db = getDatabase();
  let totalCOGS = 0;
  let Items = [];

  for (const item of saleItems) {
    const { product_id, bags, pkg } = item;
    const quantity = Number(bags) * Number(pkg); // Total quantity in kg
    const batchesRef = ref(db, `stock_batches/${product_id}`);
    const snapshot = await get(batchesRef);

    if (!snapshot.exists()) {
      throw new Error(`No batches available for ${product_id}`);
    }

    // FIFO: Sort batches by purchaseDate
    const batches = Object.values(snapshot.val()).sort(
      (a, b) => new Date(a.purchaseDate) - new Date(b.purchaseDate)
    );

    let remainingQty = quantity;
    let itemCOGS = 0;
    const updates = {};

    for (const batch of batches) {
      if (remainingQty <= 0) break;

      const usedQty = Math.min(batch.qtyInKg, remainingQty);
      itemCOGS += usedQty * batch.unitCost;
      updates[`${batch.id}/qtyInKg`] = batch.qtyInKg - usedQty;
      remainingQty -= usedQty;
    }

    if (remainingQty > 0) {
      throw new Error(`Not enough stock for ${product_id}`);
    }

    // Only update Firebase when commit=true
    if (commit) {
      await update(batchesRef, updates);
    }

    totalCOGS += itemCOGS;
    Items.push({
      ...item,
      unitcost: itemCOGS / quantity,
    });

    console.log(
      `Product: ${product_id}, Sold Qty: ${quantity}kg, COGS: ₹${itemCOGS.toFixed(
        2
      )}, Commit: ${commit}`
    );
  }

  return { total: Number(totalCOGS.toFixed(2)), Items };
}

