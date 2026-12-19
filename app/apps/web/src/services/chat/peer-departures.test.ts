// @vitest-environment node
import { describe, expect, it } from "vitest";
import { HostKeys, type PeerLeft } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { PeerDepartures } from "./peer-departures";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

describe("PeerDepartures", () => {
  it("wipes a chat the other person ended, keeping why for the screen", () => {
    const sessions = new ChatSessions();
    const channel = ChatChannel.forHost(HostKeys.generate());
    const session = { chatId: CHAT_ID, role: "host" as const, token: "t", expiresAt: 1 };
    sessions.save({ ...session, peer: null, messages: [], channel });
    let push: ((event: PeerLeft) => void) | null = null;
    const relay = {
      onPeerLeft: (listener: (event: PeerLeft) => void) => ((push = listener), () => {}),
    };
    new PeerDepartures(relay, sessions).start();
    push!({ chatId: CHAT_ID });
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(sessions.endReason(CHAT_ID)).toBe("peer-left");
  });
});
