import { useState } from "react";
import type { NameMemory } from "@/services/profile/name-memory";

type Memory = Pick<NameMemory, "load" | "remember" | "forget">;

/** The name typed for a chat, and whether this device should remember it (unticked by default). */
function useNameChoice(memory: Memory) {
  const [saved] = useState(() => memory.load());
  const [name, setName] = useState(saved ?? "");
  const [remember, setRemember] = useState(saved !== null);

  const changeName = (next: string) => {
    setName(next);
    if (remember) memory.remember(next);
  };

  // Unticking deletes the saved name at once; ticking saves what is typed now.
  const changeRemember = (next: boolean) => {
    setRemember(next);
    if (next) memory.remember(name);
    else memory.forget();
  };

  return { name, remember, changeName, changeRemember };
}

export { useNameChoice };
