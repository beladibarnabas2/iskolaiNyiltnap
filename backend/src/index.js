const path = require("path");
const dotenv = require("dotenv");
const express = require("express");

// Load shared .env from project root, with optional local fallback
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const authRouter = require("./routes/auth");
const lessonsRouter = require("./routes/lessons");
const adminRouter = require("./routes/admin");

const app = express();
const PROJECT_NAME = process.env.PROJECT_NAME || "fullstack";
const PORT = process.env.BACKEND_PORT || process.env.PORT || 3000;
const FRONTEND_PORT = process.env.FRONTEND_PORT || 5173;

// Configure allowed CORS origins dynamically based on FRONTEND_PORT
const allowedOrigins = [
  `http://localhost:${FRONTEND_PORT}`,
  `http://127.0.0.1:${FRONTEND_PORT}`,
  process.env.CORS_ORIGIN,
].filter(Boolean);

// CORS middleware setup (supports both npm cors package and native middleware)
let corsMiddleware;
try {
  const cors = require("cors");
  corsMiddleware = cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  });
} catch {
  // Built-in fallback CORS middleware
  corsMiddleware = (req, res, next) => {
    const origin = req.headers.origin;
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
      } else {
        res.setHeader("Access-Control-Allow-Origin", "*");
      }
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS, PATCH"
      );
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }

    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  };
}

app.use(corsMiddleware);
app.use(express.json());

// Health Check Endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    projectName: PROJECT_NAME,
    message: "Express API is healthy and operational",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    backendPort: PORT,
    frontendPort: FRONTEND_PORT,
    corsAllowedOrigins: allowedOrigins,
  });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/lessons", lessonsRouter);
app.use("/api/admin", adminRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const databaseErrorCode = err.code || err.cause?.code;
  if (databaseErrorCode === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "Ez az adat már létezik." });
  }
  if (
    databaseErrorCode === "ER_NO_REFERENCED_ROW_2" ||
    databaseErrorCode === "ER_ROW_IS_REFERENCED_2"
  ) {
    return res.status(409).json({
      error: "A hivatkozott adat nem törölhető, mert egy meghirdetett óra használja.",
    });
  }
  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  console.error("[SERVER ERROR]", err);
  return res.status(500).json({ error: "Váratlan szerverhiba történt." });
});

app.listen(PORT, () => {
  console.log(`==============================================`);
  console.log(`🚀 [${PROJECT_NAME}] Express API running on http://localhost:${PORT}`);
  console.log(`🌐 CORS enabled for Frontend Port: ${FRONTEND_PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
  console.log(`==============================================`);
});
