// CRANEWAY dev server: serves game/ on http://localhost:8080 for
// play-testing in a desktop browser. Not part of the hand-in output.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root: string = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer((req, res) => {
  // Strip the query string FIRST, then map "/" to the page — a request
  // like "/?shot=1" must not resolve to the directory itself.
  const rawPath = (req.url || "/").split("?")[0];
  const path = rawPath === "/" ? "/index.html" : rawPath;
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});

server.listen(8080, () => {
  console.log("CRANEWAY at http://localhost:8080");
});
