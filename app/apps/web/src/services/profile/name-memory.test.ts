import { beforeEach, describe, expect, it } from "vitest";
import { NameMemory } from "./name-memory";

beforeEach(() => localStorage.clear());

describe("NameMemory", () => {
  it("remembers nothing until asked", () => {
    expect(new NameMemory(localStorage).load()).toBeNull();
  });

  it("keeps a remembered name across visits, cleaned", () => {
    new NameMemory(localStorage).remember("  Alice ");
    expect(new NameMemory(localStorage).load()).toBe("Alice");
  });

  it("deletes the saved name when forgotten", () => {
    const memory = new NameMemory(localStorage);
    memory.remember("Alice");
    memory.forget();
    expect(memory.load()).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it("works without storage, as in a private window that blocks it", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    const memory = new NameMemory(blocked);
    expect(() => memory.remember("Alice")).not.toThrow();
    expect(memory.load()).toBeNull();
  });
});
