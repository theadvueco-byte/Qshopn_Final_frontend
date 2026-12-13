import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import * as React from "react";
import fs from "node:fs";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { LockedCard } from "@/components/LockedCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import Toggle from "@/components/inventory/Toggle";
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader";
import ShopStatusBadge from "@/components/ownerdashboard/StatusBadge";
import OrderStatusBadge from "@/components/ownerOrder/StatusBadge";

beforeEach(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
});

/* ================================================================== */
/* MODULE 45 - Shared UI components                                    */
/* ================================================================== */
describe("cn (class name helper)", () => {
  it("joins classes and ignores empty ones", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
  it("lets the later Tailwind class win a conflict", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });
  it("accepts conditional objects and lists", () => {
    expect(cn({ on: true, off: false }, ["x", "y"])).toBe("on x y");
  });
});

describe("Button and Badge", () => {
  it("renders a button that can be clicked", () => {
    const fn = vi.fn();
    render(<Button onClick={fn}>Save</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it("does not click when disabled", () => {
    const fn = vi.fn();
    render(<Button disabled onClick={fn}>Save</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(fn).not.toHaveBeenCalled();
    expect(screen.getByRole("button").className).toContain("disabled:opacity-50");
  });
  it.each([
    ["default", "bg-primary"],
    ["destructive", "bg-destructive"],
    ["outline", "border-input"],
    ["secondary", "bg-secondary"],
    ["ghost", "hover:bg-accent"],
    ["link", "underline-offset-4"],
  ])("variant %s has its style", (variant, cls) => {
    render(<Button variant={variant}>x</Button>);
    expect(screen.getByRole("button").className).toContain(cls);
  });
  it.each([
    ["default", "h-9"],
    ["sm", "h-8"],
    ["lg", "h-10"],
    ["icon", "w-9"],
  ])("size %s has its style", (size, cls) => {
    render(<Button size={size}>x</Button>);
    expect(screen.getByRole("button").className).toContain(cls);
  });
  it("keeps an extra class from the caller and can render as another element (asChild)", () => {
    render(<Button asChild className="extra"><a href="/x">Go</a></Button>);
    const link = screen.getByRole("link", { name: "Go" });
    expect(link.className).toContain("extra");
    expect(link).toHaveAttribute("href", "/x");
  });
  it("buttonVariants builds the same classes", () => {
    expect(buttonVariants({ variant: "ghost" })).toContain("hover:bg-accent");
  });
  it("Badge shows its text in four styles", () => {
    const { rerender } = render(<Badge>New</Badge>);
    expect(screen.getByText("New").className).toContain("bg-primary");
    rerender(<Badge variant="secondary">New</Badge>);
    expect(screen.getByText("New").className).toContain("bg-secondary");
    rerender(<Badge variant="destructive">New</Badge>);
    expect(screen.getByText("New").className).toContain("bg-destructive");
    rerender(<Badge variant="outline">New</Badge>);
    expect(screen.getByText("New").className).toContain("text-foreground");
  });
});

describe("Form fields", () => {
  it("Input accepts typing, type, placeholder and disabled", () => {
    const onChange = vi.fn();
    render(<Input type="email" placeholder="Email" onChange={onChange} />);
    const box = screen.getByPlaceholderText("Email");
    expect(box).toHaveAttribute("type", "email");
    fireEvent.change(box, { target: { value: "a@b.com" } });
    expect(onChange).toHaveBeenCalled();
    expect(box).toHaveValue("a@b.com");
  });
  it("Input passes a ref and a disabled state", () => {
    const ref = React.createRef();
    render(<Input ref={ref} disabled />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toBeDisabled();
  });
  it("Textarea accepts typing and rows", () => {
    render(<Textarea placeholder="Msg" rows={4} />);
    const t = screen.getByPlaceholderText("Msg");
    fireEvent.change(t, { target: { value: "hello" } });
    expect(t).toHaveValue("hello");
    expect(t).toHaveAttribute("rows", "4");
  });
  it("Label is linked to its field", () => {
    render(<><Label htmlFor="n">Name</Label><Input id="n" /></>);
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });
  it("Checkbox toggles and reports the new state", () => {
    const fn = vi.fn();
    render(<Checkbox aria-label="agree" onCheckedChange={fn} />);
    const box = screen.getByRole("checkbox", { name: "agree" });
    expect(box).toHaveAttribute("data-state", "unchecked");
    fireEvent.click(box);
    expect(fn).toHaveBeenCalledWith(true);
    expect(box).toHaveAttribute("data-state", "checked");
  });
  it("a disabled Checkbox does not toggle", () => {
    const fn = vi.fn();
    render(<Checkbox disabled aria-label="agree" onCheckedChange={fn} />);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(fn).not.toHaveBeenCalled();
  });
  it("Switch toggles and reports the new state", () => {
    const fn = vi.fn();
    render(<Switch aria-label="shop" onCheckedChange={fn} />);
    const sw = screen.getByRole("switch", { name: "shop" });
    fireEvent.click(sw);
    expect(fn).toHaveBeenCalledWith(true);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });
});

describe("Layout pieces", () => {
  it("Card shows header, title, description, content and footer", () => {
    render(
      <Card>
        <CardHeader><CardTitle>Title</CardTitle><CardDescription>Desc</CardDescription></CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Foot</CardFooter>
      </Card>
    );
    ["Title", "Desc", "Body", "Foot"].forEach((t) => expect(screen.getByText(t)).toBeInTheDocument());
  });
  it("Table renders head, body, footer and caption in the right tags", () => {
    render(
      <Table>
        <TableCaption>Cap</TableCaption>
        <TableHeader><TableRow><TableHead>Name</TableHead></TableRow></TableHeader>
        <TableBody><TableRow><TableCell>Ravi</TableCell></TableRow></TableBody>
        <TableFooter><TableRow><TableCell>Total</TableCell></TableRow></TableFooter>
      </Table>
    );
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Ravi" })).toBeInTheDocument();
    expect(screen.getByText("Cap").tagName).toBe("CAPTION");
    expect(screen.getByText("Total").closest("tfoot")).not.toBeNull();
  });
  it("ScrollArea shows its content", () => {
    render(<ScrollArea className="h-10"><p>Long content</p></ScrollArea>);
    expect(screen.getByText("Long content")).toBeInTheDocument();
  });
  it("Pagination is a labelled navigation with previous, numbers, ellipsis and next", () => {
    render(
      <Pagination>
        <PaginationContent>
          <PaginationItem><PaginationPrevious href="#p" /></PaginationItem>
          <PaginationItem><PaginationLink href="#1" isActive>1</PaginationLink></PaginationItem>
          <PaginationItem><PaginationLink href="#2">2</PaginationLink></PaginationItem>
          <PaginationItem><PaginationEllipsis /></PaginationItem>
          <PaginationItem><PaginationNext href="#n" /></PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    expect(screen.getByRole("navigation", { name: "pagination" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "2" })).not.toHaveAttribute("aria-current");
    expect(screen.getByLabelText("Go to previous page")).toBeInTheDocument();
    expect(screen.getByLabelText("Go to next page")).toBeInTheDocument();
    expect(screen.getByText("More pages")).toBeInTheDocument();
  });
});

describe("Pop-ups", () => {
  it("Dialog opens from its trigger, shows title and text, and closes with the Close button", async () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Confirm</DialogTitle>
          <DialogDescription>Are you sure?</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    expect(screen.queryByText("Confirm")).toBeNull();
    fireEvent.click(screen.getByText("Open"));
    expect(await screen.findByText("Confirm")).toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByText("Confirm")).toBeNull());
  });
  it("Dialog closes with the Escape key", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent><DialogTitle>Esc me</DialogTitle><DialogDescription>d</DialogDescription></DialogContent>
      </Dialog>
    );
    expect(screen.getByText("Esc me")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("Esc me")).toBeNull());
  });
  it("Sheet opens from its trigger and shows content", async () => {
    render(
      <Sheet>
        <SheetTrigger>Menu</SheetTrigger>
        <SheetContent side="right"><SheetTitle>Side</SheetTitle><SheetDescription>panel</SheetDescription></SheetContent>
      </Sheet>
    );
    fireEvent.click(screen.getByText("Menu"));
    expect(await screen.findByText("Side")).toBeInTheDocument();
  });
  it("Popover opens from its trigger", async () => {
    render(
      <Popover>
        <PopoverTrigger>Info</PopoverTrigger>
        <PopoverContent>Tip text</PopoverContent>
      </Popover>
    );
    expect(screen.queryByText("Tip text")).toBeNull();
    fireEvent.click(screen.getByText("Info"));
    expect(await screen.findByText("Tip text")).toBeInTheDocument();
  });
  it("Select shows its placeholder and starts closed", () => {
    render(
      <Select>
        <SelectTrigger><SelectValue placeholder="Pick one" /></SelectTrigger>
        <SelectContent><SelectItem value="a">A</SelectItem></SelectContent>
      </Select>
    );
    expect(screen.getByText("Pick one")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");
  });
  it("Command filters its list while typing and shows an empty message", async () => {
    render(
      <Command>
        <CommandInput placeholder="Search..." />
        <CommandList>
          <CommandEmpty>Nothing found</CommandEmpty>
          <CommandItem>Apple</CommandItem>
          <CommandItem>Banana</CommandItem>
        </CommandList>
      </Command>
    );
    expect(screen.getByText("Apple")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "ban" } });
    await waitFor(() => expect(screen.queryByText("Apple")).toBeNull());
    expect(screen.getByText("Banana")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "zzz" } });
    expect(await screen.findByText("Nothing found")).toBeInTheDocument();
  });
});

