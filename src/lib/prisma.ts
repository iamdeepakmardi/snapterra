import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { isProduction } from "@/lib/env";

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

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined in process.env");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  prismaInstance = new PrismaClient({ adapter });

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
