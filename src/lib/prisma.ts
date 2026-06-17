import { PrismaClient } from "@prisma/client";
import { isProduction } from "@/lib/env";
import "../../trace-buffer.js";

let prismaInstance: PrismaClient | null = null;

const getPrismaInstance = (): PrismaClient => {
  if (prismaInstance) return prismaInstance;

  const globalWithPrisma = globalThis as typeof globalThis & {
    prismaGlobal?: PrismaClient;
  };

  if (!isProduction && globalWithPrisma.prismaGlobal) {
    prismaInstance = globalWithPrisma.prismaGlobal;
    return prismaInstance;
  }

  prismaInstance = new PrismaClient({
    log: isProduction ? ["error"] : ["query", "error", "warn"],
  });

  if (!isProduction) {
    globalWithPrisma.prismaGlobal = prismaInstance;
  }

  return prismaInstance;
};

// Export a Proxy that forwards all properties to the lazily initialized PrismaClient
const prisma = new Proxy({} as PrismaClient, {
  get(target, prop, receiver) {
    const instance = getPrismaInstance();
    const value = Reflect.get(instance, prop, receiver);
    if (typeof value === "function") {
      return value.bind(instance);
    }
    return value;
  },
});

export default prisma;
