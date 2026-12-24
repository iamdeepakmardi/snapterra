import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { createToken, setAuthCookie } from "@/lib/auth";

const signupSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email and password are required" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    // 1. Check if user already exists
    const existingUser = await prisma.users.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
      },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Create user
    const newUser = await prisma.users.create({
      data: {
        email,
        password: hashedPassword,
      },
      select: { id: true },
    });

    const userId = newUser.id;

    // 4. Create session
    const token = createToken(userId);
    await setAuthCookie(token);

    return NextResponse.json({ message: "User created successfully", userId, redirectTo: "/upgrade" }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }
    console.error("Signup Error:", error);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
