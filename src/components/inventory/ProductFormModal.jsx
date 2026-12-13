import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import api from "@/lib/axios"
import Togle from "./Toggle"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Lock, LucideImageOff } from "lucide-react"
import useOwnerInventoryT from "../TranslateOwner/useOwnerInventoryT"

/* =======================
   PRODUCT FORM MODAL
======================= */
const getProductImageUrls = (product) => {
  if (!product?.imageUrls) return []
  return product.imageUrls.map((url, index) => ({
    index,
    url: `${url}`,
  }))
}



export default function ProductFormModal({
  open,
  onClose,
  product,
  onSaved,
  saving,
  hasProductOffers,
  hasPaymentModePerProduct,
  hasMulti3,
  hasMulti5,
}) {
  const T = useOwnerInventoryT()
  /* ---------- STATE ---------- */

  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    name: "",
    description: "",
    mrpPrice: "",
    offerPercent: "",
    sellingPrice: "",
    deliveryCharge: "",
    stock: "",
    categoryId: "",
    bestSeller: false,
    deliveryDetails: "",
    highlights: "",
    warrantyInfo: "",


    allowUpi: true,
    allowCod: true,


    // For add mode: multiple files
    newImages: [],           // File[]
    newImagesPreview: [],    // string[] for previews

    // For edit mode
    replaceIndex: null,      // orderIndex of image to replace
    image: null,             // file to replace
    imagePreview: "",        // preview for replaced image
  })


  /* ---------- EFFECTS ---------- */

  useEffect(() => {
    if (open) fetchCategories()
  }, [open])

  useEffect(() => {
    if (product) {
      setForm((prev) => ({
        ...prev,
        name: product.name ?? "",
        description: product.description ?? "",
        mrpPrice: product.mrpPrice ?? "",
        offerPercent: product.offerPercent ?? "",
        sellingPrice: product.sellingPrice ?? "",
        deliveryCharge: product.deliveryCharge ?? "",
        stock: product.stock ?? "",
        categoryId: product.categoryId
          ? String(product.categoryId)
          : "",
        bestSeller: !!product.bestSeller,
        deliveryDetails: product.deliveryDetails ?? "",
        highlights: product.highlights ?? "",
        warrantyInfo: product.warrantyInfo ?? "",

        // 🔥 payment flags from backend
        allowUpi: product.allowUpi ?? true,
        allowCod: product.allowCod ?? true,


        newImages: [],          // clear any temporary files
        newImagesPreview: [],
        replaceIndex: null,
        image: null,
        imagePreview: "",
      }))
    } else {
      resetForm()
    }
  }, [product])



  const resetForm = () => {
    setForm({
      name: "",
      description: "",
      mrpPrice: "",
      offerPercent: "",
      sellingPrice: "",
      deliveryCharge: "",
      stock: "",
      categoryId: "",
      bestSeller: false,
      deliveryDetails: "",
      highlights: "",
      warrantyInfo: "",

      // 🔥 IMPORTANT
      allowUpi: true,
      allowCod: true,

      newImages: [],
      newImagesPreview: [],
      replaceIndex: null,
      image: null,
      imagePreview: "",
    })
  }



  /* ---------- API ---------- */

  const fetchCategories = async () => {
    try {
      const res = await api.get("/owner/categories")
      setCategories(res.data)
    } catch (err) {
      console.error("Failed to load categories", err)
    }
  }

  const handleSave = () => {
    onSaved?.(form)
  }

  // const handleSave = async () => {
  //   const fd = new FormData()
  //   fd.append("name", form.name)
  //   fd.append("description", form.description)
  //   fd.append("mrpPrice", form.mrpPrice)
  //   fd.append("offerPercent", form.offerPercent)
  //   fd.append("sellingPrice", form.sellingPrice)
  //   fd.append("deliveryCharge", form.deliveryCharge)
  //   fd.append("stock", form.stock)
  //   fd.append("categoryId", form.categoryId)
  //   fd.append("bestSeller", form.bestSeller)
  //   fd.append("deliveryDetails", form.deliveryDetails)
  //   fd.append("highlights", form.highlights)
  //   fd.append("warrantyInfo", form.warrantyInfo)

  //   if (product) {
  //     // Edit mode: replace single image
  //     if (form.image && form.replaceIndex !== null) {
  //       fd.append("replaceIndex", form.replaceIndex)
  //       fd.append("image", form.image)
  //     }
  //     await api.put(`/owner/products/${product.id}`, fd)
  //   } else {
  //     // Add mode: upload multiple images
  //     form.newImages.forEach((img) => fd.append("images", img))
  //     await api.post("/owner/products", fd)
  //   }

  //   onSaved?.()
  // }


  /* ---------- RENDER ---------- */
  useEffect(() => {
    return () => {
      form.newImagesPreview.forEach(URL.revokeObjectURL)
      if (form.imagePreview) URL.revokeObjectURL(form.imagePreview)
    }
  }, [form.newImagesPreview, form.imagePreview])

  if (!open) return null

  const maxImages = hasMulti5 ? 5 : hasMulti3 ? 3 : 1

  const existingCount = product?.imageUrls?.length ?? 0
  const newCount = form.newImages.length
  const remainingSlots = maxImages - (existingCount + newCount)

  const removeNewImage = (index) => {
    setForm(prev => {
      const updatedImages = [...prev.newImages]
      const updatedPreviews = [...prev.newImagesPreview]

      // Revoke URL to prevent memory leak
      URL.revokeObjectURL(updatedPreviews[index])

      updatedImages.splice(index, 1)
      updatedPreviews.splice(index, 1)

      return {
        ...prev,
        newImages: updatedImages,
        newImagesPreview: updatedPreviews,
      }
    })
  }


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* HEADER */}
        <div className="flex items-center justify-between border-b px-5 sm:px-6 py-4 sm:py-5 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">
              {product ? T.editProduct : T.addProduct}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              {T.enterProductDetails}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 transition"
          >
            ✕
          </button>
        </div>

        {/* FORM */}
        <div className="flex-1 overflow-y-auto space-y-6 sm:space-y-8 px-4 sm:px-8 py-5 sm:py-6">

          <Section title={T.basicInformation}>
            <Input label={T.productName}
              placeholder={T.productName}
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })} />

            <Textarea
              label="Description"
              placeholder={T.productDesc}
              value={form.description}
              onChange={(v) => setForm({ ...form, description: v })}
            />
          </Section>

          <Section title={T.pricing}>
            <div className="grid grid-cols-3 gap-4">
              <Input type="number"
                placeholder="2500"
                label={T.mrp}
                value={form.mrpPrice}
                onChange={(v) => setForm({ ...form, mrpPrice: v })} />

              {hasProductOffers ? (
                <Input type="number" label={T.offerPercent}
                  value={form.offerPercent}
                  onChange={(v) => setForm({ ...form, offerPercent: v })} />
              ) : (
                <p className="text-xs text-center items-center text-gray-500">
                  <Lock className="inline-block mr-1 h-4 w-4" />
                  {T.productOffersLocked}
                </p>
              )}

              <Input type="number" label={T.sellingPrice}
                placeholder={T.sellingPriceHolder}
                value={form.sellingPrice}
                onChange={(v) => setForm({ ...form, sellingPrice: v })} />
            </div>
          </Section>

          <Section title={T.inventory}>
            <div className="grid grid-cols-2 gap-4">
              <Input type="number"
                placeholder={T.inStockProduct}
                label={T.stock}

                value={form.stock}
                onChange={(v) => setForm({ ...form, stock: v })} />

              <CategorySelect
                label={T.selectCategory}
                value={String(form.categoryId)}
                options={categories}
                onChange={(v) => setForm({ ...form, categoryId: v })}
              />

            </div>
          </Section>

          <Section title={T.delivery}>
            <Input type="number"
            placeholder="40"
            label={T.deliveryCharge}
              value={form.deliveryCharge}
              onChange={(v) => setForm({ ...form, deliveryCharge: v })} />
          </Section>

          {product && hasPaymentModePerProduct ? (
            <Section title={T.paymentOptions}>
              <div className="flex gap-8">
                <Togle
                  label={T.allowUpiPayments}
                  value={form.allowUpi}
                  onChange={(v) => setForm({ ...form, allowUpi: v })}
                />

                <Togle
                  label={T.allowCashOnDelivery}
                  value={form.allowCod}
                  onChange={(v) => setForm({ ...form, allowCod: v })}
                />
              </div>
            </Section>
          ) : (
            <Section title={T.paymentOptions}>
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4">
                <p className="text-sm text-gray-600">
                  {T.paymentOption1}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {T.paymentOption2}
                </p>
              </div>
            </Section>
          )}






          <Section title={T.additionalInfo}>
            <Togle label={T.bestSeller}
              value={form.bestSeller}
              onChange={(v) => setForm({ ...form, bestSeller: v })} />

            <Input
              label={T.deliveryDetails}
              placeholder={T.deliveryDetailsPlaceholder}
              value={form.deliveryDetails}
              onChange={(v) => setForm({ ...form, deliveryDetails: v })}
            />

            <Input
              label={T.highlights}
              placeholder={T.highlightsPlaceholder}
              value={form.highlights}
              onChange={(v) => setForm({ ...form, highlights: v })}
            />

            <Input
              label={T.warrantyInfo}
              placeholder={T.warrantyInfoPlaceholder}
              value={form.warrantyInfo}
              onChange={(v) => setForm({ ...form, warrantyInfo: v })}
            />
          </Section>

          <p className="text-xs text-gray-500 mt-2 pl-3">
            {T.planImageLimit(maxImages)}
          </p>

          <Section title="Product Images">
            {/* Existing Images */}
            {product && (
              <div className="flex gap-4 flex-wrap">
                {getProductImageUrls(product).map((img) => (
                  <button
                    key={img.index}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        replaceIndex: img.index,
                        imagePreview: img.url,
                      }))
                    }
                    className={`relative rounded-xl border-2 p-1 transition
            ${form.replaceIndex === img.index
                        ? "border-orange-500"
                        : "border-gray-200 hover:border-gray-400"
                      }`}
                  >
                    <img
                      src={img.url} alt="Product"
                      className="h-24 w-24 object-cover rounded-lg"
                    />

                    {form.replaceIndex === img.index && (
                      <span className="absolute top-1 right-1 rounded bg-orange-500 px-2 py-0.5 text-xs text-white">
                        {T.selected}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Replace image */}
            <div className="mt-4 flex gap-3 flex-wrap">
              {form.replaceIndex !== null && (
                <label className="relative cursor-pointer h-40 w-40 border-2 border-dashed rounded-2xl flex items-center justify-center">
                  <input
                    type="file"
                    accept="image/*,.gif,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files[0]
                      if (!file) return
                      setForm((prev) => ({
                        ...prev,
                        image: file,
                        imagePreview: URL.createObjectURL(file),
                      }))
                    }}
                  />
                  <img
                    src={form.imagePreview} alt="Product preview"
                    className="h-full w-full object-cover rounded-2xl"
                  />
                </label>
              )}

              {/* Add mode */}
              {/* {!product && (
                <label className="relative cursor-pointer h-40 w-40 border-2 border-dashed rounded-2xl flex items-center justify-center">
                  
                  <input
                    type="file"
                    multiple
                    accept="image/*,.gif,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files)

                      if (form.newImages.length + files.length > maxImages) {
toast.error(T.planImageLimitError(remainingSlots))                        return
                      }

                      setForm(prev => ({
                        ...prev,
                        newImages: [...prev.newImages, ...files],
                        newImagesPreview: [
                          ...prev.newImagesPreview,
                          ...files.map(f => URL.createObjectURL(f)),
                        ],
                      }))
                    }}


                  />
                  

                  <div className="text-sm text-gray-500">Upload images</div>
                </label>
              )} */}
              {remainingSlots > 0 && (
                <label className="relative cursor-pointer h-40 w-40 border-2 border-dashed rounded-2xl flex items-center justify-center">
                  <input
                    type="file"
                    multiple
                    accept="image/*,.gif,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files)

                      if (files.length > remainingSlots) {
                        toast.error(T.planImageLimitError(remainingSlots))
                        return
                      }

                      setForm(prev => ({
                        ...prev,
                        newImages: [...prev.newImages, ...files],
                        newImagesPreview: [
                          ...prev.newImagesPreview,
                          ...files.map(f => URL.createObjectURL(f)),
                        ],
                      }))
                    }}

                  />

                  <div className="text-xs text-gray-500 text-center">
                    {T.addMoreImages(remainingSlots)}
                  </div>

                </label>
              )}


              {form.newImagesPreview.map((src, i) => (
                <div key={i} className="relative h-24 w-24 group">
                  <img
                    src={src} alt="New product"
                    className="h-24 w-24 object-cover rounded-lg border"
                  />

                  {/* Overlay */}
                  <div
                    className="absolute inset-0 bg-black/50
             opacity-0 group-hover:opacity-100
             transition duration-200
             rounded-lg
             flex flex-col items-center justify-center
             gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => removeNewImage(i)}
                      className="flex flex-col items-center text-white"
                    >
                      <LucideImageOff className="h-7 w-7" />
                      <span className="text-xs font-medium mt-1">
                        {T.remove}
                      </span>
                    </button>
                  </div>

                </div>
              ))}


            </div>
          </Section>




        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {T.cancel}
          </Button>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="min-w-[140px]"
          >
            {saving
              ? product
                ? T.updating
                : T.saving
              : product
                ? T.updateProduct
                : T.saveProduct}
          </Button>

          {saving && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm
                  flex items-center justify-center rounded-3xl z-50">
              <div className="flex items-center gap-3 text-sm font-medium text-gray-700">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                {T.processing}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

/* =======================
   REUSABLE COMPONENTS
======================= */

function Section({ title, children }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-4 space-y-4">
      <h4 className="text-sm font-semibold">{title}</h4>
      {children}
    </div>
  )
}

