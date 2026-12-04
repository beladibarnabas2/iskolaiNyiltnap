const { createHash } = require("crypto");
const { eq } = require("drizzle-orm");

const db = require("../db/db");
const { sessions, users } = require("../db/schema");

function getSessionToken(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("nyiltnap_session="));

  return cookie ? decodeURIComponent(cookie.slice("nyiltnap_session=".length)) : null;
}

async function requireAuth(req, res, next) {
  try {
    const token = getSessionToken(req);
    if (!token) {
      return res.status(401).json({ error: "Bejelentkezés szükséges." });
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, tokenHash));

    if (!session) {
      return res.status(401).json({ error: "A munkamenet érvénytelen." });
    }

    if (session.expiresAt <= new Date()) {
      await db.delete(sessions).where(eq(sessions.id, session.id));
      return res.status(401).json({ error: "A munkamenet lejárt." });
    }

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, session.userId));

    if (!user) {
      await db.delete(sessions).where(eq(sessions.id, session.id));
      return res.status(401).json({ error: "A felhasználó nem található." });
    }

    req.user = user;
    req.sessionId = session.id;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Ehhez a művelethez admin jogosultság szükséges." });
  }

  return next();
}

module.exports = { getSessionToken, requireAuth, requireAdmin };
