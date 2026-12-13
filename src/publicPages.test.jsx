import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ProductGrid from "./components/publicshop/ProductGrid";
import ProductImageGallery from "./components/publicshop/ProductImageGallery";
import { ShopContext } from "./components/publicshop/ShopContext";

describe("Public Shop Components", () => {
  it("ProductGrid shows loading skeletons before empty message", () => {
    const { container } = render(
      <ShopContext.Provider value={{ search: "" }}>
        <ProductGrid products={[]} loading={true} onSelect={vi.fn()} />
      </ShopContext.Provider>
    );

    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(screen.queryByText(/No products found/i)).not.toBeInTheDocument();
  });

  it("ProductGrid shows empty message when not loading and no products", () => {
    render(
      <ShopContext.Provider value={{ search: "" }}>
        <ProductGrid products={[]} loading={false} onSelect={vi.fn()} />
      </ShopContext.Provider>
    );

    expect(screen.getByText(/No products found/i)).toBeInTheDocument();
  });

  it("ProductGrid renders products and triggers onSelect on click", () => {
    const onSelect = vi.fn();
    const products = [
      {
        id: 16,
        name: "Wireless Mouse",
        sellingPrice: 499,
        mrpPrice: 799,
        offerPercent: 38,
        description: "Ergonomic mouse",
        imageUrls: ["/mouse.png"],
        bestSeller: true,
        inStock: false,
      },
    ];

    render(
      <ShopContext.Provider value={{ search: "" }}>
        <ProductGrid products={products} loading={false} onSelect={onSelect} />
      </ShopContext.Provider>
    );

    expect(screen.getByText("Best Seller")).toBeInTheDocument();
    expect(screen.getByText("Out of Stock")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Wireless Mouse"));
    expect(onSelect).toHaveBeenCalledWith(products[0]);
  });

  it("ProductImageGallery supports hover zoom, arrows, dots, and lightbox modal", () => {
    const images = ["/img1.png", "/img2.png"];
    render(<ProductImageGallery images={images} productName="Demo Product" />);

    const mainImg = screen.getByAltText("Demo Product");
    expect(mainImg).toHaveAttribute("src", "/img1.png");

    // Hover & move cursor for Amazon zoom
    const stage = mainImg.parentElement;
    fireEvent.mouseEnter(stage);
    fireEvent.mouseMove(stage, { clientX: 50, clientY: 50 });
    fireEvent.mouseLeave(stage);

    // Next / Prev arrows
    fireEvent.click(screen.getByLabelText("Next image"));
    expect(mainImg).toHaveAttribute("src", "/img2.png");
    fireEvent.click(screen.getByLabelText("Previous image"));
    expect(mainImg).toHaveAttribute("src", "/img1.png");

    // Open & close fullscreen lightbox
    fireEvent.click(mainImg);
    const closeBtn = screen.getByLabelText("Close fullscreen image");
    expect(closeBtn).toBeInTheDocument();
    fireEvent.click(closeBtn);
    expect(screen.queryByLabelText("Close fullscreen image")).not.toBeInTheDocument();
  });
});
