const http = require("http");
const fs = require("fs");
const path = require("path");
const dir = process.cwd();
const port = 8000;
const mime = {
  html: "text/html",
  js: "application/javascript",
  css: "text/css",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  json: "application/json"
};

http.createServer((req, res) => {
  let url = req.url.split("?")[0];
  if (url === "/") url = "/Login.html";
  const file = path.join(dir, decodeURIComponent(url));
  if (!file.startsWith(dir)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(file).slice(1);
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, () => console.log(`Server running at http://127.0.0.1:${port}/`));
