import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { Sodium } from "@whisper-room/protocol";
import { AppearanceStore } from "@/services/appearance/appearance";
import { router } from "@/router";
import "@/styles/index.css";

AppearanceStore.apply(AppearanceStore.load());
await Sodium.init();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
