import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { ComponentGalleryPage } from "@/pages/component-gallery/component-gallery-page";
import { services } from "@/app/services";
import { ShareLink } from "@/chat/share-link";
import { HomePage } from "@/pages/home/home-page";
import { JoinPage } from "@/pages/join/join-page";

const rootRoute = createRootRoute({ component: Outlet });

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <HomePage startChat={services.startChat} />,
});

const joinRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/r/$chatId",
  component: () => (
    <JoinPage invite={ShareLink.parse(window.location.href)} joinChat={services.joinChat} />
  ),
});

const componentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/components",
  component: ComponentGalleryPage,
});

// The component gallery is a development tool and is left out of production builds.
const devRoutes = import.meta.env.DEV ? [componentsRoute] : [];
const routeTree = rootRoute.addChildren([homeRoute, joinRoute, ...devRoutes]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
