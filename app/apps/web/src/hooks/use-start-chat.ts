import { useEffect, useState } from "react";
import type { RelayConfig } from "@whisper-room/protocol";
import type { StartChat } from "@/services/chat/start-chat";
import type { NameMemory } from "@/services/profile/name-memory";
import { FailureMessage } from "@/services/relay/failure-message";
import { useNameChoice } from "./use-name-choice";

type StartState = { step: "idle" | "starting" } | { step: "failed"; error: string };

// The relay's standard settings, offered when its /api/config can't be reached; it still checks.
const FALLBACK_CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 24,
  maxLifetimeHours: 24,
};

type StartChatDeps = {
  startChat: Pick<StartChat, "run">;
  relayConfig: { load(): Promise<RelayConfig> };
  nameMemory: Pick<NameMemory, "load" | "remember" | "forget">;
  /** Called with the new chat's id once the relay has it. */
  onStarted: (chatId: string) => void;
};

/** Everything a start form needs: the name, the offered lengths, and starting with a clear failure. */
function useStartChat({ startChat, relayConfig, nameMemory, onStarted }: StartChatDeps) {
  const choice = useNameChoice(nameMemory);
  const [state, setState] = useState<StartState>({ step: "idle" });
  const [lifetimes, setLifetimes] = useState<RelayConfig | null>(null);
  const [lifetimeHours, setLifetimeHours] = useState<number | null>(null);
  const offered = lifetimes ?? FALLBACK_CONFIG;
  const chosenHours = lifetimeHours ?? offered.defaultLifetimeHours;

  // Load what the relay offers once; fall back to its standard settings if that fails.
  useEffect(() => {
    relayConfig.load().then(setLifetimes, () => setLifetimes(FALLBACK_CONFIG));
  }, [relayConfig]);

  const start = async () => {
    setState({ step: "starting" });
    try {
      const { chatId } = await startChat.run(chosenHours, choice.name);
      setState({ step: "idle" });
      onStarted(chatId);
    } catch (error) {
      setState({ step: "failed", error: FailureMessage.of(error, "start") });
    }
  };

  return { choice, offered, chosenHours, setLifetimeHours, state, start };
}

export { useStartChat, type StartChatDeps };
