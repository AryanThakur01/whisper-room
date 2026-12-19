import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { ChatPage } from "@/pages/chat/chat-page";
import { ComponentsPage } from "@/pages/components/components-page";
import { HomePage } from "@/pages/home/home-page";
import { services } from "@/services";
import { ShareLink } from "@/services/chat/share-link";

const rootRoute = createRootRoute({ component: Outlet });

const openChat = (chatId: string) =>
  void router.navigate({ to: "/chat/$chatId", params: { chatId } });
const openHome = () => void router.navigate({ to: "/" });

/** Main page: start a chat and see every chat this browser holds. */
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => (
    <HomePage
      startChat={services.startChat}
      relayConfig={services.relayConfig}
      sessions={services.sessions}
      clock={services.clock}
      openChat={openChat}
      endChat={services.endChat}
      nameMemory={services.nameMemory}
    />
  ),
});

/** Chat page, for host and guest; a share link opens it with the host's fingerprint after #. */
const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat/$chatId",
  component: function ChatRoute() {
    const { chatId } = chatRoute.useParams();
    const send = (text: string) => void services.outbox.send(chatId, text);
    return (
      <ChatPage
        chatId={chatId}
        invite={ShareLink.parse(window.location.href)}
        sessions={services.sessions}
        clock={services.clock}
        joinChat={services.joinChat}
        endChat={services.endChat}
        nameMemory={services.nameMemory}
        onSend={send}
        onHome={openHome}
      />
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
const routeTree = rootRoute.addChildren([homeRoute, chatRoute, ...devRoutes]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
