import { describe, expect, it } from "vitest";
import { Seats } from "./seats";

describe("Seats", () => {
  it("remembers which role a connection holds in a chat", () => {
    const seats = new Seats();
    seats.take("conn-1", "chat-a", "host");
    expect(seats.roleOf("conn-1", "chat-a")).toBe("host");
  });

  it("knows nothing about other chats or other connections", () => {
    const seats = new Seats();
    seats.take("conn-1", "chat-a", "host");
    expect(seats.roleOf("conn-1", "chat-b")).toBeUndefined();
    expect(seats.roleOf("conn-2", "chat-a")).toBeUndefined();
  });

  it("lets one connection hold seats in several chats", () => {
    const seats = new Seats();
    seats.take("conn-1", "chat-a", "host");
    seats.take("conn-1", "chat-b", "guest");
    expect(seats.roleOf("conn-1", "chat-b")).toBe("guest");
  });

  it("forgets every seat of a connection when it closes", () => {
    const seats = new Seats();
    seats.take("conn-1", "chat-a", "host");
    seats.take("conn-1", "chat-b", "guest");
    seats.release("conn-1");
    expect(seats.roleOf("conn-1", "chat-a")).toBeUndefined();
    expect(seats.roleOf("conn-1", "chat-b")).toBeUndefined();
  });
});
