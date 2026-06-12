import jwt from "jsonwebtoken";
import { headers, cookies } from "next/headers";
import { isProduction } from "@/lib/env";
import prisma from "@/lib/prisma";

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined");
  }
  return secret;
};

export const verifyToken = (token: string) => {
  try {
    const decoded = jwt.verify(token, getSecret()) as { id: number };
    return decoded.id;
  } catch {
    return null;
  }
};

export const getUserIdFromRequest = async () => {
  // Check cookie first (for frontend requests)
  const cookieStore = await cookies();
  const token = cookieStore.get("snapterra_token")?.value;

  if (token) {
    return verifyToken(token);
  }

  // Fallback to Authorization header (for API/Mobile requests)
  const headersList = await headers();
  const authHeader = headersList.get("authorization");
  const bearerToken = authHeader?.split(" ")[1];

  if (bearerToken) {
    return verifyToken(bearerToken);
  }

  return null;
};

export const getAuthenticatedUser = async () => {
  const userId = await getUserIdFromRequest();
  if (!userId) return null;

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      is_pro: true,
      subscription_id: true,
      storage_used: true,
    },
  });

  return user || null;
};

export const createToken = (userId: number) => {
  return jwt.sign({ id: userId }, getSecret(), { expiresIn: "30d" });
};

export const setAuthCookie = async (token: string) => {
  const cookieStore = await cookies();
  const headersList = await headers();
  const proto = headersList.get("x-forwarded-proto");
  const referer = headersList.get("referer");
  const isHttps = proto === "https" || referer?.startsWith("https://");

  cookieStore.set("snapterra_token", token, {
    httpOnly: true,
    secure: isProduction || !!isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
};

export const removeAuthCookie = async () => {
  const cookieStore = await cookies();
  cookieStore.delete("snapterra_token");
};
