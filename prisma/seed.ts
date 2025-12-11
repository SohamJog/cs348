// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  // --- lookup tables ---
  const courses = await Promise.all([
    db.course.upsert({
      where: { name: "CS 180" },
      update: {},
      create: { name: "CS 180" },
    }),
    db.course.upsert({
      where: { name: "CS 240" },
      update: {},
      create: { name: "CS 240" },
    }),
    db.course.upsert({
      where: { name: "CS 381" },
      update: {},
      create: { name: "CS 381" },
    }),
  ]);

  const rooms = await Promise.all([
    db.room.upsert({
      where: { name: "LAW 3102" },
      update: {},
      create: { name: "LAW 3102" },
    }),
    db.room.upsert({
      where: { name: "WALC B066" },
      update: {},
      create: { name: "WALC B066" },
    }),
    db.room.upsert({
      where: { name: "LWSN B155" },
      update: {},
      create: { name: "LWSN B155" },
    }),
  ]);

  // --- optional: a couple of office hours to see data on first load ---
  const c = courses[0];
  const r = rooms[0];

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0, 0);

  await db.officeHour.upsert({
    where: { id: "seed-oh-1" },
    update: {},
    create: {
      id: "seed-oh-1",
      start,
      end,
      notes: "Intro week questions",
      courseId: c.id,
      roomId: r.id,
    },
  });

  console.log("Seeded courses, rooms, and one office hour.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
