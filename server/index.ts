import fs from "node:fs";
import path from "node:path";
import express from "express";
import { createApp } from "./app.ts";

const root = process.cwd();
const prod = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT) || 3000;

const { app, onError } = createApp({
  dbFile: process.env.DB_FILE || path.join(root, "data/mathboost.db"),
  initialFile: process.env.INITIAL_DB || path.join(root, "data/initial.db"),
  teacherPassword: process.env.TEACHER_PASSWORD || "",
});

if (prod) {
  const dist = path.join(root, "dist");
  app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(dist, { index: false }));
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  app.use((_req, res) => {
    res.set("Cache-Control", "no-cache").type("html").send(html);
  });
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}
app.use(onError);

const server = app.listen(port, "0.0.0.0", () => console.log(`MathBoost 4: http://localhost:${port}`));
if (!process.env.TEACHER_PASSWORD) console.warn("Chưa đặt TEACHER_PASSWORD: Góc Giáo viên sẽ không đăng nhập được.");
for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => server.close(() => process.exit(0)));
