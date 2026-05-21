
import { getDatabase, ref, get, update } from "firebase/database";

export const processWarehouseMovement = async (
  movementType, // "IN" | "OUT"
  items // [{ productId, name, loose, variant, quantity }]
) => {
  const db = getDatabase();
  const updates = {};

  try {
    const productIds = [...new Set(items.map(i => i.productId))];

    // Fetch all products first (for atomic safety)
    const snapshots = await Promise.all(
      productIds.map(id => get(ref(db, `warehouses/warehouse_inventory/${id}`)))
    );

    const inventoryMap = {};

    snapshots.forEach((snap, index) => {
      const productId = productIds[index];
      inventoryMap[productId] = snap.exists() ? snap.val() : null;
    });

    // PROCESS EACH ITEM
    for (const item of items) {
      const { productId, name, loose, variant, quantity} = item;

      let product = inventoryMap[productId];
      const variantSize = parseInt(variant.replace("kg", ""));
      let requiredKg = variantSize * quantity;

      // 🆕 CREATE PRODUCT ONLY ON IN
      if (!product && movementType === "IN") {
        product = {
          name,
          loose,
          variants: {},
          loose_stock: 0,
          total_stock_kg: 0
        };
        inventoryMap[productId] = product;
      }

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      // CREATE VARIANT IF NOT EXISTS (ONLY FOR IN)
      if (!product.variants?.[variant]) {
          if (!product.variants) product.variants = {};
          product.variants[variant] = { stock: 0, status: true };
      }

      if (!product.variants[variant].status) {
        throw new Error(`Variant ${variant} is inactive`);
      }

      // ================= IN LOGIC =================
      if (movementType === "IN") {
        product.variants[variant].stock += quantity;
        product.total_stock_kg += requiredKg;
      }

      // ================= OUT LOGIC (UPDATED AS PER YOUR RULE) =================
      if (movementType === "OUT") {
        let variantStock = product.variants[variant].stock || 0;

        // 🔹 STEP 1: DEDUCT FROM VARIANT FIRST (YOUR REQUIREMENT)
        if (variantStock > 0) {
          const usedBags = Math.min(variantStock, quantity);
          const usedKg = usedBags * variantSize;

          product.variants[variant].stock -= usedBags;
          product.total_stock_kg -= usedKg;
          requiredKg -= usedKg;
          console.log(`Used ${usedBags} bags (${usedKg} kg) from variant ${variant} for ${name}, remaining requiredKg: ${requiredKg}`);
        }

        // 🔹 STEP 2: DEDUCT REMAINING FROM LOOSE STOCK
        if (requiredKg > 0) {
          if (!loose) {
            throw new Error(`Insufficient variant stock & product is not loose`);
          }

          const looseAvailable = product.loose_stock || 0;
          const usedLoose = Math.min(looseAvailable, requiredKg);

          product.loose_stock -= usedLoose;
          product.total_stock_kg -= usedLoose;
          requiredKg -= usedLoose;
          console.log(`Used ${usedLoose} kg from loose stock for ${name} (${variant}), remaining requiredKg: ${requiredKg}`);
        }

        // 🔹 STEP 3: IF STILL SHORT → OPEN LARGEST ACTIVE VARIANTS (BULK OPEN FIX)
        if (requiredKg > 0) {
          console.log(`Need to open bags for ${name} (${variant}), requiredKg: ${requiredKg}`);
          const getSize = v => parseInt(v.replace(/[^0-9]/g, ""));

          const activeVariants = Object.entries(product.variants)
            .filter(([v, data]) => data.status && data.stock > 0)
            .sort((a, b) => getSize(b[0]) - getSize(a[0])); // Largest first

          for (const [vName, vData] of activeVariants) {
            if (requiredKg <= 0) break;

            const bagSize = getSize(vName);
            const availableBags = vData.stock;

            if (availableBags <= 0) continue;

            // 🧠 CALCULATE HOW MANY BAGS TO OPEN (KEY FIX)
            const bagsNeeded = Math.ceil(requiredKg / bagSize);
            const bagsToOpen = Math.min(bagsNeeded, availableBags);
            console.log(`Opening ${bagsToOpen} bags of ${vName} for ${name}`);

            // Deduct variant stock (BULK)
            vData.stock -= bagsToOpen;

            // Convert opened bags to loose stock
            const kgOpened = bagsToOpen * bagSize;
            product.loose_stock += kgOpened;

            // Use from loose immediately
            const used = Math.min(product.loose_stock, requiredKg);
            product.loose_stock -= used;
            product.total_stock_kg -= used;
            requiredKg -= used;
          }
        }

        // 🔴 FINAL VALIDATION (Atomic Safety)
        if (requiredKg > 0) {
          throw new Error(`Not enough total stock for ${name} (${variant})`);
        }
      }
     console.log(`Post-movement state for ${name}:`, product);
      // Prepare atomic updates for product
      updates[`warehouses/warehouse_inventory/${productId}`] = product;
    }

    // 🔒 SINGLE ATOMIC WRITE
    await update(ref(db), updates);

    return { success: true };
  } catch (error) {
    console.error("Warehouse Movement Failed:", error.message);
    return { success: false, error: error.message };
  }
};

