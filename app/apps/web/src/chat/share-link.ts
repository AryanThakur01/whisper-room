/** The link a host shares; the fingerprint after # never reaches the server (technical design section 4). */
class ShareLink {
  static build(origin: string, chatId: string, fingerprint: string): string {
    const path = new URL(`/r/${chatId}`, origin);
    return `${path.href}#${fingerprint}`;
  }
}

export { ShareLink };
