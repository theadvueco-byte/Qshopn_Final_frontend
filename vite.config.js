import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.js",
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/lib/axios.js",
        "src/lib/ProtectedRoute.jsx",
        "src/lib/queryClient.js",
        "src/lib/queryKeys.js",
        "src/lib/useShopCode.js",
        "src/lib/utils.js",
        "src/components/LockedCard.jsx",
        "src/components/useFeatures.js",
        "src/components/ownerdashboard/DashboardLoader.jsx",
        "src/components/publicshop/ProductGrid.jsx",
        "src/components/publicshop/ProductImageGallery.jsx",
        "src/components/publicshop/ShopContext.js",
        "src/pages/admin/AdminLoginPage.jsx",
        "src/pages/dashboard/OwnerLayout.jsx",
      ],
      exclude: ["src/**/*.test.{js,jsx}", "src/test/**", "src/components/ui/**"],
      thresholds: {
        lines: 80,
        statements: 80,
      },
    },
  },
});
