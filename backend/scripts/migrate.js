const { spawnSync } = require("child_process");
const { createHash } = require("crypto");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config();

const migrationsDirectory = path.resolve(__dirname, "../drizzle");
const journalPath = path.join(migrationsDirectory, "meta", "_journal.json");
const migrationJournal = JSON.parse(fs.readFileSync(journalPath, "utf8"));
const managedTables = [
  "users",
  "sessions",
  "teachers",
  "subjects",
  "rooms",
  "lessons",
  "registrations",
];
const currentSchema = {
  users: ["id", "name", "email", "password_hash", "role", "created_at"],
  sessions: ["id", "token_hash", "user_id", "expires_at", "created_at"],
  teachers: ["id", "name"],
  subjects: ["id", "name"],
  rooms: ["id", "name"],
  lessons: [
    "id",
    "teacher_id",
    "subject_id",
    "room_id",
    "start_at",
    "end_at",
    "capacity",
    "created_at",
  ],
  registrations: ["id", "user_id", "lesson_id", "created_at"],
};
const requiredIndexes = {
  users_email_unique: ["email"],
  sessions_token_hash_unique: ["token_hash"],
  subjects_name_unique: ["name"],
  rooms_name_unique: ["name"],
  registrations_user_lesson_unique: ["user_id", "lesson_id"],
};
const requiredForeignKeys = [
  ["sessions", "sessions_user_id_users_id_fk", "CASCADE"],
  ["lessons", "lessons_teacher_id_teachers_id_fk", "RESTRICT"],
  ["lessons", "lessons_subject_id_subjects_id_fk", "RESTRICT"],
  ["lessons", "lessons_room_id_rooms_id_fk", "RESTRICT"],
  ["registrations", "registrations_user_id_users_id_fk", "CASCADE"],
  ["registrations", "registrations_lesson_id_lessons_id_fk", "CASCADE"],
];

function databaseConnectionUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const projectName = process.env.PROJECT_NAME || "fullstack";
  const defaultHost =
    process.env.NODE_ENV === "production" ? `${projectName}-mysql` : "localhost";
  const user = encodeURIComponent(process.env.DB_USER || "root");
  const password = encodeURIComponent(process.env.DB_PASSWORD || "");
  const host = process.env.DB_HOST || defaultHost;
  const port = process.env.DB_PORT || 3306;
  const name = encodeURIComponent(process.env.DB_NAME || "csicska");
  return `mysql://${user}:${password}@${host}:${port}/${name}`;
}

function migrationData() {
  return migrationJournal.entries.map((entry) => {
    const sql = fs.readFileSync(
      path.join(migrationsDirectory, `${entry.tag}.sql`),
      "utf8"
    );
    return {
      tag: entry.tag,
      createdAt: entry.when,
      hash: createHash("sha256").update(sql).digest("hex"),
    };
  });
}

