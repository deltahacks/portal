import type { Prisma } from "@prisma/client";

export async function getCurrentScanYear(
  prisma: Prisma.TransactionClient,
): Promise<string> {
  const config = await prisma.config.findUnique({ where: { name: "dhYear" } });
  return config?.value || "DH13";
}
