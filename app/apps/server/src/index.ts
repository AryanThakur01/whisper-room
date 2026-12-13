import { createRelayServer } from "./server";

const port = Number(process.env.PORT ?? 8080);
const { server } = createRelayServer();

server.listen(port, () => {
  console.log(`relay listening on http://localhost:${port}`);
});
