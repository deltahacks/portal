import { Prisma, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

// CockroachDB transactions are serializable, so a concurrent write that would
// interleave with this one aborts with P2034 instead of saving inconsistent data
export const hardwareTransaction = async <T>(
  prisma: PrismaClient,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: { timeout?: number },
) => {
  try {
    return await prisma.$transaction(fn, options);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Someone else just updated this, please try again",
      });
    }
    throw error;
  }
};