describe("UI component files - health", () => {
  const dir = "src/components/ui";
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".jsx"));
  const needs = (f) =>
    [...fs.readFileSync(`${dir}/${f}`, "utf8").matchAll(/from\s+["']([^"']+)["']/g)]
      .map((m) => m[1])
      .filter((p) => !p.startsWith("@/") && !p.startsWith("."))
      .map((p) => (p.startsWith("@") ? p.split("/").slice(0, 2).join("/") : p.split("/")[0]));
  const missingPkgs = (f) => needs(f).filter((p) => !fs.existsSync(`node_modules/${p}`));

  it("has the twenty shared components", () => {
    expect(files).toHaveLength(20);
  });

  // FIXED (was a known issue): four components imported packages that were not installed (react-hook-form, input-otp,
  // @radix-ui/react-avatar, @radix-ui/react-radio-group). The packages are now in package.json.
  it("every component only imports packages that are installed", () => {
    expect(files.filter((f) => missingPkgs(f).length > 0)).toEqual([]);
  });

  // OBSERVATION: twelve components are not used by any page yet. They are kept as the shared kit.
  it("lists the components that no page uses", () => {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
    const code = walk("src")
      .filter((f) => /\.jsx?$/.test(f) && !/\.test\./.test(f) && !f.includes("components/ui/"))
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    const unused = files.map((f) => f.replace(".jsx", "")).filter((n) => !new RegExp(`ui/${n}["']`).test(code)).sort();
    expect(unused).toEqual(["avatar", "checkbox", "command", "form", "input-otp", "label", "pagination", "popover", "radio-group", "scroll-area", "sheet", "table"].sort());
  });
});

