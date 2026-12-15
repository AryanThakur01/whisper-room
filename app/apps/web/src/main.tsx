import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { AppearanceStore } from "@/lib/appearance";
import { router } from "@/router";
import "@/styles/index.css";

AppearanceStore.apply(AppearanceStore.load());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
