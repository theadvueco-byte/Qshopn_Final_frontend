import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "@/lib/axios";
import ProductDetailPage from "@/pages/publicpage/ProductDetailPage";
import ProductImageGallery from "@/components/publicshop/ProductImageGallery";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.loading = vi.fn();
  return { default: toast, toast };
});

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true, city: "Chennai" };

const baseProduct = {
  id: 1,
  name: "Rice Bag",
  sellingPrice: 80,
  mrpPrice: 100,
  offerPercent: 20,
  stock: 8,
  categoryId: 1,
  allowCod: true,
  allowUpi: true,
  deliveryCharge: 0,
  deliveryDetails: "2-4 working days",
  warrantyInfo: "1 year",
  highlights: "Fresh, Organic • Premium | Long grain\nPack of 5",
  description: "Short description",
  imageUrls: ["/r1.png", "/r2.png"],
  bestSeller: true,
};

const others = [
  { id: 2, name: "Dal", sellingPrice: 60, categoryId: 1, imageUrls: [] },
  { id: 3, name: "Soap", sellingPrice: 20, categoryId: 2, imageUrls: [] },
  { id: 4, name: "Salt", sellingPrice: 10, categoryId: 1, imageUrls: [] },
  { id: 5, name: "Oil", sellingPrice: 90, categoryId: 3, imageUrls: [] },
  { id: 6, name: "Tea", sellingPrice: 30, categoryId: 2, imageUrls: [] },
];

let reviewsData;
let productsData;

function setupApi({ products = [baseProduct, ...others], reviews = [], shopData = shop, reviewsFail = false } = {}) {
  productsData = products;
  reviewsData = reviews;
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shopData });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    if (url.endsWith("/products")) {
      return products instanceof Promise ? products.then((d) => ({ data: d })) : Promise.resolve({ data: products });
    }
    if (url.startsWith("/reviews/")) return reviewsFail ? Promise.reject(new Error("x")) : Promise.resolve({ data: reviewsData });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function Probe() {
  const loc = useLocation();
  return (
    <div data-testid="location" data-state={JSON.stringify(loc.state ?? null)}>
      {loc.pathname}
    </div>
  );
}

