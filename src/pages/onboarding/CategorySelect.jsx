import { useState, useRef, useEffect } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"

/* ---------- Shop Categories ---------- */
const shopCategories = [
  "Grocery / Kirana",
  "Supermarket",
  "Restaurant",
  "Cafe",
  "Bakery",
  "Sweet Shop",
  "Tea / Juice Shop",
  "Clothing",
  "Footwear",
  "Electronics",
  "Mobile Store",
  "Computer Store",
  "Furniture",
  "Home Decor",
  "Hardware",
  "Stationery",
  "Book Store",
  "Pharmacy / Medical",
  "Optical",
  "Cosmetics",
  "Salon",
  "Spa",
  "Gym / Fitness",
  "Pet Store",
  "Toy Store",
  "Jewellery",
  "Watch Store",
  "Sports Store",
  "Gift Shop",
  "Flower Shop",
  "Automobile Accessories",
  "Bike Service",
  "Car Service",
  "Laundry / Dry Clean",
  "Tailor",
  "Meat Shop",
  "Fish Market",
  "Vegetable Shop",
  "Fruit Shop",
  "Internet Cafe",
  "Printing Shop",
  "Repair Center",
  "Other",
]

const normalize = (text) =>
  text.toLowerCase().replace(/\s+/g, "")

export default function CategorySection({ value, onChange }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(value || "")
  const wrapperRef = useRef(null)

  const filtered = shopCategories.filter((cat) =>
    normalize(cat).includes(normalize(search))
  )

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div className="space-y-1 relative" ref={wrapperRef}>
      <label className="block text-sm font-medium text-gray-700">
        {t("onboarding.category.label")}
      </label>

      {/* INPUT */}
      <div className="relative">
        <input
          type="text"
          placeholder={t("onboarding.category.placeholder")}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setOpen(true)
            // A category typed exactly (any capitals or spaces) counts as chosen;
            // anything else clears the choice, so a half-typed word is never sent
            const exact = shopCategories.find(
              (c) => normalize(c) === normalize(e.target.value)
            )
            onChange(exact || "")
          }}
          onFocus={() => setOpen(true)}
          className={cn(
            "w-full h-11 rounded-xl border bg-white px-4 pr-10 text-sm",
            "transition-all outline-none",
            "border-gray-300",
            " focus:ring-4 focus:ring-primary/10"
          )}
        />

        <ChevronsUpDown
          className={cn(
            "absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2",
            "text-gray-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </div>

      {/* DROPDOWN */}
      {open && (
        <div
          className={cn(
            "absolute z-50 mt-2 w-full overflow-hidden",
            "rounded-2xl border bg-white/95 backdrop-blur-xl",
            "shadow-xl animate-in fade-in zoom-in-95"
          )}
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              {t("onboarding.category.noResult")}
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {filtered.map((category) => {
                const selected = value === category
                return (
                  <li
                    key={category}
                    onClick={() => {
                      onChange(category)
                      setSearch(category)
                      setOpen(false)
                    }}
                    className={cn(
                      "group flex cursor-pointer items-center gap-2",
                      "px-4 py-2 text-sm transition-colors",
                      selected
                        ? "bg-primary/10 text-primary"
                        : "text-gray-700 hover:bg-gray-100"
                    )}
                  >
                    <Check
                      className={cn(
                        "h-4 w-4 shrink-0 transition-opacity",
                        selected ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="flex-1">{category}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
