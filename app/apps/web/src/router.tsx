import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { ChatPage } from "@/pages/chat/chat-page";
import { ComponentsPage } from "@/pages/components/components-page";
import { services } from "@/services";
import { ShareLink } from "@/services/chat/share-link";
import { HomePage } from "@/pages/home/home-page";
import { JoinPage } from "@/pages/join/join-page";

const rootRoute = createRootRoute({ component: Outlet });

/** Moves to a chat's screen; Home and Join call it once both people are in. */
const openChat = (chatId: string) =>
  void router.navigate({ to: "/chat/$chatId", params: { chatId } });

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => (
    <HomePage
      startChat={services.startChat}
      relayConfig={services.relayConfig}
      sessions={services.sessions}
      openChat={openChat}
    />
  ),
});

const joinRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/r/$chatId",
  component: () => (
    <JoinPage
      invite={ShareLink.parse(window.location.href)}
      joinChat={services.joinChat}
      openChat={openChat}
    />
  ),
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat/$chatId",
  component: function ChatRoute() {
    const { chatId } = chatRoute.useParams();
    const send = (text: string) => void services.outbox.send(chatId, text);
    return (
      <ChatPage chatId={chatId} sessions={services.sessions} clock={services.clock} onSend={send} />
    );
  },
});

const componentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/components",
  component: ComponentsPage,
});

// The component gallery is a development tool and is left out of production builds.
const devRoutes = import.meta.env.DEV ? [componentsRoute] : [];
const routeTree = rootRoute.addChildren([homeRoute, joinRoute, chatRoute, ...devRoutes]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