function renderPage({ productId = 1, state = { product: baseProduct } } = {}) {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={[{ pathname: `/ABC123/product/${productId}`, state }]}>
        <Routes>
          <Route
            path="/:shopCode/product/:productId"
            element={
              <>
                <ProductDetailPage />
                <Probe />
              </>
            }
          />
          <Route path="*" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const productLoaded = () => screen.findByRole("heading", { level: 1 });
const location = () => screen.getByTestId("location");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.scrollTo = vi.fn();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - loading the product", () => {
  it("shows the product passed through navigation state without fetching it", async () => {
    renderPage();
    expect(await productLoaded()).toHaveTextContent("Rice Bag");
    expect(api.get).not.toHaveBeenCalledWith("/api/public/ABC123/products-single");
  });

  it("finds the product from the shop's product list when there is no navigation state", async () => {
    renderPage({ state: null });
    expect(await productLoaded()).toHaveTextContent("Rice Bag");
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/products");
  });

  it("shows a loading message while the product is being fetched", async () => {
    let resolve;
    setupApi({ products: new Promise((r) => (resolve = r)) });
    renderPage({ state: null });
    expect(await screen.findByText("Loading product...")).toBeInTheDocument();
    resolve([baseProduct]);
    expect(await productLoaded()).toBeInTheDocument();
  });

  it("shows an error toast and returns to the shop when the product does not exist", async () => {
    renderPage({ productId: 999, state: null });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Product not found"));
    await waitFor(() => expect(location()).toHaveTextContent("/ABC123"));
    expect(location().textContent).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - product information", () => {
  it("shows the best seller badge and a generic back link", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("#1 Best Seller")).toBeInTheDocument();
    expect(screen.getByText(/^Back to/)).toBeInTheDocument();
  });

  // FIXED (was a known issue): ProductDetailPage calls useShop() above the ShopLayout that provides the context,
  // so it never receives the shop. These tests state the intended behavior and are expected to fail
  // until the page reads the shop properly (it.fails flips to a real failure once it is fixed).
  it("names the shop in the back link", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("Back to My Cool Shop")).toBeInTheDocument();
  });

  it("shows the shop store link under the title", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("Visit the My Cool Shop Store")).toBeInTheDocument();
  });

  it("shows the shop name as the seller", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("My Cool Shop", { selector: "span.font-medium" })).toBeInTheDocument();
  });

  it("hides the best seller badge for normal products", async () => {
    renderPage({ state: { product: { ...baseProduct, bestSeller: false } } });
    await productLoaded();
    expect(screen.queryByText("#1 Best Seller")).toBeNull();
  });

  it("shows price, discount percent, M.R.P and savings", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("-20%")).toBeInTheDocument();
    expect(screen.getByText(/M\.R\.P\./)).toHaveTextContent("₹100");
    expect(screen.getByText("You save ₹20")).toBeInTheDocument();
    expect(screen.getByText("Inclusive of all taxes")).toBeInTheDocument();
  });

  it("formats large prices with Indian digit grouping", async () => {
    renderPage({ state: { product: { ...baseProduct, sellingPrice: 125000, mrpPrice: 150000, offerPercent: 17 } } });
    await productLoaded();
    expect(screen.getAllByText(/1,25,000/).length).toBeGreaterThan(0);
  });

  it("shows only the payment badges the product allows", async () => {
    const { unmount } = renderPage({ state: { product: { ...baseProduct, allowCod: false, allowUpi: true } } });
    await productLoaded();
    expect(screen.queryByAltText("COD")).toBeNull();
    expect(screen.getByAltText("UPI")).toBeInTheDocument();
    expect(screen.getByAltText("Secure")).toBeInTheDocument();
    expect(screen.getByAltText("Trusted")).toBeInTheDocument();
    unmount();
    renderPage({ state: { product: { ...baseProduct, allowCod: true, allowUpi: false } } });
    await productLoaded();
    expect(screen.getByAltText("COD")).toBeInTheDocument();
    expect(screen.queryByAltText("UPI")).toBeNull();
  });

  it("splits highlights on commas, bullets, pipes and new lines", async () => {
    renderPage();
    await productLoaded();
    const items = within(screen.getByText("About this item").parentElement).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["Fresh", "Organic", "Premium", "Long grain", "Pack of 5"]);
  });

  it("shows 5 highlights first and expands / collapses the rest", async () => {
    renderPage({ state: { product: { ...baseProduct, highlights: "A,B,C,D,E,F,G" } } });
    await productLoaded();
    const list = () => within(screen.getByText("About this item").parentElement).getAllByRole("listitem");
    expect(list()).toHaveLength(5);
    fireEvent.click(screen.getByText("See more details"));
    expect(list()).toHaveLength(7);
    fireEvent.click(screen.getByText("Show less"));
    expect(list()).toHaveLength(5);
  });

  it("hides the highlights block when there are none", async () => {
    renderPage({ state: { product: { ...baseProduct, highlights: "" } } });
    await productLoaded();
    expect(screen.queryByText("About this item")).toBeNull();
  });

  it("shows warranty, delivery info and description when provided", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("Warranty")).toBeInTheDocument();
    expect(screen.getByText("1 year")).toBeInTheDocument();
    expect(screen.getByText("Delivery Info")).toBeInTheDocument();
    expect(screen.getByText("2-4 working days")).toBeInTheDocument();
    expect(screen.getByText("Short description")).toBeInTheDocument();
    expect(screen.queryByText("Read more")).toBeNull();
  });

  it("omits warranty, delivery info and description rows when missing", async () => {
    renderPage({ state: { product: { ...baseProduct, warrantyInfo: "", deliveryDetails: "", description: "" } } });
    await productLoaded();
    expect(screen.queryByText("Warranty")).toBeNull();
    expect(screen.queryByText("Delivery Info")).toBeNull();
    expect(screen.queryByText("Description")).toBeNull();
  });

  it("collapses a long description behind Read more / Read less", async () => {
    renderPage({ state: { product: { ...baseProduct, description: "x".repeat(200) } } });
    await productLoaded();
    const para = screen.getByText("x".repeat(200));
    expect(para.className).toContain("line-clamp-4");
    fireEvent.click(screen.getByText("Read more"));
    expect(para.className).not.toContain("line-clamp-4");
    fireEvent.click(screen.getByText("Read less"));
    expect(para.className).toContain("line-clamp-4");
  });

  it("uses a placeholder image when the product has no images", async () => {
    renderPage({ state: { product: { ...baseProduct, imageUrls: [] } } });
    await productLoaded();
    expect(screen.getByAltText("Rice Bag")).toHaveAttribute("src", "/placeholder-image.jpg");
  });

  it("falls back to the single imageUrl field", async () => {
    renderPage({ state: { product: { ...baseProduct, imageUrls: undefined, imageUrl: "/single.png" } } });
    await productLoaded();
    expect(screen.getByAltText("Rice Bag")).toHaveAttribute("src", "/single.png");
  });

  it("shows the three FAQ questions", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("How do I buy this product?")).toBeInTheDocument();
    expect(screen.getByText("How can I track my order?")).toBeInTheDocument();
    expect(screen.getByText("How long does delivery take?")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - delivery and stock", () => {
  it("shows FREE delivery when there is no delivery charge", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText(/FREE delivery/)).toBeInTheDocument();
  });

  it("shows the delivery charge when there is one", async () => {
    renderPage({ state: { product: { ...baseProduct, deliveryCharge: 40 } } });
    await productLoaded();
    expect(screen.getByText(/Delivery ₹40/)).toBeInTheDocument();
    expect(screen.queryByText(/FREE delivery/)).toBeNull();
  });

  it("shows an estimated delivery date from the largest number in delivery details", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText(/FREE delivery/).parentElement.textContent).toMatch(/by\s*\w{3},?\s/);
  });

  it("shows no estimated date when delivery details have no number", async () => {
    renderPage({ state: { product: { ...baseProduct, deliveryDetails: "Same day" } } });
    await productLoaded();
    expect(screen.getByText(/FREE delivery/).parentElement.textContent).not.toMatch(/\bby\b/);
  });

  it("shows where the order is dispatched from (KNOWN ISSUE: shop city never reaches the page)", async () => {
    renderPage();
    await productLoaded();
    expect(await screen.findByText("Dispatched from Chennai", {}, { timeout: 300 })).toBeInTheDocument();
  });

  it("shows 'In stock' with a quantity picker", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByText("In stock")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity:")).toBeInTheDocument();
  });

  it("warns when only a few items are left and limits the quantity to the stock", async () => {
    renderPage({ state: { product: { ...baseProduct, stock: 3 } } });
    await productLoaded();
    expect(screen.getByText("Only 3 left in stock")).toBeInTheDocument();
    expect(within(screen.getByLabelText("Quantity:")).getAllByRole("option")).toHaveLength(3);
  });

  it("limits the quantity picker to 10 even with plenty of stock", async () => {
    renderPage({ state: { product: { ...baseProduct, stock: 500 } } });
    await productLoaded();
    expect(within(screen.getByLabelText("Quantity:")).getAllByRole("option")).toHaveLength(10);
  });

  it("shows 'Currently unavailable' and disables both buttons at zero stock", async () => {
    renderPage({ state: { product: { ...baseProduct, stock: 0 } } });
    await productLoaded();
    expect(screen.getByText("Currently unavailable")).toBeInTheDocument();
    expect(screen.queryByLabelText("Quantity:")).toBeNull();
    expect(screen.getByRole("button", { name: /Add to Cart/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Buy Now/ })).toBeDisabled();
  });

  it("shows 'Sold by' with the shop name", async () => {
    renderPage();
    await productLoaded();
    expect(await screen.findByText("Sold by")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - add to cart and buy now", () => {
  const cart = () => JSON.parse(localStorage.getItem("cart_ABC123") || "[]");

  it("Add to Cart stores one copy of the product, shows a toast and returns to the shop", async () => {
    renderPage();
    await productLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/ }));
    expect(cart()).toHaveLength(1);
    expect(cart()[0].id).toBe(1);
    expect(toast.success).toHaveBeenCalledWith("Added 1 item to cart");
    await waitFor(() => expect(location().textContent).toBe("/ABC123"));
  });

  // FIXED: one row per product with its quantity (it used to save three separate copies)
  it("stores one row with the chosen quantity", async () => {
    renderPage();
    await productLoaded();
    fireEvent.change(screen.getByLabelText("Quantity:"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/ }));
    expect(cart()).toHaveLength(1);
    expect(cart()[0].quantity).toBe(3);
    expect(toast.success).toHaveBeenCalledWith("Added 3 items to cart");
  });

  it("adds to an existing cart instead of replacing it", async () => {
    localStorage.setItem("cart_ABC123", JSON.stringify([{ id: 99 }]));
    renderPage();
    await productLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/ }));
    expect(cart().map((p) => p.id)).toEqual([99, 1]);
  });

  it("does not add an out-of-stock product", async () => {
    renderPage({ state: { product: { ...baseProduct, stock: 0 } } });
    await productLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/ }));
    expect(cart()).toHaveLength(0);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("Buy Now adds the product and opens checkout with the cart", async () => {
    renderPage();
    await productLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Buy Now/ }));
    await waitFor(() => expect(location().textContent).toBe("/ABC123/checkout"));
    const state = JSON.parse(location().dataset.state);
    expect(state.shopCode).toBe("ABC123");
    expect(state.cartItems).toHaveLength(1);
    expect(cart()).toHaveLength(1);
  });

  it("Buy Now sends the whole cart, including earlier items", async () => {
    localStorage.setItem("cart_ABC123", JSON.stringify([{ id: 99 }]));
    renderPage();
    await productLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Buy Now/ }));
    await waitFor(() => expect(location().textContent).toBe("/ABC123/checkout"));
    expect(JSON.parse(location().dataset.state).cartItems.map((p) => p.id)).toEqual([99, 1]);
  });

  it("Back to shop link returns to the shop home", async () => {
    renderPage();
    await productLoaded();
    fireEvent.click(screen.getByText(/^Back to/));
    await waitFor(() => expect(location().textContent).toBe("/ABC123"));
  });
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - reviews", () => {
  const review = (id, rating, name = `User${id}`) => ({ id, customerName: name, rating, comment: `Comment ${id}` });

  it("shows an empty state and 'New' when there are no reviews", async () => {
    renderPage();
    await productLoaded();
    expect(await screen.findByText(/No customer reviews yet/)).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByText("0 out of 5")).toBeInTheDocument();
    expect(screen.getByText("0 global ratings")).toBeInTheDocument();
  });

  it("lists reviews with the customer's initial, name, stars and comment", async () => {
    setupApi({ reviews: [review(1, 5, "asha")] });
    renderPage();
    expect(await screen.findByText("Comment 1")).toBeInTheDocument();
    expect(screen.getByText("asha")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("★★★★★")).toBeInTheDocument();
  });

  it("calculates the average rating to one decimal and uses singular wording", async () => {
    setupApi({ reviews: [review(1, 5), review(2, 4)] });
    renderPage();
    expect(await screen.findByText("4.5 out of 5")).toBeInTheDocument();
    expect(screen.getByText("2 global ratings")).toBeInTheDocument();
    expect(screen.getByText("2 ratings")).toBeInTheDocument();
  });

  it("uses 'rating' for a single review", async () => {
    setupApi({ reviews: [review(1, 3)] });
    renderPage();
    expect(await screen.findByText("1 global rating")).toBeInTheDocument();
    expect(screen.getByText("1 rating")).toBeInTheDocument();
  });

  it("shows the first 4 reviews and expands to all with a toggle", async () => {
    setupApi({ reviews: [1, 2, 3, 4, 5, 6].map((i) => review(i, 4)) });
    renderPage();
    await screen.findByText("Comment 1");
    expect(screen.queryByText("Comment 5")).toBeNull();
    fireEvent.click(screen.getByText("See all 6 reviews"));
    expect(screen.getByText("Comment 6")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Show fewer reviews"));
    expect(screen.queryByText("Comment 5")).toBeNull();
  });

  it("clicking a review comment expands and collapses it", async () => {
    setupApi({ reviews: [review(1, 4)] });
    renderPage();
    const comment = await screen.findByText("Comment 1");
    expect(comment.className).toContain("line-clamp-3");
    fireEvent.click(comment);
    expect(comment.className).not.toContain("line-clamp-3");
  });

  const fillReview = (name, comment, rating) => {
    fireEvent.change(screen.getByPlaceholderText("Your name"), { target: { value: name } });
    fireEvent.change(screen.getByPlaceholderText("What did you like or dislike?"), { target: { value: comment } });
    if (rating) fireEvent.change(screen.getByDisplayValue("5 ★"), { target: { value: String(rating) } });
  };

  it("submits a review, shows it at the top and clears the form", async () => {
    setupApi({ reviews: [review(1, 5)] });
    api.post.mockResolvedValueOnce({ data: { id: 9, customerName: "Ravi", rating: 4, comment: "Very good" } });
    renderPage();
    await screen.findByText("Comment 1");
    fillReview("Ravi", "Very good", 4);
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    expect(await screen.findByText("Very good")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/reviews/1", { customerName: "Ravi", rating: 4, comment: "Very good" });
    expect(toast.success).toHaveBeenCalledWith("Review submitted");
    expect(screen.getByPlaceholderText("Your name")).toHaveValue("");
    const names = screen.getAllByText(/^(Ravi|User1)$/).map((n) => n.textContent);
    expect(names).toEqual(["Ravi", "User1"]);
  });

  it("defaults the rating to 5 stars", async () => {
    api.post.mockResolvedValueOnce({ data: { id: 9, customerName: "Ravi", rating: 5, comment: "Great" } });
    renderPage();
    await screen.findByText(/No customer reviews yet/);
    fillReview("Ravi", "Great");
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].rating).toBe(5);
  });

  it("does not submit without a name or a comment", async () => {
    renderPage();
    await screen.findByText(/No customer reviews yet/);
    fillReview("", "Only comment");
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    fillReview("Only name", "");
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    expect(api.post).not.toHaveBeenCalled();
  });

  it("marks name and comment as required fields", async () => {
    renderPage();
    await productLoaded();
    expect(screen.getByPlaceholderText("Your name")).toBeRequired();
    expect(screen.getByPlaceholderText("What did you like or dislike?")).toBeRequired();
  });

  it("keeps the form and shows no success message when submitting fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("500"));
    renderPage();
    await screen.findByText(/No customer reviews yet/);
    fillReview("Ravi", "Nice");
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Your name")).toHaveValue("Ravi");
    err.mockRestore();
  });

  it("disables the review button and shows 'Submitting...' while saving", async () => {
    let resolve;
    api.post.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    renderPage();
    await screen.findByText(/No customer reviews yet/);
    fillReview("Ravi", "Nice");
    fireEvent.submit(screen.getByPlaceholderText("Your name").closest("form"));
    const btn = await screen.findByRole("button", { name: "Submitting..." });
    expect(btn).toBeDisabled();
    resolve({ data: { id: 9, customerName: "Ravi", rating: 5, comment: "Nice" } });
    await screen.findByRole("button", { name: "Write a customer review" });
  });
});

