import { createApp } from "./src/app.js";
import { config } from "./src/config.js";

const server = createApp();

server.listen(config.port, () => {
  console.log(`PrepPilot backend listening on http://localhost:${config.port}`);
});
