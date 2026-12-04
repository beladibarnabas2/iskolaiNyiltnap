const express = require("express");
const { and, count, eq } = require("drizzle-orm");

const db = require("../db/db");
const {
  lessons,
  registrations,
  rooms,
  subjects,
  teachers,
} = require("../db/schema");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const [lessonRows, registrationCounts, myRegistrations] = await Promise.all([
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
      db
        .select({
          lessonId: registrations.lessonId,
          startAt: lessons.startAt,
          endAt: lessons.endAt,
          subjectName: subjects.name,
        })
        .from(registrations)
        .innerJoin(lessons, eq(registrations.lessonId, lessons.id))
        .innerJoin(subjects, eq(lessons.subjectId, subjects.id))
        .where(eq(registrations.userId, req.user.id)),
    ]);

    const countsByLesson = new Map(
      registrationCounts.map((entry) => [entry.lessonId, Number(entry.total)])
    );
    const registeredLessonIds = new Set(myRegistrations.map((entry) => entry.lessonId));
    const overlaps = (lesson, registeredLesson) =>
      new Date(lesson.startAt) < new Date(registeredLesson.endAt) &&
      new Date(lesson.endAt) > new Date(registeredLesson.startAt);
    return res.status(200).json(
      lessonRows.map((lesson) => {
        const conflict = myRegistrations.find(
          (registeredLesson) =>
            registeredLesson.lessonId !== lesson.id &&
            overlaps(lesson, registeredLesson)
        );
        return {
          ...lesson,
          registeredCount: countsByLesson.get(lesson.id) || 0,
          isRegistered: registeredLessonIds.has(lesson.id),
          conflictSubject: conflict?.subjectName || null,
          conflictStartAt: conflict?.startAt || null,
          conflictEndAt: conflict?.endAt || null,
        };
      })
    );
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/register", async (req, res, next) => {
  const lessonId = Number(req.params.id);
  if (!Number.isSafeInteger(lessonId) || lessonId < 1) {
    return res.status(400).json({ error: "Érvénytelen óraazonosító." });
  }

  try {
    await db.transaction(async (tx) => {
      const [lesson] = await tx
        .select({
          id: lessons.id,
          capacity: lessons.capacity,
          startAt: lessons.startAt,
          endAt: lessons.endAt,
        })
        .from(lessons)
        .where(eq(lessons.id, lessonId))
        .for("update");

      if (!lesson) {
        const error = new Error("A kiválasztott óra nem található.");
        error.statusCode = 404;
        throw error;
      }

      const [existing] = await tx
        .select({ id: registrations.id })
        .from(registrations)
        .where(
          and(
            eq(registrations.lessonId, lessonId),
            eq(registrations.userId, req.user.id)
          )
        );
      if (existing) {
        const error = new Error("Erre az órára már jelentkeztél.");
        error.statusCode = 409;
        throw error;
      }

      const myLessons = await tx
        .select({
          startAt: lessons.startAt,
          endAt: lessons.endAt,
          subjectName: subjects.name,
        })
        .from(registrations)
        .innerJoin(lessons, eq(registrations.lessonId, lessons.id))
        .innerJoin(subjects, eq(lessons.subjectId, subjects.id))
        .where(eq(registrations.userId, req.user.id));

      const conflict = myLessons.find(
        (registeredLesson) =>
          new Date(lesson.startAt) < new Date(registeredLesson.endAt) &&
          new Date(lesson.endAt) > new Date(registeredLesson.startAt)
      );
      if (conflict) {
        const start = new Intl.DateTimeFormat("hu-HU", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(conflict.startAt));
        const end = new Intl.DateTimeFormat("hu-HU", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(conflict.endAt));
        const error = new Error(
          `Erre az időpontra nem jelentkezhetsz, mert ekkor már a(z) „${conflict.subjectName}” órára vagy bejelentkezve (${start}–${end}).`
        );
        error.statusCode = 409;
        throw error;
      }

      const [registrationCount] = await tx
        .select({ total: count() })
        .from(registrations)
        .where(eq(registrations.lessonId, lessonId));
      if (Number(registrationCount.total) >= lesson.capacity) {
        const error = new Error("Ez az óra betelt, már nincs szabad hely.");
        error.statusCode = 409;
        throw error;
      }

      await tx.insert(registrations).values({
        lessonId,
        userId: req.user.id,
      });
    });

    return res.status(201).json({ message: "Sikeresen jelentkeztél az órára." });
  } catch (error) {
    if ((error.code || error.cause?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Erre az órára már jelentkeztél." });
    }
    return next(error);
  }
});

router.get("/mine", async (req, res, next) => {
  try {
    const myLessons = await db
      .select({
        registrationId: registrations.id,
        lessonId: lessons.id,
        startAt: lessons.startAt,
        endAt: lessons.endAt,
        teacherName: teachers.name,
        subjectName: subjects.name,
        roomName: rooms.name,
      })
      .from(registrations)
      .innerJoin(lessons, eq(registrations.lessonId, lessons.id))
      .innerJoin(teachers, eq(lessons.teacherId, teachers.id))
      .innerJoin(subjects, eq(lessons.subjectId, subjects.id))
      .innerJoin(rooms, eq(lessons.roomId, rooms.id))
      .where(eq(registrations.userId, req.user.id))
      .orderBy(lessons.startAt);
    return res.status(200).json(myLessons);
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id/register", async (req, res, next) => {
  const lessonId = Number(req.params.id);
  if (!Number.isSafeInteger(lessonId) || lessonId < 1) {
    return res.status(400).json({ error: "Érvénytelen óraazonosító." });
  }

  try {
    const result = await db
      .delete(registrations)
      .where(
        and(
          eq(registrations.lessonId, lessonId),
          eq(registrations.userId, req.user.id)
        )
      );
    if (result[0].affectedRows === 0) {
      return res.status(404).json({ error: "Ehhez az órához nem vagy bejelentkezve." });
    }
    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