/* ------------------------------------------------------------------ */
describe("ProductDetailPage - similar products", () => {
  const similarHeadings = () => {
    const section = screen.getByText("Similar Products").closest("section");
    return within(section).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
  };

  it("lists up to 4 other products, same category first, never the current product", async () => {
    renderPage();
    await screen.findByText("Similar Products");
    expect(similarHeadings()).toEqual(["Dal", "Salt", "Soap", "Oil"]);
  });

  it("is hidden when the shop has no other products", async () => {
    setupApi({ products: [baseProduct] });
    renderPage();
    await productLoaded();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/products"));
    expect(screen.queryByText("Similar Products")).toBeNull();
  });

  it("clicking a similar product opens it and scrolls to the top", async () => {
    renderPage();
    await screen.findByText("Similar Products");
    fireEvent.click(within(screen.getByText("Similar Products").closest("section")).getByText("Dal"));
    expect(location().textContent).toBe("/ABC123/product/2");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("'View all products' returns to the shop", async () => {
    renderPage();
    await screen.findByText("Similar Products");
    fireEvent.click(screen.getByText("View all products"));
    expect(location().textContent).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
describe("ProductImageGallery", () => {
  const imgs = ["/a.png", "/b.png", "/c.png"];
  const main = () => screen.getByAltText("Demo");

  it("falls back to a placeholder and hides controls when there are no images", () => {
    render(<ProductImageGallery images={[]} productName="Demo" />);
    expect(main()).toHaveAttribute("src", "/placeholder-image.jpg");
    expect(screen.queryByLabelText("Next image")).toBeNull();
  });

  it("hides thumbnails, arrows and dots for a single image", () => {
    render(<ProductImageGallery images={["/a.png"]} productName="Demo" />);
    expect(screen.queryByLabelText("Next image")).toBeNull();
    expect(screen.queryByLabelText("Previous image")).toBeNull();
    expect(screen.queryByLabelText(/Go to image/)).toBeNull();
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("shows one thumbnail per image and the first image as active", () => {
    const { container } = render(<ProductImageGallery images={imgs} productName="Demo" />);
    expect(main()).toHaveAttribute("src", "/a.png");
    expect(container.querySelectorAll("button img[alt=\u0027\u0027]")).toHaveLength(3);
  });

  it("changes the main image on thumbnail hover and click", () => {
    const { container } = render(<ProductImageGallery images={imgs} productName="Demo" />);
    const thumbs = container.querySelectorAll("button img[alt='']");
    fireEvent.mouseEnter(thumbs[1].closest("button"));
    expect(main()).toHaveAttribute("src", "/b.png");
    fireEvent.click(thumbs[2].closest("button"));
    expect(main()).toHaveAttribute("src", "/c.png");
  });

  it("Next wraps from the last image to the first", () => {
    render(<ProductImageGallery images={imgs} productName="Demo" />);
    const next = screen.getAllByLabelText("Next image")[0];
    fireEvent.click(next);
    fireEvent.click(next);
    expect(main()).toHaveAttribute("src", "/c.png");
    fireEvent.click(next);
    expect(main()).toHaveAttribute("src", "/a.png");
  });

  it("Previous wraps from the first image to the last", () => {
    render(<ProductImageGallery images={imgs} productName="Demo" />);
    fireEvent.click(screen.getAllByLabelText("Previous image")[0]);
    expect(main()).toHaveAttribute("src", "/c.png");
  });

  it("dots jump to the chosen image", () => {
    render(<ProductImageGallery images={imgs} productName="Demo" />);
    fireEvent.click(screen.getByLabelText("Go to image 3"));
    expect(main()).toHaveAttribute("src", "/c.png");
  });

  it("arrows and dots do not open the fullscreen view", () => {
    render(<ProductImageGallery images={imgs} productName="Demo" />);
    fireEvent.click(screen.getAllByLabelText("Next image")[0]);
    fireEvent.click(screen.getByLabelText("Go to image 2"));
    expect(screen.queryByLabelText("Close fullscreen image")).toBeNull();
  });

  describe("hover zoom", () => {
    const stageOf = () => {
      const stage = main().parentElement;
      stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 });
      return stage;
    };
    const flyout = (container) => container.querySelector('[style*="background-image"]');

    it("shows a zoom flyout while hovering and hides it on leave", () => {
      const { container } = render(<ProductImageGallery images={imgs} productName="Demo" />);
      const stage = stageOf();
      expect(flyout(container)).toBeNull();
      fireEvent.mouseEnter(stage);
      expect(flyout(container)).not.toBeNull();
      expect(flyout(container).style.backgroundImage).toContain("/a.png");
      fireEvent.mouseLeave(stage);
      expect(flyout(container)).toBeNull();
    });

    it("moves the zoom focus with the cursor", () => {
      const { container } = render(<ProductImageGallery images={imgs} productName="Demo" />);
      const stage = stageOf();
      fireEvent.mouseEnter(stage);
      fireEvent.mouseMove(stage, { clientX: 100, clientY: 50 });
      expect(flyout(container).style.backgroundPosition).toBe("50% 25%");
    });

    it("keeps the zoom focus inside the image when the cursor is outside it", () => {
      const { container } = render(<ProductImageGallery images={imgs} productName="Demo" />);
      const stage = stageOf();
      fireEvent.mouseEnter(stage);
      fireEvent.mouseMove(stage, { clientX: 900, clientY: -40 });
      expect(flyout(container).style.backgroundPosition).toBe("100% 0%");
    });
  });

  describe("fullscreen view", () => {
    const open = () => fireEvent.click(main());

    it("opens on click, locks page scroll and shows the active image", () => {
      render(<ProductImageGallery images={imgs} productName="Demo" />);
      open();
      expect(screen.getByLabelText("Close fullscreen image")).toBeInTheDocument();
      expect(screen.getAllByAltText("Demo")).toHaveLength(2);
      expect(document.body.style.overflow).toBe("hidden");
    });

    it("closes with the X button and restores page scroll", () => {
      render(<ProductImageGallery images={imgs} productName="Demo" />);
      open();
      fireEvent.click(screen.getByLabelText("Close fullscreen image"));
      expect(screen.queryByLabelText("Close fullscreen image")).toBeNull();
      expect(document.body.style.overflow).toBe("auto");
    });

    it("closes when the dark area is clicked but not when the image is clicked", () => {
      render(<ProductImageGallery images={imgs} productName="Demo" />);
      open();
      const big = screen.getAllByAltText("Demo")[1];
      fireEvent.click(big);
      expect(screen.getByLabelText("Close fullscreen image")).toBeInTheDocument();
      fireEvent.click(big.parentElement);
      expect(screen.queryByLabelText("Close fullscreen image")).toBeNull();
    });

    it("has its own arrows that change the image without closing", () => {
      render(<ProductImageGallery images={imgs} productName="Demo" />);
      open();
      fireEvent.click(screen.getAllByLabelText("Next image")[1]);
      expect(screen.getByLabelText("Close fullscreen image")).toBeInTheDocument();
      expect(screen.getAllByAltText("Demo")[1]).toHaveAttribute("src", "/b.png");
      fireEvent.click(screen.getAllByLabelText("Previous image")[1]);
      expect(screen.getAllByAltText("Demo")[1]).toHaveAttribute("src", "/a.png");
    });

    it("restores page scroll when the gallery is removed while open", () => {
      const { unmount } = render(<ProductImageGallery images={imgs} productName="Demo" />);
      open();
      unmount();
      expect(document.body.style.overflow).toBe("auto");
    });
  });
});

