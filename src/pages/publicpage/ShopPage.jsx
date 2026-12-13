import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { X, ListFilterIcon, ChevronLeft, ChevronRight, LayoutGrid, Tag, Menu } from "lucide-react"; // optional icons
import api from "@/lib/axios";
import { queryKeys } from "@/lib/queryKeys";
import CartPanel from "@/components/publicshop/CardPanel";
import ProductGrid from "@/components/publicshop/ProductGrid";
import ShopLayout from "./ShopLayout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FaShoppingBag } from "react-icons/fa";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import OffersSection from "@/components/publicshop/OffersSection";
import { useShop } from "@/components/publicshop/ShopContext";

const EMPTY_LIST = [];

export default function ShopPage() {
  const navigate = useNavigate();
  const shopContext = useShop();
  const shopCode = useShopCode()
  const [cartItems, setCartItems] = useState(() => {
    try {
      const key = `cart_${shopCode || "default"}`;
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  // Categories
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Filters
  const [filters, setFilters] = useState({
    priceRange: [0, 100000],
    onlyUpi: false,
    onlyCod: false,
    bestSeller: false,
    discount: null, // 10, 20, etc

  });

  // Sorting
  const [sortOption, setSortOption] = useState("default"); // default, priceLowHigh, priceHighLow, bestseller

  // Checkout form
  const [checkoutForm, setCheckoutForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
  });

  useEffect(() => {
    if (!shopCode) return;
    try {
      localStorage.setItem(`cart_${shopCode}`, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems, shopCode]);

  const { data: fetchedShop } = useQuery({
    queryKey: queryKeys.publicShop.shop(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}`);
      return res.data;
    },
  });

  const shop = shopContext?.shop || fetchedShop || null;

  const { data: categories = EMPTY_LIST } = useQuery({
    queryKey: queryKeys.publicShop.categories(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}/categories`);
      return res.data || [];
    },
  });

  const {
    data: products = EMPTY_LIST,
    isLoading: loadingProducts,
    error: productsError,
  } = useQuery({
    queryKey: queryKeys.publicShop.products(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}/products`);
      return res.data || [];
    },
  });

  const shopError = productsError
    ? productsError.response?.data?.message === "Shop is temporarily unavailable"
      ? "Shop is temporarily unavailable"
      : "Something went wrong. Please try again."
    : null;

  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter(p => p.categoryId === selectedCategory);
    }

    // Price filter
    filtered = filtered.filter(p => p.sellingPrice >= filters.priceRange[0] && p.sellingPrice <= filters.priceRange[1]);

    // Payment method filters
    if (filters.onlyUpi) filtered = filtered.filter(p => p.allowUpi);
    if (filters.onlyCod) filtered = filtered.filter(p => p.allowCod);

    // Bestseller filter
    if (filters.bestSeller) filtered = filtered.filter(p => p.bestSeller);

    // Discount filter
    if (filters.discount) filtered = filtered.filter(p => p.offerPercent >= filters.discount);

    // Sorting
    if (sortOption === "priceLowHigh") filtered.sort((a, b) => a.sellingPrice - b.sellingPrice);
    if (sortOption === "priceHighLow") filtered.sort((a, b) => b.sellingPrice - a.sellingPrice);
    if (sortOption === "bestseller") filtered.sort((a, b) => b.bestSeller - a.bestSeller);

    return filtered;
  }, [products, selectedCategory, filters, sortOption]);

  const categoryMeta = useMemo(() => {
    const counts = {};
    const thumbs = {};
    for (const p of products) {
      if (p?.categoryId != null) {
        counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
        if (!thumbs[p.categoryId] && Array.isArray(p.imageUrls) && p.imageUrls[0]) {
          thumbs[p.categoryId] = p.imageUrls[0];
        }
      }
    }
    return { totalCount: products.length, counts, thumbs };
  }, [products]);

  const selectedCategoryName = useMemo(() => {
    if (!selectedCategory) return null;
    return categories.find((c) => c.id === selectedCategory)?.name || null;
  }, [categories, selectedCategory]);

  return (
    <ShopLayout>
      {/* Categories & Filters */}
      {shopError ? (
        <div className="min-h-[90vh] flex flex-col items-center justify-center text-center px-6">
          <div className="text-5xl mb-4">
            <div className="mb-4">
              <FaShoppingBag className="h-14 w-14 text-gray-400" strokeWidth={1.5} />
            </div>
          </div>

          <h2 className="text-xl font-semibold mb-2">
            Shop Temporarily Closed
          </h2>

          <p className="text-gray-500 max-w-md">
            This shop is currently not accepting orders.
            Please check back later.
          </p>
        </div>
      ) : (
        <>
          {/* SEARCH & FILTERS (Search bar and Category filters placed first) */}
          <ProductFilter
            categories={categories}
            categoryMeta={categoryMeta}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            sortOption={sortOption}
            setSortOption={setSortOption}
            filters={filters}
            setFilters={setFilters}
          />

          {/* SHOP TOP HEADER HERO BANNER (Positioned below search & filters without any overlay) */}
          {shop?.shopBannerUrl && (!Array.isArray(shop?.offerBanners) || !shop.offerBanners.includes(shop.shopBannerUrl)) && (
            <div className="px-3 sm:px-6 md:px-12 pt-3 sm:pt-5 pb-1 bg-gray-50">
              <div className="relative w-full rounded-xl sm:rounded-2xl overflow-hidden shadow-xs border border-gray-200/80 bg-white">
                <img
                  src={shop.shopBannerUrl.split(',')[0]}
                  alt={shop.shopName || "Shop Banner"}
                  className="w-full h-auto aspect-[16/7] sm:aspect-[21/9] md:h-44 lg:h-48 object-cover object-center"
                />
              </div>
            </div>
          )}

          {/* PROMOTIONAL OFFER CARDS & BANNERS (Adaptive 1-5 cards) */}
          <OffersSection shop={shop} />


      <div className="grid grid-cols-12 gap-6 px-4 md:px-12 py-5 bg-gray-50 ">
        {/* PRODUCTS */}
        <div className="col-span-12 lg:col-span-8 xl:col-span-9">
          {selectedCategoryName && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-2.5 shadow-2xs">
              <div className="flex items-center gap-2 text-sm text-gray-700 min-w-0">
                <Tag size={14} className="text-gray-400 shrink-0" />
                <span className="truncate">
                  Showing <span className="font-semibold text-gray-900">{filteredProducts.length}</span>{" "}
                  {filteredProducts.length === 1 ? "item" : "items"} in{" "}
                  <span className="font-semibold text-gray-900">{selectedCategoryName}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition shrink-0"
              >
                <X size={13} />
                Clear
              </button>
            </div>
          )}
          <ProductGrid
            products={filteredProducts}
            loading={loadingProducts}
            onSelect={(p) => {
              const target = isSubdomainHost()
                ? `/product/${p.id}`
                : `/${shopCode}/product/${p.id}`;
              navigate(target, { state: { product: p, shopCode } });
            }}
          />
        </div>

        {/* RESPONSIVE CART (Desktop sidebar / Tablet drawer / Mobile bottom sheet) */}
        <div id="shop-cart-section" className="contents lg:block lg:col-span-4 xl:col-span-3">
          <CartPanel
            cartItems={cartItems}
            setCartItems={setCartItems}
            shopCode={shopCode}
            form={checkoutForm}
          />
        </div>
      </div>
        </>
      )}
    </ShopLayout>
  );
}


// function ProductFilter({ categories, selectedCategory, setSelectedCategory, sortOption, setSortOption, filters, setFilters }) {


//   return (
//     <div className=" px-1 md:px-12 py-2  border-gray-200  flex items-center justify-between">
//       {/* Desktop Filters */}
//       <div className="hidden md:flex flex-wrap gap-4 items-center w-full">
//         {/* Categories */}
//         <div className="flex flex-wrap gap-2">
//           <button
//             className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
//               ${!selectedCategory
//                 ? "bg-blue-600 text-white shadow hover:brightness-110"
//                 : "bg-gray-100 text-gray-700 hover:bg-gray-200"
//               }`}
//             onClick={() => setSelectedCategory(null)}
//           >
//             All
//           </button>

//           {categories.map(cat => (
//             <button
//               key={cat.id}
//               className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
//                 ${selectedCategory === cat.id
//                   ? "bg-blue-600 text-white shadow hover:brightness-110"
//                   : "bg-gray-100 text-gray-700 hover:bg-gray-200"
//                 }`}
//               onClick={() => setSelectedCategory(cat.id)}
//             >
//               {cat.name}
//             </button>
//           ))}
//         </div>

//         {/* Sort & Filters */}
//         <div className="flex flex-wrap gap-2 ml-auto items-center">
//           <select
//             className="border border-gray-300 rounded-lg px-4 py-2 text-sm shadow-sm hover:border-gray-400 transition"
//             value={sortOption}
//             onChange={(e) => setSortOption(e.target.value)}
//           >
//             <option value="default">Sort by Default</option>
//             <option value="priceLowHigh">Price: Low to High</option>
//             <option value="priceHighLow">Price: High to Low</option>
//             <option value="bestseller">Bestseller</option>
//           </select>

//           {/* Filters */}
//           <button
//             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//               ${filters.onlyUpi ? "bg-green-600 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//             onClick={() => setFilters({ ...filters, onlyUpi: !filters.onlyUpi })}
//           >
//             UPI Only
//           </button>

//           <button
//             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//               ${filters.onlyCod ? "bg-green-600 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//             onClick={() => setFilters({ ...filters, onlyCod: !filters.onlyCod })}
//           >
//             COD Only
//           </button>

//           <button
//             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//               ${filters.bestSeller ? "bg-yellow-500 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//             onClick={() => setFilters({ ...filters, bestSeller: !filters.bestSeller })}
//           >
//             Bestseller
//           </button>

//           <select
//             className="border border-gray-300 rounded-lg px-4 py-2 text-sm shadow-sm hover:border-gray-400 transition"
//             value={filters.discount || ""}
//             onChange={(e) => setFilters({ ...filters, discount: Number(e.target.value) || null })}
//           >
//             <option value="">Discount</option>
//             <option value="10">10% & above</option>
//             <option value="20">20% & above</option>
//             <option value="30">30% & above</option>
//           </select>
//         </div>
//       </div>

//       {/* Floating Mobile Filter Button */}
//       <div className="md:hidden fixed top-15 right-3 z-50">
//         <button
//           onClick={() => setMobileOpen(true)}
//           className="flex items-center gap-2 px-3 py-2 rounded-lg  bg-blue-500 text-white shadow-lg
//                hover:brightness-110 active:scale-95
//                transition-all duration-200"
//         >
//           <ListFilterIcon size={18} />
//         </button>
//       </div>


//       {/* Mobile Filter Panel */}
//       {mobileOpen && (
//         <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
//           <div className="bg-white w-3/4 max-w-sm p-6 overflow-y-auto">
//             <div className="flex justify-between items-center mb-4">
//               <h2 className="text-lg font-semibold">Filters</h2>
//               <button onClick={() => setMobileOpen(false)}><X size={20} /></button>
//             </div>

//             {/* Categories */}
//             <div className="mb-4">
//               <h3 className="font-medium mb-2">Categories</h3>
//               <div className="flex flex-wrap gap-2">
//                 <button
//                   className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
//                     ${!selectedCategory
//                       ? "bg-blue-600 text-white shadow hover:brightness-110"
//                       : "bg-gray-100 text-gray-700 hover:bg-gray-200"
//                     }`}
//                   onClick={() => setSelectedCategory(null)}
//                 >
//                   All
//                 </button>
//                 {categories.map(cat => (
//                   <button
//                     key={cat.id}
//                     className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
//                       ${selectedCategory === cat.id
//                         ? "bg-blue-600 text-white shadow hover:brightness-110"
//                         : "bg-gray-100 text-gray-700 hover:bg-gray-200"
//                       }`}
//                     onClick={() => setSelectedCategory(cat.id)}
//                   >
//                     {cat.name}
//                   </button>
//                 ))}
//               </div>
//             </div>

//             {/* Sort */}
//             <div className="mb-4">
//               <h3 className="font-medium mb-2">Sort</h3>
//               <select
//                 className="border border-gray-300 rounded-lg px-4 py-2 text-sm shadow-sm w-full"
//                 value={sortOption}
//                 onChange={(e) => setSortOption(e.target.value)}
//               >
//                 <option value="default">Sort by Default</option>
//                 <option value="priceLowHigh">Price: Low to High</option>
//                 <option value="priceHighLow">Price: High to Low</option>
//                 <option value="bestseller">Bestseller</option>
//               </select>
//             </div>

//             {/* Other Filters */}
//             <div className="mb-4 flex flex-col gap-2">
//               <button
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//                   ${filters.onlyUpi ? "bg-green-600 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//                 onClick={() => setFilters({ ...filters, onlyUpi: !filters.onlyUpi })}
//               >
//                 UPI Only
//               </button>

//               <button
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//                   ${filters.onlyCod ? "bg-green-600 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//                 onClick={() => setFilters({ ...filters, onlyCod: !filters.onlyCod })}
//               >
//                 COD Only
//               </button>

//               <button
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow
//                   ${filters.bestSeller ? "bg-yellow-500 text-white hover:brightness-110" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
//                 onClick={() => setFilters({ ...filters, bestSeller: !filters.bestSeller })}
//               >
//                 Bestseller
//               </button>

//               <select
//                 className="border border-gray-300 rounded-lg px-4 py-2 text-sm shadow-sm w-full"
//                 value={filters.discount || ""}
//                 onChange={(e) => setFilters({ ...filters, discount: Number(e.target.value) || null })}
//               >
//                 <option value="">Discount</option>
//                 <option value="10">10% & above</option>
//                 <option value="20">20% & above</option>
//                 <option value="30">30% & above</option>
//               </select>
//             </div>

//             <button
//               onClick={() => setMobileOpen(false)}
//               className="w-full mt-4 bg-blue-600 text-white py-2 rounded-lg font-medium shadow hover:brightness-110"
//             >
//               Apply
//             </button>
//           </div>
//         </div>
//       )}
//     </div>
//   )
// }

function ProductFilter({
  categories,
  categoryMeta = { totalCount: 0, counts: {}, thumbs: {} },
  selectedCategory,
  setSelectedCategory,
  sortOption,
  setSortOption,
  filters,
  setFilters,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  const visibleCategories = useMemo(() => categories.slice(0, 6), [categories]);
  const hasMoreCategories = categories.length > 6;

  const filteredCategories = useMemo(() => {
    return categories.filter((cat) =>
      cat.name.toLowerCase().includes(categorySearch.toLowerCase())
    );
  }, [categories, categorySearch]);

  const activeFilterCount =
    (filters.onlyUpi ? 1 : 0) +
    (filters.onlyCod ? 1 : 0) +
    (filters.bestSeller ? 1 : 0) +
    (filters.discount ? 1 : 0) +
    (sortOption !== "default" ? 1 : 0);

  const resetAllFilters = () => {
    setSelectedCategory(null);
    setSortOption("default");
    setFilters({
      priceRange: [0, 100000],
      onlyUpi: false,
      onlyCod: false,
      bestSeller: false,
      discount: null,
    });
  };

  return (
    <div className="w-full bg-white border-b border-gray-200">
      {/* ================= MOBILE CATEGORIES & ALL DRAWER TRIGGER ================= */}
      <div className="md:hidden py-2">
        <div className="flex items-center gap-1.5 px-3 overflow-x-auto scrollbar-hide">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 shrink-0 rounded-lg border border-gray-200 bg-gray-50 text-gray-900 text-xs font-semibold hover:bg-gray-100 transition"
          >
            <Menu size={14} className="text-blue-600" />
            <span>All</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className={`px-3 py-1.5 shrink-0 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              !selectedCategory
                ? "bg-blue-600 text-white font-semibold"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            All Products
          </button>

          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 shrink-0 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedCategory === cat.id
                  ? "bg-blue-600 text-white font-semibold"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {cat.name}
            </button>
          ))}

          {hasMoreCategories && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-2.5 py-1.5 shrink-0 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 whitespace-nowrap transition"
            >
              +{categories.length - 6} more
            </button>
          )}
        </div>
      </div>

      {/* ================= DESKTOP AMAZON-STYLE CATEGORY & FILTER BAR ================= */}
      <div className="hidden md:flex max-w-[1440px] mx-auto items-center justify-between gap-3 px-6 lg:px-10 py-2">
        {/* LEFT: Hamburger "All" + Minimal Category Links */}
        <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto scrollbar-hide">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 shrink-0 rounded-lg border border-gray-200 bg-gray-50/80 hover:bg-gray-100 text-gray-900 text-xs font-semibold transition mr-1"
          >
            <Menu size={14} className="text-blue-600" />
            <span>All</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className={`px-2.5 py-1.5 shrink-0 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              !selectedCategory
                ? "bg-blue-50 text-blue-700 font-semibold"
                : "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
            }`}
          >
            All Products
          </button>

          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1.5 shrink-0 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedCategory === cat.id
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              {cat.name}
            </button>
          ))}

          {hasMoreCategories && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-2.5 py-1.5 shrink-0 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 whitespace-nowrap transition"
            >
              +{categories.length - 6} more
            </button>
          )}
        </div>

        {/* RIGHT: Uniform Compact Sort & Filters (Recommended | UPI | COD | Bestseller | Discount) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Select value={sortOption} onValueChange={setSortOption}>
            <SelectTrigger className="w-[140px] h-8 text-xs rounded-lg border-gray-200 bg-gray-50/70">
              <SelectValue placeholder="Recommended" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Recommended</SelectItem>
              <SelectItem value="priceLowHigh">Price: Low → High</SelectItem>
              <SelectItem value="priceHighLow">Price: High → Low</SelectItem>
              <SelectItem value="bestseller">Bestseller</SelectItem>
            </SelectContent>
          </Select>

          <FilterToggle
            label="UPI"
            active={filters.onlyUpi}
            onClick={() => setFilters({ ...filters, onlyUpi: !filters.onlyUpi })}
          />

          <FilterToggle
            label="COD"
            active={filters.onlyCod}
            onClick={() => setFilters({ ...filters, onlyCod: !filters.onlyCod })}
          />

          <FilterToggle
            label="Bestseller"
            active={filters.bestSeller}
            onClick={() =>
              setFilters({ ...filters, bestSeller: !filters.bestSeller })
            }
          />

          <Select
            value={filters.discount?.toString() || "all"}
            onValueChange={(val) =>
              setFilters({ ...filters, discount: val === "all" ? null : Number(val) })
            }
          >
            <SelectTrigger className="w-[115px] h-8 text-xs rounded-lg border-gray-200 bg-gray-50/70">
              <SelectValue placeholder="Discount" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Discount</SelectItem>
              <SelectItem value="10">10% & above</SelectItem>
              <SelectItem value="20">20% & above</SelectItem>
              <SelectItem value="30">30% & above</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ================= LEFT SIDEBAR DRAWER (ALL CATEGORIES & FILTERS) ================= */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="bg-white w-80 max-w-[85vw] h-full flex flex-col shadow-2xl">
            {/* HEADER */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 bg-gray-50/80">
              <div className="flex items-center gap-2">
                <LayoutGrid size={17} className="text-blue-600" />
                <h2 className="text-sm font-bold text-gray-900">
                  All Categories & Filters
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 transition"
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            {/* BODY */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* CATEGORY SEARCH */}
              <div>
                <input
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder="Search categories..."
                  className="w-full px-3.5 py-2 border border-gray-200 bg-gray-50 focus:bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>

              {/* ALL CATEGORIES */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2.5">
                  Categories ({categories.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <CategoryPill
                    active={!selectedCategory}
                    onClick={() => {
                      setSelectedCategory(null);
                      setDrawerOpen(false);
                    }}
                    label="All Products"
                    count={categoryMeta.totalCount}
                    isAll
                  />
                  {filteredCategories.map((cat) => (
                    <CategoryPill
                      key={cat.id}
                      active={selectedCategory === cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setDrawerOpen(false);
                      }}
                      label={cat.name}
                      count={categoryMeta.counts[cat.id]}
                      thumb={categoryMeta.thumbs[cat.id]}
                    />
                  ))}
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* SORT */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Sort by
                </h3>
                <Select value={sortOption} onValueChange={setSortOption}>
                  <SelectTrigger className="w-full h-9 text-xs md:text-sm rounded-xl">
                    <SelectValue placeholder="Recommended" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Recommended</SelectItem>
                    <SelectItem value="priceLowHigh">Price: Low → High</SelectItem>
                    <SelectItem value="priceHighLow">Price: High → Low</SelectItem>
                    <SelectItem value="bestseller">Bestseller</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <hr className="border-gray-100" />

              {/* FILTER TOGGLES */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Filters
                </h3>
                <FilterToggle
                  label="UPI Only"
                  active={filters.onlyUpi}
                  onClick={() =>
                    setFilters({ ...filters, onlyUpi: !filters.onlyUpi })
                  }
                  full
                />
                <FilterToggle
                  label="COD Only"
                  active={filters.onlyCod}
                  onClick={() =>
                    setFilters({ ...filters, onlyCod: !filters.onlyCod })
                  }
                  full
                />
                <FilterToggle
                  label="Bestseller"
                  active={filters.bestSeller}
                  full
                  onClick={() =>
                    setFilters({ ...filters, bestSeller: !filters.bestSeller })
                  }
                />
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Discount
                </h3>
                <Select
                  value={filters.discount?.toString() || "all"}
                  onValueChange={(val) =>
                    setFilters({
                      ...filters,
                      discount: val === "all" ? null : Number(val),
                    })
                  }
                >
                  <SelectTrigger className="h-9 w-full text-xs md:text-sm rounded-xl">
                    <SelectValue placeholder="Discount" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Discounts</SelectItem>
                    <SelectItem value="10">10% & above</SelectItem>
                    <SelectItem value="20">20% & above</SelectItem>
                    <SelectItem value="30">30% & above</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* FOOTER */}
            <div className="p-4 border-t border-gray-200 bg-white flex items-center gap-2">
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-semibold shadow-xs transition"
              >
                Apply Filters
              </button>
            </div>
          </div>

          {/* BACKDROP */}
          <div
            className="flex-1 bg-black/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}
    </div>
  );
}


/* ================= REUSABLE COMPONENTS ================= */
function CategoryPill({ label, count, thumb, isAll = false, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-2 shrink-0 snap-start rounded-full border px-3 py-1.5 text-xs md:text-sm font-medium transition-all duration-150 active:scale-[0.98] ${
        active
          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
          : "bg-white text-gray-700 border-gray-200/90 hover:border-blue-300 hover:bg-blue-50/40 hover:text-gray-900"
      }`}
    >
      {thumb ? (
        <img
          src={thumb}
          alt=""
          className={`h-5 w-5 rounded-full object-cover shrink-0 ring-1 ${
            active ? "ring-white/30" : "ring-black/10"
          }`}
        />
      ) : isAll ? (
        <LayoutGrid
          size={14}
          className={active ? "text-white/90" : "text-gray-500"}
        />
      ) : (
        <Tag
          size={13}
          className={active ? "text-white/80" : "text-gray-400"}
        />
      )}

      <span className="whitespace-nowrap">{label}</span>

      {typeof count === "number" && (
        <span
          className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold ${
            active
              ? "bg-white/20 text-white"
              : "bg-gray-100 text-gray-600 group-hover:bg-gray-200/80"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function FilterToggle({ label, active, onClick, full }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 px-3 rounded-lg border text-xs font-medium whitespace-nowrap transition ${
        full ? "w-full h-9 text-sm" : ""
      } ${
        active
          ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
          : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-gray-900"
      }`}
    >
      {label}
    </button>
  );
}


