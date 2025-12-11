// src/server/api/routers/officeHour.ts
import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { addMilliseconds } from "date-fns";

export const officeHourRouter = createTRPCRouter({
  // Lookups for dynamic dropdowns
  getCourses: publicProcedure.query(({ ctx }) =>
    ctx.db.course.findMany({ orderBy: { name: "asc" } }),
  ),
  getRooms: publicProcedure.query(({ ctx }) =>
    ctx.db.room.findMany({ orderBy: { name: "asc" } }),
  ),

  // List (simple)
  list: publicProcedure.query(({ ctx }) =>
    ctx.db.officeHour.findMany({
      orderBy: { start: "asc" },
      include: { course: true, room: true },
    }),
  ),

  // Create
  // Create
  create: publicProcedure
    .input(
      z.object({
        start: z.date(),
        end: z.date(),
        courseId: z.string().min(1),
        roomId: z.string().min(1),
        notes: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.end <= input.start) {
        throw new Error("End must be after start");
      }

      return await ctx.db.$transaction(async (tx) => {
        const conflict = await tx.officeHour.findFirst({
          where: {
            roomId: input.roomId,
            start: { lte: input.end },
            end: { gte: input.start },
          },
        });

        if (conflict) {
          throw new Error("Room is already booked during this time");
        }

        return tx.officeHour.create({
          data: {
            start: input.start,
            end: input.end,
            courseId: input.courseId,
            roomId: input.roomId,
            notes: input.notes,
          },
        });
      });
    }),

  // Update
  update: publicProcedure
    .input(
      z.object({
        id: z.string(),
        start: z.date(),
        end: z.date(),
        courseId: z.string().min(1),
        roomId: z.string().min(1),
        notes: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.end <= input.start) {
        throw new Error("End must be after start");
      }
      return ctx.db.officeHour.update({
        where: { id: input.id },
        data: {
          start: input.start,
          end: input.end,
          courseId: input.courseId,
          roomId: input.roomId,
          notes: input.notes,
        },
      });
    }),

  // Delete
  remove: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) =>
      ctx.db.officeHour.delete({ where: { id: input.id } }),
    ),

  // Report: filter by date range / course / room and compute stats
  report: publicProcedure
    .input(
      z.object({
        from: z.date().optional(),
        to: z.date().optional(),
        courseId: z.string().optional(),
        roomId: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const where = {
        start:
          input.from || input.to
            ? {
                gte: input.from ?? undefined,
                lte: input.to
                  ? addMilliseconds(input.to, 24 * 60 * 60 * 1000 - 1)
                  : undefined, // inclusive day
              }
            : undefined,
        courseId: input.courseId ?? undefined,
        roomId: input.roomId ?? undefined,
      } as const;

      const rows = await ctx.db.officeHour.findMany({
        where,
        orderBy: { start: "asc" },
        include: { course: true, room: true },
      });

      const durationsHrs = rows.map(
        (r) => (r.end.getTime() - r.start.getTime()) / 3_600_000,
      );
      const totalSessions = rows.length;
      const avgDuration = totalSessions
        ? durationsHrs.reduce((a, b) => a + b, 0) / totalSessions
        : 0;

      return {
        rows,
        stats: {
          totalSessions,
          avgDurationHours: Number(avgDuration.toFixed(2)),
        },
      };
    }),
});
