const path = require("path");
const { promisify } = require("util");
const { randomBytes, scrypt: scryptCallback } = require("crypto");
const dotenv = require("dotenv");
const { eq } = require("drizzle-orm");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config();

const db = require("./db/db");
const { users } = require("./db/schema");
const scrypt = promisify(scryptCallback);

async function seedAdmin() {
  const name = process.env.ADMIN_NAME?.trim() || "Iskolai admin";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("Állítsd be az ADMIN_EMAIL és ADMIN_PASSWORD változókat a .env fájlban.");
  }
  if (password.length < 12 || password.length > 128) {
    throw new Error("Az ADMIN_PASSWORD 12–128 karakter hosszú legyen.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    throw new Error("Az ADMIN_EMAIL legyen érvényes, legfeljebb 255 karakteres e-mail-cím.");
  }
  if (!name || name.length > 255) {
    throw new Error("Az ADMIN_NAME legyen 1–255 karakter hosszú.");
  }

  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (existing) {
    if (existing.role !== "admin") {
      throw new Error("Ez az e-mail-cím már látogatói fiókhoz tartozik; válassz másik admin e-mail-címet.");
    }
    console.log(`Az admin fiók már létezik: ${email}`);
    return;
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = `scrypt$${salt}$${(await scrypt(password, salt, 64)).toString("hex")}`;
  await db.insert(users).values({ name, email, passwordHash, role: "admin" });
  console.log(`Admin fiók létrehozva: ${email}`);
}

seedAdmin()
  .catch((error) => {
    console.error("[ADMIN SEED ERROR]", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$client.end();
  });
