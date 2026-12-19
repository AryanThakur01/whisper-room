type Listener = () => void;

/** Whether the New chat dialog is open; the navbar and the chat list open it from any screen. */
class NewChatPrompt {
  private opened = false;
  private readonly listeners = new Set<Listener>();

  isOpen(): boolean {
    return this.opened;
  }

  open(): void {
    this.set(true);
  }

  close(): void {
    this.set(false);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(opened: boolean): void {
    this.opened = opened;
    this.listeners.forEach((listener) => listener());
  }
}

export { NewChatPrompt };