async function getTableNames(connection) {
  const [rows] = await connection.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`
  );
  return new Set(rows.map((row) => row.TABLE_NAME));
}

async function getColumns(connection, tableName) {
  const [rows] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [tableName]
  );
  return new Set(rows.map((row) => row.COLUMN_NAME));
}

async function hasRequiredIndexes(connection, expectedIndexes) {
  const [rows] = await connection.execute(
    `SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME, SEQ_IN_INDEX
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND NON_UNIQUE = 0 AND INDEX_NAME != 'PRIMARY'
     ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX`
  );
  const indexes = new Map();
  for (const row of rows) {
    indexes.set(
      `${row.TABLE_NAME}.${row.INDEX_NAME}`,
      [...(indexes.get(`${row.TABLE_NAME}.${row.INDEX_NAME}`) || []), row.COLUMN_NAME]
    );
  }

  for (const [name, columns] of Object.entries(expectedIndexes)) {
    const tableName = name.startsWith("registrations_")
      ? "registrations"
      : name.startsWith("sessions_")
        ? "sessions"
        : name.startsWith("subjects_")
          ? "subjects"
          : name.startsWith("rooms_")
            ? "rooms"
            : "users";
    const actualColumns = indexes.get(`${tableName}.${name}`);
    if (!actualColumns || actualColumns.join(",") !== columns.join(",")) {
      return false;
    }
  }
  return true;
}

async function hasRequiredForeignKeys(connection) {
  const [rows] = await connection.execute(
    `SELECT TABLE_NAME, CONSTRAINT_NAME, DELETE_RULE
     FROM information_schema.REFERENTIAL_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE()`
  );
  const keys = new Map(
    rows.map((row) => [
      `${row.TABLE_NAME}.${row.CONSTRAINT_NAME}`,
      row.DELETE_RULE,
    ])
  );
  return requiredForeignKeys.every(
    ([tableName, name, deleteRule]) =>
      keys.get(`${tableName}.${name}`) === deleteRule
  );
}

async function schemaMatches(connection, expectedTables) {
  const tables = await getTableNames(connection);
  if (!expectedTables.every((table) => tables.has(table))) {
    return false;
  }

  if (expectedTables.length === 1 && expectedTables[0] === "users") {
    const userColumns = await getColumns(connection, "users");
    const legacyUserColumns = new Set(["id", "name", "email"]);
    return (
      userColumns.size === legacyUserColumns.size &&
      [...legacyUserColumns].every((column) => userColumns.has(column)) &&
      (await hasRequiredIndexes(connection, { users_email_unique: ["email"] }))
    );
  }

  for (const tableName of expectedTables) {
    const columns = await getColumns(connection, tableName);
    if (!currentSchema[tableName].every((column) => columns.has(column))) {
      return false;
    }
  }

  return (
    (await hasRequiredIndexes(connection, requiredIndexes)) &&
    (await hasRequiredForeignKeys(connection))
  );
}

async function recordExistingSchema(connection, migrations) {
  await connection.beginTransaction();
  try {
    for (const migration of migrations) {
      await connection.execute(
        "INSERT INTO `__drizzle_migrations` (`hash`, `created_at`) VALUES (?, ?)",
        [migration.hash, migration.createdAt]
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}

function runDrizzleMigrations() {
  const drizzleApiPath = require.resolve("drizzle-kit/api");
  const drizzleBin = path.join(path.dirname(drizzleApiPath), "bin.cjs");
  const result = spawnSync(process.execPath, [drizzleBin, "migrate"], {
    cwd: path.resolve(__dirname, ".."),
    env: process.env,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
  }
}

async function migrate() {
  const connection = await mysql.createConnection(databaseConnectionUrl());
  let connectionClosed = false;
  try {
    const tables = await getTableNames(connection);
    const hasExistingSchema = managedTables.some((table) => tables.has(table));

    if (!hasExistingSchema) {
      await connection.end();
      connectionClosed = true;
      runDrizzleMigrations();
      return;
    }

    if (!tables.has("__drizzle_migrations")) {
      await connection.execute(
        `CREATE TABLE \`__drizzle_migrations\` (
          \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
          \`hash\` text NOT NULL,
          \`created_at\` bigint DEFAULT NULL,
          PRIMARY KEY (\`id\`)
        )`
      );
    }

    const [existingMigrations] = await connection.execute(
      "SELECT `created_at` FROM `__drizzle_migrations` ORDER BY `created_at` DESC LIMIT 1"
    );
    if (existingMigrations.length > 0) {
      await connection.end();
      connectionClosed = true;
      runDrizzleMigrations();
      return;
    }

    const legacySchemaExists = tables.has("users");
    const allAppTablesExist = managedTables.every((table) => tables.has(table));
    if (!legacySchemaExists || (!allAppTablesExist && managedTables.some((table) => table !== "users" && tables.has(table)))) {
      throw new Error(
        "The database contains a partial schema with no migration history. No changes were made. Back up the database, then complete or restore the schema before retrying."
      );
    }

    const expectedTables = allAppTablesExist ? managedTables : ["users"];
    if (!(await schemaMatches(connection, expectedTables))) {
      throw new Error(
        "The existing database does not match a known migration state. No changes were made. Check DB_HOST, DB_NAME, DB_USER, and DB_PASSWORD, or restore a database backup."
      );
    }

    if (!allAppTablesExist && migrationJournal.entries.length < 2) {
      throw new Error("A follow-up schema migration is missing from backend/drizzle.");
    }

    const migrationsToRecord = allAppTablesExist
      ? migrationData()
      : migrationData().slice(0, 1);
    await recordExistingSchema(connection, migrationsToRecord);
    await connection.end();
    connectionClosed = true;

    console.log(
      allAppTablesExist
        ? "Verified the existing application schema and synchronized its Drizzle migration history."
        : "Verified the existing users table; applying the remaining database migrations."
    );
    runDrizzleMigrations();
  } finally {
    if (!connectionClosed) {
      await connection.end();
    }
  }
}

migrate().catch((error) => {
  console.error("[DB MIGRATION ERROR]", error.message);
  process.exitCode = 1;
});
