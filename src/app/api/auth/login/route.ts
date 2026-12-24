import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { createToken, setAuthCookie } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 },
      );
    }

    const { email, password } = parsed.data;

    const user = await prisma.users.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
      },
    });

    if (!user) {
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }

    const token = createToken(user.id);
    await setAuthCookie(token);

    return NextResponse.json({ message: "Logged in successfully" });
  } catch (error) {
    console.error("Login Error: ", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
