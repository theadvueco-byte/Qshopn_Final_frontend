/**
 * Joins repeated copies of the same product into one row with the total quantity.
 * (The product page used to save "quantity 3" as three separate copies.)
 */
export function mergeCartItems(items) {
  if (!Array.isArray(items)) return []
  const rows = new Map()
  for (const item of items) {
    if (!item || item.id == null) continue
    const key = String(item.id)
    const qty = Number(item.quantity || 1)
    if (rows.has(key)) {
      const row = rows.get(key)
      row.quantity = Number(row.quantity || 1) + qty
    } else {
      rows.set(key, { ...item, quantity: qty })
    }
  }
  return [...rows.values()]
}

/** Reads the saved cart of a shop from local storage (merged, never throws). */
export function readSavedCart(storageKey) {
  try {
    return mergeCartItems(JSON.parse(localStorage.getItem(storageKey) || "[]"))
  } catch {
    return []
  }
}
