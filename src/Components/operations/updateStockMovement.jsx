

import { getDatabase, ref, get, update, push } from "firebase/database";

const db = getDatabase();

export async function updateStockMovement(items, type = "sale", source = "") {
  const productMap = {};

  try {
    // 🔹 Step 1: Group items by product_id
    for (const item of items) {
      const { product_id, bags, pkg } = item;
      const qty = Number(bags) * Number(pkg);
      const variantKey = `${pkg}kg`;

      if (!productMap[product_id]) {
        const productRef = ref(db, `products/${product_id}`);
        const snapshot = await get(productRef);
        if (!snapshot.exists()) {
          throw new Error(`❌ Product not found: ${product_id}`);
        }

        productMap[product_id] = {
          ref: productRef,
          data: snapshot.val(),
          totalQty: 0,
          logs: [],
          variantQtyMap: {},
        };
      }

      productMap[product_id].totalQty += qty;
      productMap[product_id].variantQtyMap[variantKey] =
        (productMap[product_id].variantQtyMap[variantKey] || 0) + qty;

      productMap[product_id].logs.push({
        timestamp: new Date().toISOString(),
        type,
        qty,
        bags: Number(bags),
        pkg: Number(pkg),
        source,
      });
    }

    // 🔹 Step 2: Validation before any updates
    for (const product_id in productMap) {
      const { data: product, variantQtyMap, totalQty } = productMap[product_id];
      const loose = product?.loose ?? true;

      if (type === "sale") {
        if (loose === false) {
          // Variant-level check
          for (const variantKey in variantQtyMap) {
            const requiredQty = variantQtyMap[variantKey];
            const availableQty = Number(product?.variants?.[variantKey]?.order_stock || 0);
            if (requiredQty > availableQty) {
              throw new Error(
                `🚫 Insufficient Stock for '${product.name}' (${variantKey}) — Available: ${availableQty}Kg Only`
              );
            }
          }
        } else {
          // Aggregate stock check
          const currentStock = Number(product.current_stock || 0);
          if (totalQty > currentStock) {
            throw new Error(
              `🚫Not enough stock for '${product.name}' — Available: ${currentStock}Kg`
            );
          }
        }
      }
    }

    // 🔹 Step 3: Prepare all updates atomically
    const updates = {};

    for (const product_id in productMap) {
      const { ref: productRef, data: product, totalQty, logs, variantQtyMap } =
        productMap[product_id];
      const loose = product?.loose ?? true;
      const productPath = productRef.key;

      let purchaseStock = Number(product.purchase_stock || 0);
      let soldStock = Number(product.sold_stock || 0);
      let currentStock = Number(product.current_stock || 0);

      if (loose === false) {
        // Variant-level updates
        for (const variantKey in variantQtyMap) {
          const moveQty = variantQtyMap[variantKey];
          const existingOrderStock =
            Number(product?.variants?.[variantKey]?.order_stock || 0);

          let newOrderStock = existingOrderStock;
          if (type === "purchase") newOrderStock += moveQty;
          else if (type === "sale") newOrderStock -= moveQty;
          else if (type === "reverse") newOrderStock += moveQty;

          if (newOrderStock < 0) newOrderStock = 0;

          updates[`products/${product_id}/variants/${variantKey}/order_stock`] = newOrderStock;
        }
      } else {
        // Aggregate stock updates
        if (type === "purchase") {
          purchaseStock += totalQty;
          currentStock += totalQty;
        } else if (type === "sale") {
          soldStock += totalQty;
          currentStock -= totalQty;
        } else if (type === "reverse") {
          soldStock = Math.max(0, soldStock - totalQty);
          currentStock += totalQty;
        }

        updates[`products/${product_id}/purchase_stock`] = purchaseStock;
        updates[`products/${product_id}/sold_stock`] = soldStock;
        updates[`products/${product_id}/current_stock`] = currentStock;
      }

      // Movement logs
      for (const log of logs) {
        const newLogKey = push(ref(db, `movement_log/${product_id}`)).key;
        updates[`movement_log/${product_id}/${newLogKey}`] = log;
      }

      console.log(
        `📝 Prepared ${type} update for '${product.name}' ${
          loose === false ? "(variant-level)" : ""
        }`
      );
    }

    // 🔹 Step 4: Commit all updates atomically
    await update(ref(db), updates);
    console.log(`✅ All ${type.toUpperCase()} updates committed successfully.`);

  } catch (error) {
    console.error("❌ Stock movement failed:", error.message);
    throw new Error(`Stock update failed: ${error.message}`);
  }
}

