import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { db as prisma } from "~/server/db";

export const userRouter = createTRPCRouter({
  signup: publicProcedure
    .input(
      z.object({ username: z.string().min(3), password: z.string().min(3) }),
    )
    .mutation(async ({ input }) => {
      const user = await prisma.user.create({ data: input });
      return { id: user.id, username: user.username };
    }),

  signin: publicProcedure
    .input(z.object({ username: z.string(), password: z.string() }))
    .mutation(async ({ input }) => {
      const user = await prisma.user.findUnique({
        where: { username: input.username },
      });
      if (!user || user.password !== input.password)
        throw new Error("Invalid credentials");
      return { id: user.id, username: user.username };
    }),

  hello: publicProcedure
    .input(z.object({ username: z.string() }))
    .query(async ({ input }) => {
      const user = await prisma.user.findUnique({
        where: { username: input.username },
      });
      if (!user) throw new Error("User not found");
      return { greeting: `Hello ${user.username}` };
    }),
});
