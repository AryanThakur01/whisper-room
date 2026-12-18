import { describe, expect, it, vi } from "vitest";
import { RelayConfigClient } from "./relay-config-client";

const CONFIG = { lifetimeOptionsHours: [1, 6], defaultLifetimeHours: 6, maxLifetimeHours: 6 };

describe("RelayConfigClient", () => {
  it("reads the lifetime options from the relay's /api/config", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(CONFIG)));
    const client = new RelayConfigClient("http://localhost:8080", fetcher);
    expect(await client.load()).toEqual(CONFIG);
    expect(fetcher).toHaveBeenCalledWith("http://localhost:8080/api/config");
  });

  it("fails when the relay answers with an error", async () => {
    const fetcher = vi.fn(async () => new Response("", { status: 503 }));
    await expect(new RelayConfigClient("http://relay", fetcher).load()).rejects.toThrow();
  });
});
