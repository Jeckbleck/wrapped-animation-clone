import { writeFileSync } from "node:fs";
import type { Plugin } from "vite";
import { parseLooks } from "../src/backdrop/look.ts";
import { LOOK } from "./paths.ts";

/** Lets the edit menu save to content/look.json. Part of `npm run dev` only. */
export function lookSaver(): Plugin {
  return {
    name: "look-saver",
    apply: "serve",
    // The menu already shows what it saved. Reloading would send the show back to the first slide.
    hotUpdate: ({ file }) => (file.endsWith("/content/look.json") ? [] : undefined),
    configureServer(server) {
      server.middlewares.use("/__look", (request, response) => {
        const answer = (status: number, text: string) => {
          response.statusCode = status;
          response.end(text);
        };
        // Other websites cannot send this type without asking first, so only the menu can save.
        if (request.method !== "POST" || request.headers["content-type"] !== "application/json") return answer(405, "Only the edit menu can save");
        let body = "";
        request.setEncoding("utf8");
        request.on("data", (part: string) => (body += part));
        request.on("end", () => {
          try {
            writeFileSync(LOOK, `${JSON.stringify(parseLooks(JSON.parse(body)), null, 2)}\n`);
            answer(200, "saved");
          } catch (error) {
            answer(400, (error as Error).message);
          }
        });
      });
    },
  };
}
