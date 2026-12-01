import http from "node:http";
import { handleRequest } from "./app.js";
import { readServerEnv } from "./config/env.server.js";

async function main() {
  const port = Number((await readServerEnv("PORT")) || "3001");
  const host = (await readServerEnv("HOST")) || "127.0.0.1";

  const server = http.createServer((req, res) => {
    void handleRequest(req, res);
  });

  server.listen(port, host, () => {
    console.log(`Backend API listening on http://${host === "0.0.0.0" ? "localhost" : host}:${port}`);
  });
}

void main();
