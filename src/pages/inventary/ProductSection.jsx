import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import useFeatures from "@/components/useFeatures"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import useOwnerInventoryT from "@/components/TranslateOwner/useOwnerInventoryT"

export default function ProductSection() {
  const T = useOwnerInventoryT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // 🔍 Search (debounced)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")

  // 🔽 Sort
  const [sortBy, setSortBy] = useState("")
  const { hasFeature } = useFeatures()

  /* ---------------------------------- */
  /* Fetch Products (Cached) */
  /* ---------------------------------- */
  const { data: products = [], isLoading: loading } = useQuery({
    queryKey: queryKeys.owner.products,
    queryFn: async () => {
      const res = await api.get("/owner/products")
      return res.data || []
    },
  })

  // const handleSave = async () => {
  //   const fd = new FormData()

  //   fd.append("name", form.name)
  //   fd.append("description", form.description)
  //   fd.append("mrpPrice", form.mrpPrice)
  //   fd.append("stock", form.stock)
  //   fd.append("categoryId", form.categoryId)

  //   if (form.offerPercent) fd.append("offerPercent", form.offerPercent)
  //   if (form.sellingPrice) fd.append("sellingPrice", form.sellingPrice)
  //   if (form.deliveryCharge) fd.append("deliveryCharge", form.deliveryCharge)
  //   fd.append("bestSeller", form.bestSeller)

  //   if (form.deliveryDetails) fd.append("deliveryDetails", form.deliveryDetails)
  //   if (form.highlights) fd.append("highlights", form.highlights)
  //   if (form.warrantyInfo) fd.append("warrantyInfo", form.warrantyInfo)

  //   if (form.image) fd.append("image", form.image)

  //   try {
  //     if (product?.id) {
  //       // ✅ EDIT PRODUCT
  //       await api.put(`/owner/products/${product.id}`, fd, {
  //         headers: { "Content-Type": "multipart/form-data" },
  //       })
  //     } else {
  //       // ✅ CREATE PRODUCT
  //       await api.post("/owner/products", fd, {
  //         headers: { "Content-Type": "multipart/form-data" },
  //       })
  //     }

  //     onSaved?.()
  //     onClose()
  //     resetForm()
  //   } catch (err) {
  //     console.error("Product save failed", err)
  //     alert("Failed to save product")
  //   }
  // }

  /* ---------------------------------- */
  /* Debounce Search */
  /* ---------------------------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput])

  /* ---------------------------------- */
  /* Delete Product (Optimistic Cache Update) */
  /* ---------------------------------- */
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/owner/products/${id}`)
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.owner.products })
      const previous = queryClient.getQueryData(queryKeys.owner.products)
      queryClient.setQueryData(queryKeys.owner.products, (old = []) =>
        old.filter((p) => p.id !== id)
      )
      return { previous }
    },
    onError: (err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.owner.products, context.previous)
      }
      console.error("Delete failed", err)
      toast.error("Failed to delete product")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.products })
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.stockReport })
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.subscription })
      const shopCode = localStorage.getItem("shopCode")
      if (shopCode) {
        queryClient.invalidateQueries({ queryKey: queryKeys.publicShop.products(shopCode) })
      }
    },
  })

  const handleDelete = (id) => {
    if (!confirm(T.deleteConfirm)) return
    deleteMutation.mutate(id)
  }

  /* ---------------------------------- */
  /* Build FormData */
  /* ---------------------------------- */
  const buildProductFormData = (product) => {
    const fd = new FormData()

    fd.append("name", product.name)
    fd.append("description", product.description)
    fd.append("mrpPrice", product.mrpPrice)
    if(hasFeature("PRODUCT_OFFERS") ){
      fd.append("offerPercent", product.offerPercent)
    }

    fd.append("sellingPrice", product.sellingPrice)
    fd.append("deliveryCharge", product.deliveryCharge)
    fd.append("stock", product.stock)
    fd.append("categoryId", Number(product.categoryId))
    fd.append("bestSeller", product.bestSeller)

    // 🔥🔥 CRITICAL FIX
    // ✅ ONLY FOR ALLOWED PLANS
    if (hasFeature("PAYMENT_MODE_PER_PRODUCT")) {
      fd.append("allowUpi", String(product.allowUpi))
      fd.append("allowCod", String(product.allowCod))
    }

    if (product.deliveryDetails)
      fd.append("deliveryDetails", product.deliveryDetails)

    if (product.highlights)
      fd.append("highlights", product.highlights)

    if (product.warrantyInfo)
      fd.append("warrantyInfo", product.warrantyInfo)

    // ✅ Add mode: multiple images
    if (product.newImages?.length) {
      product.newImages.forEach(img => fd.append("images", img))
    }

    // ✅ Edit mode: replace single image
    if (product.image && product.replaceIndex !== null) {
      fd.append("replaceIndex", product.replaceIndex)
      fd.append("image", product.image)
    }



    return fd
  }


  /* ---------------------------------- */
  /* Filter + Sort (Memoized) */
  /* ---------------------------------- */
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) =>
        (p.name ?? "")
          .toLowerCase()
          .includes((search ?? "").toLowerCase())
      )
      .sort((a, b) => {
        if (sortBy === "name-asc") return a.name.localeCompare(b.name)
        if (sortBy === "name-desc") return b.name.localeCompare(a.name)
        if (sortBy === "price-asc") return a.sellingPrice - b.sellingPrice
        if (sortBy === "price-desc") return b.sellingPrice - a.sellingPrice
        if (sortBy === "stock-asc") return a.stock - b.stock
        if (sortBy === "stock-desc") return b.stock - a.stock
        return 0
      })
  }, [products, search, sortBy])

  return (
    <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                    p-6  border border-gray-100">

      {/* HEADER */}
      <div className="mb-6 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">

          {/* Search */}
          <Input
            placeholder={T.searchProducts}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full sm:w-52 h-10 rounded-xl"
          />

          {/* Sort */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-56 h-10 rounded-xl">
              <SelectValue placeholder={T.sortBy} />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="name-asc">{T.sortNameAsc}</SelectItem>
              <SelectItem value="name-desc">{T.sortNameDesc}</SelectItem>
              <SelectItem value="price-asc">{T.sortPriceAsc}</SelectItem>
              <SelectItem value="price-desc">{T.sortPriceDesc}</SelectItem>
              <SelectItem value="stock-asc">{T.sortStockAsc}</SelectItem>
              <SelectItem value="stock-desc">{T.sortStockDesc}</SelectItem>
            </SelectContent>
          </Select>

        </div>

        <Button
          onClick={() => navigate("/dashboard/inventory/products/new")}
          className="rounded-xl px-6"
        >
          + {T.addProduct}
        </Button>

      </div>

      {/* TABLE */}
      <div className="md:hidden space-y-4">
        {filteredProducts.map((p) => (
          <div
            key={p.id}
            className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition"
          >
            {/* TOP SECTION */}
            <div className="flex gap-4 items-start">

              {/* Image */}
              <div className="relative h-16 w-16 flex-shrink-0 rounded-xl overflow-hidden border bg-gray-50">

                {p.bestSeller && (
                  <span className="absolute top-1 left-1 text-[10px] font-bold bg-purple-600 text-white px-2 py-0.5 rounded">
                    BEST
                  </span>
                )}

                <img
                  src={
                    p.imageUrls?.length
                      ? p.imageUrls[0]
                      : "/placeholder-image.jpg"
                  }
                  alt={p.name || "Product"}
                  className="h-full w-full object-cover"
                />

              </div>

              {/* Product Info */}
              <div className="flex-1">

                <div className="flex justify-between items-start">
                  <p className="font-semibold text-gray-900 text-sm line-clamp-2">
                    {p.name}
                  </p>

                  
                </div>

                <p className="text-xs text-gray-500 mt-1">
                  {p.categoryName}
                </p>

                {/* Price */}
                <p className="text-lg font-bold text-gray-900 mt-1">
                  ₹{p.sellingPrice}
                </p>

              </div>
            </div>

            {/* PRODUCT META */}
            <div className="flex items-center justify-between mt-4">

              {/* Stock */}
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${p.stock > 0
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-600"
                  }`}
              >
                {p.stock} {T.inStock}
              </span>

              {/* Payment */}
              <div className="flex gap-2 text-xs">

                {p.allowCod && (
                  <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">
                    {T.cod}
                  </span>
                )}

                {p.allowUpi && (
                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100">
                    {T.upi}
                  </span>
                )}

              </div>
            </div>

            {/* DELIVERY */}
            {p.deliveryCharge > 0 && (
              <p className="text-xs text-gray-500 mt-3">
                {T.deliveryCharge}: <span className="font-medium text-gray-700">₹{p.deliveryCharge}</span>
              </p>
            )}

            {/* ACTIONS */}
            <div className="flex gap-2 mt-4">

              <button
                onClick={() =>
                  navigate(`/dashboard/inventory/products/${p.id}/edit`, {
                    state: { product: p },
                  })
                }
                className="flex-1 text-sm font-semibold bg-blue-50 text-blue-700 py-2 rounded-xl hover:bg-blue-100 transition"
              >
                {T.edit}
              </button>

              <button
                onClick={() => handleDelete(p.id)}
                className="flex-1 text-sm font-semibold bg-red-50 text-red-600 py-2 rounded-xl hover:bg-red-100 transition"
              >
                {T.delete}
              </button>

            </div>
          </div>
        ))}
      </div>
      {/* DESKTOP TABLE */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border shadow-sm">
        
        <table className="w-full text-sm border-separate border-spacing-0">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">{T.product}</th>
              <th className="px-4 py-3 text-center">{T.price}</th>
              <th className="px-4 py-3 text-center">{T.stock}</th>
              <th className="px-4 py-3 text-center">{T.category}</th>
              <th className="px-4 py-3 text-center">{T.status}</th>
              <th className="px-4 py-3 text-center">{T.cod}</th>
              <th className="px-4 py-3 text-center">{T.upi}</th>
              <th className="px-4 py-3 text-center">{T.deliveryCharge}</th>
              <th className="px-4 py-3 text-right">{T.actions}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr>
                <td colSpan="9" className="p-8 text-center text-gray-400">
                  {T.loadingProducts}
                </td>
              </tr>
            )}

            {!loading && filteredProducts.length === 0 && (
              <tr>
                <td colSpan="9" className="p-10 text-center">
                  <p className="text-gray-400 font-medium">{T.noProductsFound}</p>
                  <p className="text-xs text-gray-500 mt-1">{T.adjustFilters}</p>
                </td>
              </tr>
            )}
            {/* MOBILE PRODUCT LIST */}
           
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50 transition">
                {/* Product */}
                <td className="px-4 py-3 flex items-center gap-3">
                  <img
                    src={
                      p.imageUrls?.length
                        ? `${p.imageUrls[0]}`
                        : "/placeholder-image.jpg"
                    }
                    className="h-12 w-12 rounded-lg object-cover border"
                    alt=""
                  />

                  <div className="flex flex-col pr-7">
                    <p className="font-medium text-gray-900">{p.name}</p>
                    <p className={`text-xs font-semibold ${p.active ? "text-green-600" : "text-red-500"}`}>
                      {p.active ? T.active : T.inactive}
                    </p>
                  </div>
                </td>

                {/* Price */}
                <td className="px-4 py-3 text-center font-medium">₹{p.sellingPrice}</td>

                {/* Stock */}
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${p.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                      }`}
                  >
                    {p.stock} {T.units}
                  </span>
                </td>

                {/* Category */}
                <td className="px-4 py-3 text-center">{p.categoryName}</td>

                {/* Status / Best Seller */}
                <td className="px-4 py-3 text-center">
                  {p.bestSeller ? (
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs text-purple-700 font-semibold">
                      {T.bestSeller}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500">—</span>
                  )}
                </td>

                {/* COD */}
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${p.allowCod ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                      }`}
                  >
                    {T.cod}
                  </span>
                </td>

                {/* UPI */}
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${p.allowUpi ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
                      }`}
                  >
                    {T.upi}
                  </span>
                </td>
                {/* Delivery Charge */}
                <td className="px-4 py-3 text-center">
                  {p.deliveryCharge  ? (
                    <span className="text-sm font-medium">₹{p.deliveryCharge}</span>
                  ) : (
                    <span className="text-xs text-gray-500">—</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 text-right space-x-3">
                  <button
                    onClick={() =>
                      navigate(`/dashboard/inventory/products/${p.id}/edit`, {
                        state: { product: p },
                      })
                    }
                    className="text-blue-600 font-medium hover:underline"
                  >
                    {T.edit}
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="text-red-600 font-medium hover:underline"
                  >
                    {T.delete}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  )
}