function Input({ label, value, onChange, type = "text", placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}  // ← add this
        className="w-full rounded-xl border px-4 py-2 text-sm"
      />
    </div>
  )
}

function Textarea({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}  // ← add this
        className="w-full rounded-xl border px-4 py-2 text-sm min-h-[100px]"
      />
    </div>
  )
}

// function Select({ label, value, onChange, options }) {
//   return (
//     <div className="space-y-1">
//       <label className="block text-sm font-medium text-gray-700">
//         {label}
//       </label>

//       <div className="relative">
//         <select
//           value={value}
//           onChange={(e) => onChange(e.target.value)}
//           className="
//     w-full appearance-none rounded-xl border
//     border-gray-300 bg-white px-4 py-2.5 pr-10 text-sm
//     text-gray-900
//     focus:border-blue-500 focus:ring-2 focus:ring-blue-100
//     transition shadow-sm
//   "
//         >
//           <option value="" disabled hidden>
//             Select category
//           </option>

//           {options.map((o) => (
//             <option key={o.id} value={o.id}>
//               {o.name}
//             </option>
//           ))}
//         </select>


//         {/* Chevron Icon */}
//         <svg
//           className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
//           fill="none"
//           viewBox="0 0 24 24"
//           stroke="currentColor"
//         >
//           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
//         </svg>
//       </div>
//     </div>
//   )
// }

function CategorySelect({ label, value, onChange, options }) {
  const T = useOwnerInventoryT()
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}

      <Select
        value={value ?? ""}           // 🔥 IMPORTANT FIX
        onValueChange={onChange}
      >
        <SelectTrigger className="w-full rounded-xl bg-white">
          <SelectValue placeholder={T.selectCategory} />
        </SelectTrigger>

        <SelectContent className="w-full bg-white">
          {options?.map((o) => (
            <SelectItem
              key={o.id}
              value={String(o.id)}     // 🔥 MUST BE STRING
            >
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}



function Toggle({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="hidden peer"
      />
      <div className="h-5 w-9 rounded-full bg-gray-300 peer-checked:bg-blue-600 relative">
        <span className="absolute left-0.5 top-0.5 h-4 w-4 bg-white rounded-full peer-checked:translate-x-4 transition" />
      </div>
      <span className="text-sm">{label}</span>
    </label>
  )
}
