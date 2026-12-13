import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Edit, Trash2 } from "lucide-react"
import api from "@/lib/axios"
import toast from "react-hot-toast"
import useOwnerInventoryT from "@/components/TranslateOwner/useOwnerInventoryT"


export default function CategorySection() {
  const T = useOwnerInventoryT()
  const [categories, setCategories] = useState([])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const [editCategory, setEditCategory] = useState(null) // ✅ Added for edit

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const res = await api.get("/owner/categories")
      setCategories(res.data)
    } catch (err) {
      console.error("Failed to load categories", err)
    }
  }

  // ✅ Handles both Add and Edit
  const handleSaveCategory = async (e) => {
    e.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) return

    // Refuse a name that another category already has (capital letters do not matter)
    const duplicate = categories.some(
      (c) =>
        c.id !== editCategory?.id &&
        String(c.name).trim().toLowerCase() === cleanName.toLowerCase()
    )
    if (duplicate) {
      toast.error(T.categoryExists)
      return
    }

    setLoading(true)

    try {
      if (editCategory) {
        // UPDATE
        const res = await api.put(`/owner/categories/${editCategory.id}`, {
          name: cleanName,
        })
        setCategories((prev) =>
          prev.map((c) => (c.id === editCategory.id ? res.data : c))
        )
        toast.success(T.categoryUpdated)
      } else {
        // CREATE
        const res = await api.post("/owner/categories", { name: cleanName })
        setCategories((prev) => [...prev, res.data])
        toast.success(T.categoryCreated)
      }

      setName("")
      setEditCategory(null)
      setOpen(false)
    } catch (err) {
      console.error("Save failed", err)
      toast.error(T.saveFailed)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    // Ask first: a deleted category cannot be brought back
    if (!window.confirm(T.confirmDeleteCategory)) return

    try {
      await api.delete(`/owner/categories/${id}`)
      setCategories(categories.filter((c) => c.id !== id))
      toast.success(T.categoryDeleted)
    } catch (err) {
      console.error("Delete failed", err)
      toast.error(T.deleteFailed)
    }
  }

  return (
    <>
      {/* CATEGORY CARD */}
      <div className="rounded-3xl bg-white p-6 border border-gray-100 transition-transform shadow-lg">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 tracking-tight">
            {T.categories}
          </h3>
          <Button
            size="sm"
            className="bg-primary text-white hover:bg-primary/90 transition-shadow"
            onClick={() => {
              setOpen(true)
              setEditCategory(null)
              setName("")
            }}
          >
            + {T.addCategory}
          </Button>
        </div>

        {/* Content */}
        {categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center bg-gray-50 flex flex-col items-center justify-center gap-4">
            <p className="text-sm text-gray-500">
              {T.noCategories}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 hover:bg-gray-100 transition"
              onClick={() => {
                setOpen(true)
                setEditCategory(null)
                setName("")
              }}
            >
              {T.createFirstCategory}
            </Button>
          </div>
        ) : (
            <div className="flex flex-wrap gap-3 max-h-56 overflow-y-auto pr-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="group relative flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-gray-900 transition-all border border-gray-200 shadow-sm hover:border-purple-300"
              >
                {/* Category Name */}
                <span className="inline-block rounded-lg px-2.5 py-1 text-xs font-semibold text-purple-700 bg-purple-50">
                  {cat.name}
                </span>

                {/* Edit & Delete Buttons */}
                <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      setEditCategory(cat)
                      setName(cat.name)
                      setOpen(true)
                    }}
                    className="p-1 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                    title={T.editCategory}
                  >
                    <Edit size={15} />
                  </button>

                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="p-1 rounded-lg text-red-600 hover:bg-red-50 transition"
                    title={T.deleteCategory}
                    aria-label={T.deleteCategory}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>



      {/* ADD / EDIT CATEGORY MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 transform transition-transform scale-95 animate-scale-in">

            {/* Header */}
            <h3 className="text-lg font-semibold text-gray-900">
              {editCategory ? T.editCategory : T.addNewCategory}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {T.organizeProducts}
            </p>

            {/* Form */}
            <form onSubmit={handleSaveCategory} className="mt-6 space-y-4">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={T.categoryNamePlaceholder}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                autoFocus
              />

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="hover:bg-gray-100 transition"
                  onClick={() => {
                    setOpen(false)
                    setEditCategory(null)
                    setName("")
                  }}
                >
                  {T.cancel}
                </Button>

                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-primary text-white hover:bg-primary/90 transition"
                >
                  {loading ? T.saving : T.saveCategory}
                </Button>
              </div>
            </form>

          </div>
        </div>

      )}
    </>
  )
}
