import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { Sodium } from "@whisper-room/protocol";
import { OpenElsewhere } from "@/components/blocks/open-elsewhere";
import { AppearanceStore } from "@/services/appearance/appearance";
import { TabLock } from "@/services/tab/tab-lock";
import "@/styles/index.css";

const render = (app: ReactNode) =>
  createRoot(document.getElementById("root")!).render(<StrictMode>{app}</StrictMode>);

AppearanceStore.apply(AppearanceStore.load());

// The services connect to the relay as they load, so only the tab holding the lock loads them.
if (await TabLock.claim()) {
  await Sodium.init();
  const { services } = await import("@/services");
  await services.restoreChats();
  const { router } = await import("@/router");
  render(<RouterProvider router={router} />);
} else {
  render(<OpenElsewhere />);
}
