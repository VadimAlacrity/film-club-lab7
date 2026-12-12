import { copyFile, mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";

const files = new Map([
  ["index.html", "text/html; charset=utf-8"],
  ["styles.css", "text/css; charset=utf-8"],
  ["app.mjs", "text/javascript; charset=utf-8"],
  ["api.mjs", "text/javascript; charset=utf-8"],
]);

await mkdir("dist", { recursive: true });
await Promise.all([...files.keys()].map(file => copyFile(file, join("dist", file))));
console.log("Сайт собран в dist/");

if (process.argv.includes("--serve")) {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://127.0.0.1").pathname;
    const file = path === "/" ? "index.html" : path.slice(1);
    if (!files.has(file)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const content = await readFile(join("dist", file));
      response.writeHead(200, { "Content-Type": files.get(file) }).end(content);
    } catch (error) {
      console.error(error);
      response.writeHead(500).end();
    }
  });
  server.listen(5173, "127.0.0.1", () => console.log("http://127.0.0.1:5173"));
}
