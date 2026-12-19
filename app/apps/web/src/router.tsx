import { useSyncExternalStore } from "react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { AppShell } from "@/components/blocks/app-shell";
import { Navbar, type Section } from "@/components/blocks/navbar";
import { ChatSidebar } from "@/components/chats/chat-sidebar";
import { NewChatDialog } from "@/components/chats/new-chat-dialog";
import { useChatList } from "@/hooks/use-chat-list";
import { ChatPage } from "@/pages/chat/chat-page";
import { PickAChat } from "@/pages/chat/pick-a-chat";
import { ComponentsPage } from "@/pages/components/components-page";
import { HomePage } from "@/pages/home/home-page";
import { services } from "@/services";
import { ShareLink } from "@/services/chat/share-link";

// Three addresses, one job each: "/" the landing, "/chats" your chats, "/chats/<id>" one chat.
const openLanding = () => void router.navigate({ to: "/" });
const openChats = () => void router.navigate({ to: "/chats" });
const openChat = (chatId: string) =>
  void router.navigate({ to: "/chats/$chatId", params: { chatId } });
const openSection = (section: Section) => void router.navigate({ to: "/", hash: section });
const openNewChat = () => services.newChatPrompt.open();

/** The navbar, with how many chats this browser holds beside the Chats link. */
function AppNavbar() {
  const chatCount = useChatList(services.sessions).length;
  return (
    <Navbar
      onHome={openLanding}
      onChats={openChats}
      chatCount={chatCount}
      onSection={openSection}
    />
  );
}

const sidebar = (activeChatId?: string) => (
  <ChatSidebar
    sessions={services.sessions}
    clock={services.clock}
    openChat={openChat}
    endChat={services.endChat}
    onNewChat={openNewChat}
    {...(activeChatId ? { activeChatId } : {})}
  />
);

/** Every page, plus the New chat dialog that the navbar and the chat list open from anywhere. */
const rootRoute = createRootRoute({
  component: function Root() {
    const prompt = services.newChatPrompt;
    const open = useSyncExternalStore(
      (listener) => prompt.subscribe(listener),
      () => prompt.isOpen(),
    );
    return (
      <>
        <Outlet />
        <NewChatDialog
          open={open}
          onOpenChange={(next) => (next ? prompt.open() : prompt.close())}
          startChat={services.startChat}
          relayConfig={services.relayConfig}
          nameMemory={services.nameMemory}
          openChat={openChat}
        />
      </>
    );
  },
});

/** The landing: what Whisper Room is, how it protects you, and a form to start a chat. */
const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => (
    <AppShell navbar={<AppNavbar />}>
      <HomePage
        startChat={services.startChat}
        relayConfig={services.relayConfig}
        openChat={openChat}
        nameMemory={services.nameMemory}
      />
    </AppShell>
  ),
});

/** The chats dashboard: the list, and "pick a chat" beside it on desktop (the list alone on a phone). */
const chatsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chats",
  component: function ChatsRoute() {
    const hasChats = useChatList(services.sessions).length > 0;
    return (
      <AppShell navbar={<AppNavbar />} sidebar={sidebar()} sidebarOnPhone mainOnPhone={false}>
        <PickAChat hasChats={hasChats} onNewChat={openNewChat} onLearn={() => openSection("how")} />
      </AppShell>
    );
  },
});

/** One chat, for host and guest; a share link opens it with the host's fingerprint after #. */
const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chats/$chatId",
  component: function ChatRoute() {
    const { chatId } = chatRoute.useParams();
    const send = (text: string) => void services.outbox.send(chatId, text);
    return (
      <AppShell navbar={<AppNavbar />} navbarOnPhone={false} sidebar={sidebar(chatId)}>
        <ChatPage
          chatId={chatId}
          invite={ShareLink.parse(window.location.href)}
          sessions={services.sessions}
          clock={services.clock}
          joinChat={services.joinChat}
          endChat={services.endChat}
          nameMemory={services.nameMemory}
          onSend={send}
          onHome={openChats}
          onLearn={() => openSection("security")}
          onNewChat={openNewChat}
        />
      </AppShell>
    );
  },
});

/** Links shared before chats moved to /chats still open, fingerprint after # included. */
const olderChatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat/$chatId",
  beforeLoad: ({ params, location }) => {
    throw redirect({
      to: "/chats/$chatId",
      params: { chatId: params.chatId },
      hash: location.hash,
      replace: true,
    });
  },
});

const componentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/components",
  component: ComponentsPage,
});

// The component gallery is a development tool and is left out of production builds.
const devRoutes = import.meta.env.DEV ? [componentsRoute] : [];
const routeTree = rootRoute.addChildren([
  landingRoute,
  chatsRoute,
  chatRoute,
  olderChatRoute,
  ...devRoutes,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
