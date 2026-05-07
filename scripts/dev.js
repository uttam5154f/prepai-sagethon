import { spawn } from "node:child_process";
import net from "node:net";

const isWindows = process.platform === "win32";
const npmCommand = isWindows ? "npm.cmd" : "npm";
const frontendCommand = isWindows ? process.env.ComSpec || "cmd.exe" : npmCommand;
const frontendArgs = isWindows ? ["/d", "/s", "/c", `${npmCommand} run dev`] : ["run", "dev"];

function findOpenPort(startPort) {
  return new Promise((resolve) => {
    function tryPort(port) {
      const server = net.createServer();
      server.once("error", () => tryPort(port + 1));
      server.once("listening", () => {
        server.close(() => resolve(port));
      });
      server.listen(port);
    }

    tryPort(startPort);
  });
}

function run(name, command, args, env = {}, shell = false) {
  const child = spawn(command, args, {
    shell,
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, ...env, FORCE_COLOR: "1" },
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      console.log(`${name} stopped with ${signal}`);
      return;
    }

    if (code !== 0) {
      console.error(`${name} exited with code ${code}`);
      process.exitCode = code;
      stopAll();
    }
  });

  return child;
}

const backendPort = await findOpenPort(Number(process.env.PORT || 5000));
const processes = [
  run("backend", process.execPath, ["backend/server.js"], { PORT: String(backendPort) }),
  run("frontend", frontendCommand, frontendArgs, { VITE_API_URL: `http://localhost:${backendPort}` }),
];

console.log(`Merged dev app starting with API at http://localhost:${backendPort}`);

let stopping = false;

function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const child of processes) {
    if (!child.killed) child.kill();
  }
}

process.on("SIGINT", () => {
  stopAll();
  process.exit(0);
});

process.on("SIGTERM", () => {
  stopAll();
  process.exit(0);
});
