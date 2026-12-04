const { promisify } = require("util");
const {
  createHash,
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require("crypto");
const express = require("express");
const { eq } = require("drizzle-orm");

const db = require("../db/db");
const { sessions, users } = require("../db/schema");
const { getSessionToken, requireAuth } = require("../middleware/auth");

const router = express.Router();
const scrypt = promisify(scryptCallback);
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = "nyiltnap_session";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function setSessionCookie(res, token) {
  const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${SESSION_DURATION_MS / 1000}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/api; Max-Age=0${secure}`
  );
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string") {
    return false;
  }
  const [algorithm, salt, expectedHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function startSession(user, res) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
  });
  setSessionCookie(res, token);
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

router.post("/register", async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || name.length > 255) {
      return res.status(400).json({ error: "Adj meg egy legfeljebb 255 karakteres nevet." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
      return res.status(400).json({ error: "Adj meg egy érvényes e-mail-címet." });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: "A jelszónak 8–128 karakter hosszúnak kell lennie." });
    }

    const passwordHash = await hashPassword(password);
    const [result] = await db.insert(users).values({
      name,
      email,
      passwordHash,
      role: "visitor",
    });
    const user = { id: Number(result.insertId), name, email, role: "visitor" };
    await startSession(user, res);
    return res.status(201).json({ user });
  } catch (error) {
    if ((error.code || error.cause?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Ezzel az e-mail-címmel már regisztráltak." });
    }
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) {
      return res.status(400).json({ error: "Az e-mail-cím és a jelszó megadása kötelező." });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: "Hibás e-mail-cím vagy jelszó." });
    }

    await startSession(user, res);
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({ user: req.user });
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    if (token) {
      await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    }
    clearSessionCookie(res);
    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
