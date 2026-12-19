// "/chats/<id>"; "/chat/<id>" is how links looked before, and they still work.
const INVITE_PATH = /^\/chats?\/([A-Za-z0-9_-]{22})$/;
const FINGERPRINT = /^[A-Za-z0-9_-]{22}$/;

/** What a guest needs from a share link: which chat, and the host fingerprint to check keys against. */
interface Invite {
  chatId: string;
  fingerprint: string;
}

/** The link a host shares; the fingerprint after # never reaches the server (technical design section 4). */
class ShareLink {
  static build(origin: string, chatId: string, fingerprint: string): string {
    const path = new URL(`/chats/${chatId}`, origin);
    return `${path.href}#${fingerprint}`;
  }

  /** Reads a link back; null when any part is missing or malformed, so no unverifiable invite is used. */
  static parse(link: string): Invite | null {
    const url = new URL(link);
    const chatId = url.pathname.match(INVITE_PATH)?.[1];
    const fingerprint = url.hash.slice(1);
    if (!chatId || !FINGERPRINT.test(fingerprint)) return null;
    return { chatId, fingerprint };
  }
}

export { ShareLink, type Invite };
