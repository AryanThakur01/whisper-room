import type { RelayConfig } from "@whisper-room/protocol";

type Fetcher = (url: string) => Promise<Response>;

/** Reads the relay's settings over HTTP (API spec section 2); the relay decides what's offered. */
class RelayConfigClient {
  constructor(
    private readonly relayUrl: string,
    private readonly fetcher: Fetcher = (url) => fetch(url),
  ) {}

  async load(): Promise<RelayConfig> {
    const response = await this.fetcher(`${this.relayUrl}/api/config`);
    if (!response.ok)
      throw new Error(`The relay's settings couldn't be loaded (${response.status})`);
    return (await response.json()) as RelayConfig;
  }
}

export { RelayConfigClient };
