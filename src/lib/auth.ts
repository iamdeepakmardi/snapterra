import jwt from "jsonwebtoken";
import { headers, cookies } from "next/headers";
import { isProduction } from "@/lib/env";
import prisma from "@/lib/prisma";
import { auth as neonAuth } from "@/lib/auth/server";

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (typeof secret !== "string") {
    console.log("JWT_SECRET is not a string! Type:", typeof secret, "Value:", secret);
  }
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
    const userId = verifyToken(token);
    if (userId) return userId;
  }

  // Fallback to Authorization header (for API/Mobile requests)
  const headersList = await headers();
  const authHeader = headersList.get("authorization");
  const bearerToken = authHeader?.split(" ")[1];

  if (bearerToken) {
    const userId = verifyToken(bearerToken);
    if (userId) return userId;
  }

  // Fallback to Neon Auth session
  try {
    console.log("Attempting to get Neon Auth session...");
    const sessionRes = await neonAuth.getSession();
    console.log("Neon Auth session response received");
    const session = sessionRes?.data;
    if (session?.user?.email) {
      const email = session.user.email.toLowerCase();
      console.log("Neon Auth session user email:", email);
      let user = await prisma.users.findUnique({
        where: { email },
        select: { id: true },
      });

      if (!user) {
        console.log("Creating new user from Neon Auth session...");
        user = await prisma.users.create({
          data: {
            email,
            password: "",
            is_pro: false,
          },
          select: { id: true },
        });
      }
      return user.id;
    }
  } catch (err) {
    console.error("Error in getUserIdFromRequest with Neon Auth session:", err);
    if (err instanceof Error) {
      console.error(err.stack);
    }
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
