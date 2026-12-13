import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Loader2, Lock, LucideImageOff, Upload } from "lucide-react"
import toast from "react-hot-toast"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import { Button } from "@/components/ui/button"
import Togle from "@/components/inventory/Toggle"
import useFeatures from "@/components/useFeatures"
import useOwnerInventoryT from "@/components/TranslateOwner/useOwnerInventoryT"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"

const getProductImageUrls = (product) => {
  if (!product?.imageUrls) return []
  return product.imageUrls.map((url, index) => ({
    index,
    url: `${url}`,
  }))
}

const INITIAL_FORM = {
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
  newImages: [],
  newImagesPreview: [],
  replaceIndex: null,
  image: null,
  imagePreview: "",
}

/** Dedicated full-page form for adding or editing an inventory product. */
export default function ProductFormPage() {
  const { productId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const T = useOwnerInventoryT()
  const { hasFeature } = useFeatures()

  const isEdit = Boolean(productId)
  const cachedProduct =
    location.state?.product ??
    queryClient
      .getQueryData(queryKeys.owner.products)
      ?.find((p) => String(p.id) === String(productId)) ??
    null

  const [form, setForm] = useState(INITIAL_FORM)

  const hasProductOffers = hasFeature("PRODUCT_OFFERS")
  const hasPaymentModePerProduct = hasFeature("PAYMENT_MODE_PER_PRODUCT")
  const hasMulti3 = hasFeature("MULTI_IMAGE_3")
  const hasMulti5 = hasFeature("MULTI_IMAGE_5")

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.owner.categories,
    queryFn: async () => {
      const res = await api.get("/owner/categories")
      return res.data || []
    },
  })

  const { data: fetchedProduct, isLoading: loadingProduct } = useQuery({
    queryKey: queryKeys.owner.product(productId),
    enabled: isEdit && !cachedProduct,
    queryFn: async () => {
      const res = await api.get("/owner/products")
      const found = (res.data || []).find((p) => String(p.id) === String(productId))
      if (!found) throw new Error("Product not found")
      return found
    },
  })

  const product = cachedProduct ?? fetchedProduct ?? null

  useEffect(() => {
    if (!product) {
      setForm(INITIAL_FORM)
      return
    }
    setForm({
      ...INITIAL_FORM,
      name: product.name ?? "",
      description: product.description ?? "",
      mrpPrice: product.mrpPrice ?? "",
      offerPercent: product.offerPercent ?? "",
      sellingPrice: product.sellingPrice ?? "",
      deliveryCharge: product.deliveryCharge ?? "",
      stock: product.stock ?? "",
      categoryId: product.categoryId ? String(product.categoryId) : "",
      bestSeller: !!product.bestSeller,
      deliveryDetails: product.deliveryDetails ?? "",
      highlights: product.highlights ?? "",
      warrantyInfo: product.warrantyInfo ?? "",
      allowUpi: product.allowUpi ?? true,
      allowCod: product.allowCod ?? true,
    })
  }, [product])

  // Remember the latest previews and free them only when the page is closed.
  // (Freeing them on every change broke the pictures of the first batch when more were added.)
  const previewsRef = useRef({ list: [], single: null })
  useEffect(() => {
    previewsRef.current = { list: form.newImagesPreview, single: form.imagePreview }
  }, [form.newImagesPreview, form.imagePreview])

  useEffect(() => {
    return () => {
      const { list, single } = previewsRef.current
      list.forEach((url) => URL.revokeObjectURL(url))
      if (single && single.startsWith("blob:")) {
        URL.revokeObjectURL(single)
      }
    }
  }, [])

  const maxImages = hasMulti5 ? 5 : hasMulti3 ? 3 : 1
  const existingCount = product?.imageUrls?.length ?? 0
  const newCount = form.newImages.length
  const remainingSlots = maxImages - (existingCount + newCount)

  const removeNewImage = (index) => {
    setForm((prev) => {
      const updatedImages = [...prev.newImages]
      const updatedPreviews = [...prev.newImagesPreview]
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

  const buildProductFormData = () => {
    const fd = new FormData()
    fd.append("name", form.name)
    fd.append("description", form.description)
    fd.append("mrpPrice", form.mrpPrice)
    if (hasProductOffers) {
      fd.append("offerPercent", form.offerPercent)
    }
    fd.append("sellingPrice", form.sellingPrice)
    fd.append("deliveryCharge", form.deliveryCharge)
    fd.append("stock", form.stock)
    fd.append("categoryId", Number(form.categoryId))
    fd.append("bestSeller", form.bestSeller)

    if (hasPaymentModePerProduct) {
      fd.append("allowUpi", String(form.allowUpi))
      fd.append("allowCod", String(form.allowCod))
    }

    if (form.deliveryDetails) fd.append("deliveryDetails", form.deliveryDetails)
    if (form.highlights) fd.append("highlights", form.highlights)
    if (form.warrantyInfo) fd.append("warrantyInfo", form.warrantyInfo)

    if (form.newImages?.length) {
      form.newImages.forEach((img) => fd.append("images", img))
    }

    if (form.image && form.replaceIndex !== null) {
      fd.append("replaceIndex", form.replaceIndex)
      fd.append("image", form.image)
    }

    return fd
  }

  const saveMutation = useMutation({
    mutationFn: async (formData) => {
      if (isEdit && product) {
        const res = await api.put(`/owner/products/${product.id}`, formData)
        return res.data
      }
      const res = await api.post("/owner/products", formData)
      return res.data
    },
    onSuccess: (savedProduct) => {
      if (savedProduct) {
        queryClient.setQueryData(queryKeys.owner.products, (old = []) =>
          isEdit
            ? old.map((p) => (p.id === savedProduct.id ? savedProduct : p))
            : [...old, savedProduct]
        )
        queryClient.setQueryData(queryKeys.owner.product(savedProduct.id), savedProduct)
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.owner.products })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.stockReport })
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.subscription })
      const shopCode = localStorage.getItem("shopCode")
      if (shopCode) {
        queryClient.invalidateQueries({ queryKey: queryKeys.publicShop.products(shopCode) })
      }

      toast.success(isEdit ? T.productUpdated : T.productAdded)
      navigate("/dashboard/inventory")
    },
    onError: (err) => {
      console.error("Save failed", err)
      toast.error(err.response?.data?.message || T.productSaveFailed)
    },
  })

  const saving = saveMutation.isPending

  const handleSave = (e) => {
    e?.preventDefault()

    // Check the form before sending
    const mrp = Number(form.mrpPrice)
    const selling = form.sellingPrice === "" ? null : Number(form.sellingPrice)
    if (!String(form.name).trim()) {
      toast.error(T.validationName)
      return
    }
    if (!(mrp > 0)) {
      toast.error(T.validationMrp)
      return
    }
    if (selling !== null && (Number.isNaN(selling) || selling < 0 || selling > mrp)) {
      toast.error(T.validationSelling)
      return
    }
    if (!form.categoryId) {
      toast.error(T.validationCategory)
      return
    }

    saveMutation.mutate(buildProductFormData())
  }

  if (loadingProduct) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-500">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="text-sm font-medium">{T.loadingProducts}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-6">

        {/* TOP HEADER BAR */}
        <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white p-6 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/dashboard/inventory")}
              className="mt-0.5 sm:mt-0 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 transition"
              aria-label="Back to inventory"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                {isEdit ? T.editProduct : T.addProduct}
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {T.enterProductDetails}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/dashboard/inventory")}
              disabled={saving}
              className="rounded-xl"
            >
              {T.cancel}
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl min-w-[140px]"
            >
              {saving ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEdit ? T.updating : T.saving}
                </span>
              ) : isEdit ? (
                T.updateProduct
              ) : (
                T.saveProduct
              )}
            </Button>
          </div>
        </div>

        {/* FORM GRID */}
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT COLUMN (Main Details) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Basic Information */}
            <FormCard title={T.basicInformation}>
              <FieldInput
                label={T.productName}
                placeholder={T.productName}
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
              />
              <FieldTextarea
                label="Description"
                placeholder={T.productDesc}
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
              />
            </FormCard>

            {/* Pricing & Inventory */}
            <FormCard title={`${T.pricing} & ${T.inventory}`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FieldInput
                  type="number"
                  placeholder="2500"
                  label={T.mrp}
                  value={form.mrpPrice}
                  onChange={(v) => setForm({ ...form, mrpPrice: v })}
                />

                {hasProductOffers ? (
                  <FieldInput
                    type="number"
                    label={T.offerPercent}
                    value={form.offerPercent}
                    onChange={(v) => setForm({ ...form, offerPercent: v })}
                  />
                ) : (
                  <div className="flex flex-col justify-end">
                    <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-3 py-2.5 text-xs text-gray-500 flex items-center gap-2">
                      <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                      <span>{T.productOffersLocked}</span>
                    </div>
                  </div>
                )}

                <FieldInput
                  type="number"
                  label={T.sellingPrice}
                  placeholder={T.sellingPriceHolder}
                  value={form.sellingPrice}
                  onChange={(v) => setForm({ ...form, sellingPrice: v })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <FieldInput
                  type="number"
                  placeholder={T.inStockProduct}
                  label={T.stock}
                  value={form.stock}
                  onChange={(v) => setForm({ ...form, stock: v })}
                />

                <CategorySelect
                  label={T.selectCategory}
                  value={String(form.categoryId)}
                  options={categories}
                  onChange={(v) => setForm({ ...form, categoryId: v })}
                  placeholder={T.selectCategory}
                />

                <FieldInput
                  type="number"
                  placeholder="40"
                  label={T.deliveryCharge}
                  value={form.deliveryCharge}
                  onChange={(v) => setForm({ ...form, deliveryCharge: v })}
                />
              </div>
            </FormCard>

            {/* Additional Info */}
            <FormCard title={T.additionalInfo}>
              <div className="pb-1">
                <Togle
                  label={T.bestSeller}
                  value={form.bestSeller}
                  onChange={(v) => setForm({ ...form, bestSeller: v })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldInput
                  label={T.deliveryDetails}
                  placeholder={T.deliveryDetailsPlaceholder}
                  value={form.deliveryDetails}
                  onChange={(v) => setForm({ ...form, deliveryDetails: v })}
                />

                <FieldInput
                  label={T.warrantyInfo}
                  placeholder={T.warrantyInfoPlaceholder}
                  value={form.warrantyInfo}
                  onChange={(v) => setForm({ ...form, warrantyInfo: v })}
                />
              </div>

              <FieldInput
                label={T.highlights}
                placeholder={T.highlightsPlaceholder}
                value={form.highlights}
                onChange={(v) => setForm({ ...form, highlights: v })}
              />
            </FormCard>

          </div>

          {/* RIGHT COLUMN (Images & Payment) */}
          <div className="lg:col-span-4 space-y-6">

            {/* Product Images */}
            <FormCard
              title="Product Images"
              subtitle={T.planImageLimit(maxImages)}
            >
              {isEdit && product && getProductImageUrls(product).length > 0 && (
                <div className="grid grid-cols-3 gap-3">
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
                      className={`relative rounded-xl border-2 p-1 transition ${
                        form.replaceIndex === img.index
                          ? "border-orange-500"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <img
                        src={img.url}
                        alt=""
                        className="h-20 w-full object-cover rounded-lg"
                      />
                      {form.replaceIndex === img.index && (
                        <span className="absolute top-1 right-1 rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {T.selected}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {form.replaceIndex !== null && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-orange-600">
                    Click below to replace selected image:
                  </p>
                  <label className="relative cursor-pointer h-36 w-full border-2 border-dashed border-orange-300 rounded-2xl flex items-center justify-center overflow-hidden bg-orange-50/30">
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
                      src={form.imagePreview}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </label>
                </div>
              )}

              {remainingSlots > 0 && (
                <label className="cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/70 hover:bg-gray-100/70 transition p-6 flex flex-col items-center justify-center text-center gap-2">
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
                      setForm((prev) => ({
                        ...prev,
                        newImages: [...prev.newImages, ...files],
                        newImagesPreview: [
                          ...prev.newImagesPreview,
                          ...files.map((f) => URL.createObjectURL(f)),
                        ],
                      }))
                    }}
                  />
                  <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-gray-600">
                    {T.addMoreImages(remainingSlots)}
                  </p>
                </label>
              )}

              {form.newImagesPreview.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {form.newImagesPreview.map((src, i) => (
                    <div key={i} className="relative h-20 group rounded-xl overflow-hidden border border-gray-200">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeNewImage(i)}
                          className="flex flex-col items-center text-white"
                        >
                          <LucideImageOff className="h-5 w-5" />
                          <span className="text-[11px] font-medium mt-0.5">{T.remove}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </FormCard>

            {/* Payment Options */}
            <FormCard title={T.paymentOptions}>
              {isEdit && hasPaymentModePerProduct ? (
                <div className="space-y-4">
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
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-4 text-xs text-gray-600 space-y-1">
                  <p>{T.paymentOption1}</p>
                  <p className="text-gray-500">{T.paymentOption2}</p>
                </div>
              )}
            </FormCard>

          </div>
        </form>
      </main>

      <footer className="py-4 text-center text-xs text-gray-500">
        © Copyright 2025. All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>
      </footer>
    </div>
  )
}

function FormCard({ title, subtitle, children }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-lg border border-gray-100 space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  )
}

function FieldInput({ label, value, onChange, type = "text", placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary transition"
      />
    </div>
  )
}

function FieldTextarea({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm min-h-[110px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary transition"
      />
    </div>
  )
}

function CategorySelect({ label, value, onChange, options, placeholder }) {
  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
        </label>
      )}
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger className="w-full h-[42px] rounded-xl border border-gray-200 bg-gray-50">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="w-full bg-white">
          {options?.map((o) => (
            <SelectItem key={o.id} value={String(o.id)}>
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

