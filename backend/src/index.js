import http from "node:http"
import cors from "cors"
import dotenv from "dotenv"
import express from "express"
import { Server } from "socket.io"
import { migrate } from "./db/migrate.js"
import { pool } from "./db/pool.js"
import { setIo } from "./lib/realtime.js"
import analyticsRouter from "./routes/analytics.js"
import authRouter from "./routes/auth.js"
import metaRouter from "./routes/meta.js"
import millsRouter from "./routes/mills.js"
import reasonsRouter from "./routes/reasons.js"
import stoppagesRouter from "./routes/stoppages.js"

dotenv.config()

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || "http://localhost:4000" },
})
setIo(io)

io.on("connection", (socket) => {
  socket.join("mills")
})

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:4000" }))
app.use(express.json({ limit: "2mb" }))

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1")
  res.json({ ok: true })
})

app.use("/api/auth", authRouter)
app.use("/api/mills", millsRouter)
app.use("/api/reasons", reasonsRouter)
app.use("/api/stoppages", stoppagesRouter)
app.use("/api/analytics", analyticsRouter)
app.use("/api", metaRouter)

app.use((err, _req, res, _next) => {
  console.error(err)
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Upload too large. Use a smaller profile picture." })
  }
  res.status(500).json({ error: "Server error" })
})

const port = Number(process.env.PORT || 5006)

migrate()
  .then(() => {
    server.listen(port, () => {
      console.log(`API listening on http://localhost:${port}`)
    })
  })
  .catch((err) => {
    console.error("Failed to start", err)
    process.exit(1)
  })
