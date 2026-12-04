const {
  datetime,
  int,
  mysqlEnum,
  mysqlTable,
  timestamp,
  uniqueIndex,
  varchar,
} = require("drizzle-orm/mysql-core");

const users = mysqlTable(
  "users",
  {
    id: int("id").primaryKey().autoincrement(),
    name: varchar("name", { length: 255 }),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }),
    role: mysqlEnum("role", ["visitor", "admin"]).notNull().default("visitor"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    emailUnique: uniqueIndex("users_email_unique").on(table.email),
  })
);

const sessions = mysqlTable(
  "sessions",
  {
    id: int("id").primaryKey().autoincrement(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: datetime("expires_at", { mode: "date" }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    tokenUnique: uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
  })
);

const teachers = mysqlTable("teachers", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
});

const subjects = mysqlTable(
  "subjects",
  {
    id: int("id").primaryKey().autoincrement(),
    name: varchar("name", { length: 255 }).notNull(),
  },
  (table) => ({
    nameUnique: uniqueIndex("subjects_name_unique").on(table.name),
  })
);

const rooms = mysqlTable(
  "rooms",
  {
    id: int("id").primaryKey().autoincrement(),
    name: varchar("name", { length: 100 }).notNull(),
  },
  (table) => ({
    nameUnique: uniqueIndex("rooms_name_unique").on(table.name),
  })
);

const lessons = mysqlTable("lessons", {
  id: int("id").primaryKey().autoincrement(),
  teacherId: int("teacher_id")
    .notNull()
    .references(() => teachers.id, { onDelete: "restrict" }),
  subjectId: int("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "restrict" }),
  roomId: int("room_id")
    .notNull()
    .references(() => rooms.id, { onDelete: "restrict" }),
  startAt: datetime("start_at", { mode: "date" }).notNull(),
  endAt: datetime("end_at", { mode: "date" }).notNull(),
  capacity: int("capacity").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

const registrations = mysqlTable(
  "registrations",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: int("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userLessonUnique: uniqueIndex("registrations_user_lesson_unique").on(
      table.userId,
      table.lessonId
    ),
  })
);

module.exports = { users, sessions, teachers, subjects, rooms, lessons, registrations };
