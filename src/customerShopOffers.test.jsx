import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import OffersSection from "@/components/publicshop/OffersSection";
import { ShopContext } from "@/components/publicshop/ShopContext";

const imgs = (n) => Array.from({ length: n }, (_, i) => `/offer${i + 1}.png`);
const renderOffers = (banners, props = {}) =>
  render(<OffersSection shop={{ shopName: "Demo", offerBanners: banners }} {...props} />);

describe("OffersSection - visibility", () => {
  it("renders nothing when the shop has no offer banners", () => {
    const { container } = renderOffers([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when offerBanners is missing or not an array", () => {
    const a = render(<OffersSection shop={{ shopName: "Demo" }} />);
    expect(a.container).toBeEmptyDOMElement();
    const b = render(<OffersSection shop={{ offerBanners: "/x.png" }} />);
    expect(b.container).toBeEmptyDOMElement();
  });

  it("renders nothing when there is no shop at all", () => {
    const { container } = render(<OffersSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("ignores blank and non-string entries when counting offers", () => {
    renderOffers(["/a.png", "   ", "", null, 5, "/b.png"]);
    expect(screen.getByText("2 Active Deals")).toBeInTheDocument();
    expect(screen.getByAltText("Offer 1")).toHaveAttribute("src", "/a.png");
    expect(screen.getByAltText("Offer 2")).toHaveAttribute("src", "/b.png");
  });

  it("renders nothing when every banner entry is blank", () => {
    const { container } = renderOffers(["", "  "]);
    expect(container).toBeEmptyDOMElement();
  });

  it("uses the shop from ShopContext when no shop prop is given", () => {
    render(
      <ShopContext.Provider value={{ shop: { offerBanners: ["/ctx.png"] } }}>
        <OffersSection />
      </ShopContext.Provider>
    );
    expect(screen.getByAltText("Featured Offer")).toHaveAttribute("src", "/ctx.png");
  });

  it("prefers the shop prop over the context shop", () => {
    render(
      <ShopContext.Provider value={{ shop: { offerBanners: ["/ctx.png"] } }}>
        <OffersSection shop={{ offerBanners: ["/prop.png"] }} />
      </ShopContext.Provider>
    );
    expect(screen.getByAltText("Featured Offer")).toHaveAttribute("src", "/prop.png");
  });
});

describe("OffersSection - header and deal count", () => {
  it("shows the section title", () => {
    renderOffers(imgs(1));
    expect(screen.getByText("Featured Offers & Deals")).toBeInTheDocument();
  });

  it("uses singular wording for one deal", () => {
    renderOffers(imgs(1));
    expect(screen.getByText("1 Active Deal")).toBeInTheDocument();
  });

  it.each([2, 3, 4, 5, 7])("shows '%i Active Deals'", (n) => {
    renderOffers(imgs(n));
    expect(screen.getByText(`${n} Active Deals`)).toBeInTheDocument();
  });
});

describe("OffersSection - layouts by number of offers", () => {
  it("1 offer: one panoramic card", () => {
    renderOffers(imgs(1));
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByAltText("Featured Offer")).toHaveAttribute("loading", "lazy");
  });

  it("2 offers: two cards", () => {
    renderOffers(imgs(2));
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.getByAltText("Offer 1")).toBeInTheDocument();
    expect(screen.getByAltText("Offer 2")).toBeInTheDocument();
  });

  it("3 offers: a mobile bento (lead + 2) and a desktop 3-column grid", () => {
    renderOffers(imgs(3));
    expect(screen.getByAltText("Lead Offer")).toBeInTheDocument();
    expect(screen.getByAltText("Offer 2")).toBeInTheDocument();
    expect(screen.getByAltText("Offer 3")).toBeInTheDocument();
    expect(screen.getAllByAltText(/^Offer Card \d$/)).toHaveLength(3);
  });

  it("4 offers: four cards", () => {
    renderOffers(imgs(4));
    expect(screen.getAllByAltText(/^Offer Card \d$/)).toHaveLength(4);
  });

  it("5 or more offers: a mobile carousel with dots plus a desktop grid", () => {
    renderOffers(imgs(6));
    // each card appears once in the carousel and once in the desktop grid
    expect(screen.getAllByAltText(/^Offer Card \d$/)).toHaveLength(12);
    expect(screen.getAllByLabelText(/^Go to slide/)).toHaveLength(6);
  });
});

describe("OffersSection - preview popup", () => {
  it("opens a preview with the clicked image", () => {
    renderOffers(imgs(2));
    expect(screen.queryByAltText("Offer Preview")).toBeNull();
    fireEvent.click(screen.getByAltText("Offer 2"));
    expect(screen.getByAltText("Offer Preview")).toHaveAttribute("src", "/offer2.png");
  });

  it("opens the lead card of a 3-offer layout", () => {
    renderOffers(imgs(3));
    fireEvent.click(screen.getByAltText("Lead Offer"));
    expect(screen.getByAltText("Offer Preview")).toHaveAttribute("src", "/offer1.png");
  });

  it("opens the right image from the 5+ desktop grid", () => {
    renderOffers(imgs(5));
    fireEvent.click(screen.getAllByAltText("Offer Card 4")[1]);
    expect(screen.getByAltText("Offer Preview")).toHaveAttribute("src", "/offer4.png");
  });

  it("closes with the X button", () => {
    renderOffers(imgs(1));
    fireEvent.click(screen.getByAltText("Featured Offer"));
    fireEvent.click(screen.getByTitle("Close"));
    expect(screen.queryByAltText("Offer Preview")).toBeNull();
  });

  it("closes when the dark backdrop is clicked", () => {
    renderOffers(imgs(1));
    fireEvent.click(screen.getByAltText("Featured Offer"));
    const backdrop = screen.getByAltText("Offer Preview").closest(".fixed");
    fireEvent.click(backdrop);
    expect(screen.queryByAltText("Offer Preview")).toBeNull();
  });

  it("stays open when the preview image itself is clicked", () => {
    renderOffers(imgs(1));
    fireEvent.click(screen.getByAltText("Featured Offer"));
    fireEvent.click(screen.getByAltText("Offer Preview"));
    expect(screen.getByAltText("Offer Preview")).toBeInTheDocument();
  });
});

describe("OffersSection - mobile carousel (5+ offers)", () => {
  let scrollTo;
  beforeEach(() => {
    scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 400 });
  });
  afterEach(() => {
    delete Element.prototype.scrollTo;
    delete HTMLElement.prototype.clientWidth;
  });

  const dots = () => screen.getAllByLabelText(/^Go to slide/);
  const isActive = (dot) => dot.className.includes("w-5");

  it("starts with the first dot active", () => {
    renderOffers(imgs(5));
    expect(isActive(dots()[0])).toBe(true);
    expect(dots().filter(isActive)).toHaveLength(1);
  });

  it("clicking a dot scrolls to that card and marks it active", () => {
    renderOffers(imgs(5));
    fireEvent.click(dots()[3]);
    expect(scrollTo).toHaveBeenCalledWith({ left: 3 * 400 * 0.78, behavior: "smooth" });
    expect(isActive(dots()[3])).toBe(true);
    expect(isActive(dots()[0])).toBe(false);
  });

  it("scrolling the carousel updates the active dot", () => {
    const { container } = renderOffers(imgs(5));
    const scroller = container.querySelector(".snap-x");
    scroller.scrollLeft = 2 * 400 * 0.78;
    fireEvent.scroll(scroller);
    expect(isActive(dots()[2])).toBe(true);
  });

  it("scroll position beyond the last card keeps the last dot active", () => {
    const { container } = renderOffers(imgs(5));
    const scroller = container.querySelector(".snap-x");
    scroller.scrollLeft = 99999;
    fireEvent.scroll(scroller);
    expect(isActive(dots()[4])).toBe(true);
  });

  it("negative scroll position keeps the first dot active", () => {
    const { container } = renderOffers(imgs(5));
    const scroller = container.querySelector(".snap-x");
    scroller.scrollLeft = -50;
    fireEvent.scroll(scroller);
    expect(isActive(dots()[0])).toBe(true);
  });
});
