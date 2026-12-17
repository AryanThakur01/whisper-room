import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { Sodium } from "@whisper-room/protocol";

await Sodium.init();

afterEach(cleanup);
