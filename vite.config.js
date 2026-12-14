import { existsSync } from "node:fs";
import fs from "node:fs";
import { defineConfig } from "vite";
export default defineConfig({
  // Keep the WebGL renderer cacheable across gameplay and shader revisions.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "three-core", test: /three\.core\.js$/, priority: 2 },
            { name: "webgl", test: /three\.module\.js$/, priority: 1 },
          ],
        },
      },
    },
  },
  server: { watch: { ignored: ["**/checks/**", "**/media/**", "**/refs/**"] } },
  plugins: [
    {
      name: "local-studio",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = req.url.split("?")[0];
          if (path === "/board") {
            const n = new URL(req.url, "http://localhost").searchParams.get(
              "round",
            );
            const list = [
              "refs",
              ...(/^\d+$/.test(n) && existsSync("checks/round-" + n) ? ["checks/round-" + n] : []),
            ].reverse();
            res.setHeader("Content-Type", "text/html");
            return res.end(
              "<style>body{background:#090b10;color:white;font:12px monospace;margin:0}section{display:grid;grid-template-columns:repeat(6,1fr)}section.shots{grid-template-columns:repeat(2,1fr)}img{width:100%;height:95px;object-fit:contain}.shots img{height:auto}figure{margin:4px}</style>" +
                list
                  .map(
                    (dir) =>
                      '<section class="' +
                      (dir === "refs" ? "" : "shots") +
                      '">' +
                      fs
                        .readdirSync(dir)
                        .filter(
                          (x) =>
                            !x.startsWith("mask") && /\.(jpg|png)$/.test(x),
                        )
                        .map(
                          (x) =>
                            '<figure><img src="/' +
                            dir +
                            "/" +
                            x +
                            '">' +
                            x +
                            "</figure>",
                        )
                        .join("") +
                      "</section>",
                  )
                  .join(""),
            );
          }
          const shot = path.match(/^\/capture\/(\d+)\/([a-z0-9-]+)\.png$/);
          if (
            req.method !== "POST" ||
            (!shot && !["/movie", "/audio"].includes(path))
          )
            return next();
          if (req.headers.origin !== "http://" + req.headers.host) {
            res.statusCode = 403;
            return res.end();
          }
          const chunks = [];
          for await (const b of req) chunks.push(b);
          const data = Buffer.concat(chunks);
          if (shot) {
            const dir = "checks/round-" + shot[1];
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(dir + "/" + shot[2] + ".png", data);
          } else if (path === "/audio")
            fs.writeFileSync("media/inside.wav", data);
          else
            fs.writeFileSync("media/flight.h264", data, {
              flag: req.url.includes("start") ? "w" : "a",
            });
          res.end("ok");
        });
      },
    },
  ],
});
