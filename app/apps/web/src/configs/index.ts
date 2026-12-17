import { configs } from "./configs";

/** The settings for this build's ENV (set in the environment; development when unset). */
const config = configs[import.meta.env.ENV];

export { config };
