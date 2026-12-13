import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAppQueryClient } from "./queryClient";
import { queryKeys } from "./queryKeys";
import useFeatures from "@/components/useFeatures";
import api from "./axios";

vi.mock("./axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

function ProductsProbe() {
  const queryClient = useQueryClient();
  const { data: products = [], isLoading } = useQuery({
    queryKey: queryKeys.owner.products,
    queryFn: async () => (await api.get("/owner/products")).data,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/owner/products/${id}`);
      return id;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.owner.products });
      const previous = queryClient.getQueryData(queryKeys.owner.products);
      queryClient.setQueryData(queryKeys.owner.products, (old = []) =>
        old.filter((p) => p.id !== id)
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(queryKeys.owner.products, ctx.previous);
      }
    },
  });

  if (isLoading) return <div>Loading...</div>;
  return (
    <div>
      {products.map((p) => (
        <div key={p.id}>
          <span>{p.name}</span>
          <button onClick={() => deleteMutation.mutate(p.id)}>Delete {p.id}</button>
        </div>
      ))}
    </div>
  );
}

function FeaturesProbe() {
  const { hasFeature, loading } = useFeatures();
  if (loading) return <div>Loading features</div>;
  return <div>{hasFeature("PRODUCT_OFFERS") ? "HAS_OFFERS" : "NO_OFFERS"}</div>;
}

describe("TanStack Query caching & instant mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("serves cache hits on remount without duplicate API calls", async () => {
    const qc = createAppQueryClient();
    api.get.mockResolvedValueOnce({ data: [{ id: 1, name: "Mouse" }] });

    const { unmount } = render(
      <QueryClientProvider client={qc}>
        <ProductsProbe />
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText("Mouse")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledTimes(1);

    // Remount same query within staleTime -> instant cache hit, 0 extra calls
    unmount();
    render(
      <QueryClientProvider client={qc}>
        <ProductsProbe />
      </QueryClientProvider>
    );

    expect(screen.getByText("Mouse")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it("immediately reflects product update via setQueryData", async () => {
    const qc = createAppQueryClient();
    qc.setQueryData(queryKeys.owner.products, [{ id: 1, name: "Old Name" }]);

    render(
      <QueryClientProvider client={qc}>
        <ProductsProbe />
      </QueryClientProvider>
    );

    expect(screen.getByText("Old Name")).toBeInTheDocument();

    qc.setQueryData(queryKeys.owner.products, (old = []) =>
      old.map((p) => (p.id === 1 ? { ...p, name: "Updated Name" } : p))
    );

    await waitFor(() => {
      expect(screen.getByText("Updated Name")).toBeInTheDocument();
    });
  });

  it("optimistically deletes product immediately and rolls back on error", async () => {
    const qc = createAppQueryClient();
    qc.setQueryData(queryKeys.owner.products, [{ id: 1, name: "Keyboard" }]);

    let rejectDelete;
    api.delete.mockImplementationOnce(
      () => new Promise((_res, rej) => { rejectDelete = rej; })
    );

    render(
      <QueryClientProvider client={qc}>
        <ProductsProbe />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByText("Delete 1"));

    // Immediately removed before network settles
    await waitFor(() => {
      expect(screen.queryByText("Keyboard")).not.toBeInTheDocument();
    });

    // Rolls back when delete fails
    rejectDelete(new Error("Server error"));
    await waitFor(() => {
      expect(screen.getByText("Keyboard")).toBeInTheDocument();
    });
  });

  it("useFeatures caches subscription features via TanStack Query", async () => {
    const qc = createAppQueryClient();
    api.get.mockResolvedValueOnce({ data: { features: ["PRODUCT_OFFERS"] } });

    render(
      <QueryClientProvider client={qc}>
        <FeaturesProbe />
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText("HAS_OFFERS")).toBeInTheDocument());
  });
});

