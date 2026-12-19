import { NameField } from "@/components/blocks/name-field";
import { useStartChat, type StartChatDeps } from "@/hooks/use-start-chat";
import { StartAction } from "./start-action";

type StartChatFormProps = StartChatDeps & {
  /** "card" on the landing; "bare" inside the New chat dialog. */
  look?: "card" | "bare";
};

/** Your name, how long the chat lasts, and Start: the same form on the landing and in the dialog. */
function StartChatForm({ look = "card", ...deps }: StartChatFormProps) {
  const { choice, offered, chosenHours, setLifetimeHours, state, start } = useStartChat(deps);
  return (
    <StartAction
      look={look}
      starting={state.step === "starting"}
      error={state.step === "failed" ? state.error : null}
      lifetimeOptionsHours={offered.lifetimeOptionsHours}
      lifetimeHours={chosenHours}
      onLifetimeChange={setLifetimeHours}
      onStart={start}
    >
      <NameField
        name={choice.name}
        remember={choice.remember}
        onNameChange={choice.changeName}
        onRememberChange={choice.changeRemember}
      />
    </StartAction>
  );
}

export { StartChatForm };