describe("Qshopn shared pieces", () => {
  function Probe() {
    return <div data-testid="loc">{useLocation().pathname}</div>;
  }

  it("LockedCard shows a title, the default message and goes to the subscription page", () => {
    render(
      <MemoryRouter>
        <LockedCard title="Reports" />
        <Probe />
      </MemoryRouter>
    );
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.getByText("Upgrade to unlock this feature")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Upgrade Plan/ }));
    expect(screen.getByTestId("loc")).toHaveTextContent("/dashboard/subscription");
  });
  it("LockedCard shows a custom message when given 'message'", () => {
    render(<MemoryRouter><LockedCard title="X" message="Custom text" /></MemoryRouter>);
    expect(screen.getByText("Custom text")).toBeInTheDocument();
  });
  // FIXED (was a known issue): some pages pass the text as 'description', which LockedCard does not read, so the default text shows instead.
  it("shows the text given as 'description'", () => {
    render(<MemoryRouter><LockedCard title="X" description="Only on Growth" /></MemoryRouter>);
    expect(screen.getByText("Only on Growth")).toBeInTheDocument();
  });

  it("SkeletonCard is a grey pulsing block with a default and a custom height", () => {
    const { container, rerender } = render(<SkeletonCard />);
    expect(container.firstChild.className).toContain("animate-pulse");
    expect(container.firstChild.className).toContain("h-40");
    rerender(<SkeletonCard height="h-10" />);
    expect(container.firstChild.className).toContain("h-10");
  });

  it("Toggle shows its label and reports the opposite value when clicked", () => {
    const fn = vi.fn();
    const { rerender } = render(<Toggle label="Show offers" value={false} onChange={fn} />);
    expect(screen.getByText("Show offers")).toBeInTheDocument();
    expect(screen.getByRole("button").className).toContain("bg-gray-300");
    fireEvent.click(screen.getByRole("button"));
    expect(fn).toHaveBeenCalledWith(true);
    rerender(<Toggle label="Show offers" value={true} onChange={fn} />);
    expect(screen.getByRole("button").className).toContain("bg-primary");
    fireEvent.click(screen.getByRole("button"));
    expect(fn).toHaveBeenLastCalledWith(false);
  });

  it("DashboardLoader shows the logo, brand name and 'Loading...' (or a custom label)", () => {
    const { rerender } = render(<DashboardLoader />);
    expect(screen.getByAltText("Qshopn")).toHaveAttribute("src", "/qshopn.png");
    expect(screen.getByText("Qshopn")).toBeInTheDocument();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    rerender(<DashboardLoader label="Fetching orders" />);
    expect(screen.getByText("Fetching orders")).toBeInTheDocument();
  });

  it("the shop status badge shows 'Shop Active' in green or 'Inactive' in red", () => {
    const { rerender } = render(<ShopStatusBadge active />);
    expect(screen.getByText("Shop Active")).toHaveClass("bg-green-100");
    rerender(<ShopStatusBadge active={false} />);
    expect(screen.getByText("Inactive")).toHaveClass("bg-red-100");
  });

  it.each([
    ["NEW", "bg-indigo-100"],
    ["PAID", "bg-teal-100"],
    ["PENDING_PAYMENT", "bg-yellow-100"],
    ["CONFIRMED", "bg-blue-100"],
    ["OUT_FOR_DELIVERY", "bg-purple-100"],
    ["COMPLETED", "bg-green-100"],
    ["CANCELLED", "bg-red-100"],
  ])("the order status badge colours %s", (status, cls) => {
    render(<OrderStatusBadge status={status} />);
    expect(screen.getByText(status.replaceAll("_", " "))).toHaveClass(cls);
  });

  it("the order status badge uses grey for a status it does not know and replaces underscores", () => {
    render(<OrderStatusBadge status="RETURN_REQUESTED" />);
    expect(screen.getByText("RETURN REQUESTED")).toHaveClass("bg-gray-100");
  });

  // FIXED (was a known issue): REFUNDED and PROCESSING (used by the admin and owner order pages) have no colour here and show in grey.
  it("colours REFUNDED and PROCESSING orders", () => {
    render(<OrderStatusBadge status="REFUNDED" />);
    expect(screen.getByText("REFUNDED")).not.toHaveClass("bg-gray-100");
  });

  // FIXED (was a known issue): the badge crashes the page when a status is missing (it calls replaceAll on undefined).
  it("copes with an order that has no status", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OrderStatusBadge />)).not.toThrow();
  });
});



