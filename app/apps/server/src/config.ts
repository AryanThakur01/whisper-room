const DEFAULT_PORT = 8080;

/** Server settings, read from environment variables (technical design section 9.6). */
export const config = {
  port: Number(process.env.PORT ?? DEFAULT_PORT),
};
