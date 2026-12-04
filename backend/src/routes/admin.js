const express = require("express");
const { and, count, eq, gt, lt, ne } = require("drizzle-orm");

const db = require("../db/db");
const {
  lessons,
  registrations,
  rooms,
  subjects,
  teachers,
} = require("../db/schema");
const { requireAdmin, requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth, requireAdmin);

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function parseResourceName(body, maxLength) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  return name && name.length <= maxLength ? { name } : null;
}

function registerNameResource(path, table, label, maxLength = 255) {
  router.get(`/${path}`, async (req, res, next) => {
    try {
      return res.status(200).json(await db.select().from(table).orderBy(table.name));
    } catch (error) {
      return next(error);
    }
  });

  router.post(`/${path}`, async (req, res, next) => {
    const values = parseResourceName(req.body, maxLength);
    if (!values) {
      return res.status(400).json({ error: `A ${label} neve kötelező, legfeljebb ${maxLength} karakter lehet.` });
    }
    try {
      const [result] = await db.insert(table).values(values);
      return res.status(201).json({ id: Number(result.insertId), ...values });
    } catch (error) {
      return next(error);
    }
  });

  router.put(`/${path}/:id`, async (req, res, next) => {
    const id = parseId(req.params.id);
    const values = parseResourceName(req.body, maxLength);
    if (!id || !values) {
      return res.status(400).json({ error: `Érvénytelen ${label}azonosító vagy név.` });
    }
    try {
      const [existing] = await db.select({ id: table.id }).from(table).where(eq(table.id, id));
      if (!existing) {
        return res.status(404).json({ error: `A ${label} nem található.` });
      }
      await db.update(table).set(values).where(eq(table.id, id));
      return res.status(200).json({ id, ...values });
    } catch (error) {
      return next(error);
    }
  });

  router.delete(`/${path}/:id`, async (req, res, next) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: `Érvénytelen ${label}azonosító.` });
    }
    try {
      const result = await db.delete(table).where(eq(table.id, id));
      if (result[0].affectedRows === 0) {
        return res.status(404).json({ error: `A ${label} nem található.` });
      }
      return res.sendStatus(204);
    } catch (error) {
      return next(error);
    }
  });
}

registerNameResource("teachers", teachers, "tanár");
registerNameResource("subjects", subjects, "tantárgy");
registerNameResource("rooms", rooms, "terem", 100);

function parseLesson(body) {
  const teacherId = parseId(body?.teacherId);
  const subjectId = parseId(body?.subjectId);
  const roomId = parseId(body?.roomId);
  const startAt = new Date(body?.startAt);
  const endAt = new Date(body?.endAt);
  const capacity = Number(body?.capacity);

  if (
    !teacherId ||
    !subjectId ||
    !roomId ||
    !body?.startAt ||
    !body?.endAt ||
    Number.isNaN(startAt.getTime()) ||
    Number.isNaN(endAt.getTime()) ||
    endAt <= startAt ||
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    capacity > 10000
  ) {
    return null;
  }

  return { teacherId, subjectId, roomId, startAt, endAt, capacity };
}

async function findRoomConflict(values, excludeId, executor = db) {
  const conditions = [
    eq(lessons.roomId, values.roomId),
    lt(lessons.startAt, values.endAt),
    gt(lessons.endAt, values.startAt),
  ];
  if (excludeId) {
    conditions.push(ne(lessons.id, excludeId));
  }
  const [conflict] = await executor
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(...conditions))
    .limit(1);
  return conflict;
}

async function getLessons() {
  const [rows, counts] = await Promise.all([
    db
      .select({
        id: lessons.id,
        teacherId: lessons.teacherId,
        subjectId: lessons.subjectId,
        roomId: lessons.roomId,
        startAt: lessons.startAt,
        endAt: lessons.endAt,
        capacity: lessons.capacity,
        teacherName: teachers.name,
        subjectName: subjects.name,
        roomName: rooms.name,
      })
      .from(lessons)
      .innerJoin(teachers, eq(lessons.teacherId, teachers.id))
      .innerJoin(subjects, eq(lessons.subjectId, subjects.id))
      .innerJoin(rooms, eq(lessons.roomId, rooms.id))
      .orderBy(lessons.startAt),
    db
      .select({ lessonId: registrations.lessonId, total: count() })
      .from(registrations)
      .groupBy(registrations.lessonId),
  ]);
  const countByLesson = new Map(
    counts.map((entry) => [entry.lessonId, Number(entry.total)])
  );
  return rows.map((lesson) => ({
    ...lesson,
    registeredCount: countByLesson.get(lesson.id) || 0,
  }));
}

router.get("/lessons", async (req, res, next) => {
  try {
    return res.status(200).json(await getLessons());
  } catch (error) {
    return next(error);
  }
});

router.post("/lessons", async (req, res, next) => {
  const values = parseLesson(req.body);
  if (!values) {
    return res.status(400).json({ error: "Ellenőrizd az óra adatait és az időpontokat." });
  }
  try {
    const lessonId = await db.transaction(async (tx) => {
      await tx
        .select({ id: rooms.id })
        .from(rooms)
        .where(eq(rooms.id, values.roomId))
        .for("update");
      if (await findRoomConflict(values, null, tx)) {
        const error = new Error("A teremben ebben az időpontban már van meghirdetett óra.");
        error.statusCode = 409;
        throw error;
      }
      const [result] = await tx.insert(lessons).values(values);
      return Number(result.insertId);
    });
    return res.status(201).json({ id: lessonId, ...values });
  } catch (error) {
    return next(error);
  }
});

router.put("/lessons/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  const values = parseLesson(req.body);
  if (!id || !values) {
    return res.status(400).json({ error: "Érvénytelen óraazonosító vagy óraadat." });
  }
  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: lessons.id })
        .from(lessons)
        .where(eq(lessons.id, id))
        .for("update");
      if (!existing) {
        const error = new Error("Az óra nem található.");
        error.statusCode = 404;
        throw error;
      }
      await tx
        .select({ id: rooms.id })
        .from(rooms)
        .where(eq(rooms.id, values.roomId))
        .for("update");
      if (await findRoomConflict(values, id, tx)) {
        const error = new Error("A teremben ebben az időpontban már van meghirdetett óra.");
        error.statusCode = 409;
        throw error;
      }
      const [registrationCount] = await tx
        .select({ total: count() })
        .from(registrations)
        .where(eq(registrations.lessonId, id));
      if (Number(registrationCount.total) > values.capacity) {
        const error = new Error("A férőhely nem csökkenthető a már meglévő jelentkezések száma alá.");
        error.statusCode = 409;
        throw error;
      }
      await tx.update(lessons).set(values).where(eq(lessons.id, id));
    });
    return res.status(200).json({ id, ...values });
  } catch (error) {
    return next(error);
  }
});

router.delete("/lessons/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Érvénytelen óraazonosító." });
  }
  try {
    const result = await db.delete(lessons).where(eq(lessons.id, id));
    if (result[0].affectedRows === 0) {
      return res.status(404).json({ error: "Az óra nem található." });
    }
    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

router.get("/stats", async (req, res, next) => {
  try {
    const [lessonCount] = await db.select({ total: count() }).from(lessons);
    const [visitorCount] = await db
      .select({ total: count() })
      .from(registrations);
    return res.status(200).json({
      lessons: Number(lessonCount.total),
      registrations: Number(visitorCount.total),
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
