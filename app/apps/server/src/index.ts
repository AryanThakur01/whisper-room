import { config } from "./config";
import { createRelayServer } from "./server";

const { server } = createRelayServer();

server.listen(config.port, () => {
  console.log(`Relay listening on port ${config.port}`);
});
