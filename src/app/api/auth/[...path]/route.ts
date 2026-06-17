import { auth } from "@/lib/auth/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";

export const { GET } = auth.handler();

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const params = await context.params;
    const path = params.path.join("/");

    if (path === "sign-in/email") {
      const clone = request.clone();
      const body = await clone.json().catch(() => ({}));
      const email = typeof body.email === "string" ? body.email.toLowerCase() : undefined;
      const password = typeof body.password === "string" ? body.password : undefined;

      console.log(`Intercepted sign-in/email: email=${email}, hasPassword=${!!password}`);

      if (email && password) {
        // 1. Check if the user exists in legacy public users table
        const legacyUser = await prisma.users.findUnique({
          where: { email },
        });

        if (legacyUser && legacyUser.password) {
          // Verify correct legacy password
          const isMatch = await bcrypt.compare(password, legacyUser.password);
          if (isMatch) {
            // 2. Check if they are already in the neon_auth user table
            const neonUsers = await prisma.$queryRaw<{ id: string }[]>`
              SELECT id FROM "neon_auth"."user" WHERE email = ${email} LIMIT 1
            `.catch(() => []);

            if (!neonUsers || neonUsers.length === 0) {
              console.log(`Migrating legacy user to Neon Auth: ${email}`);
              // 3. Create the user in Neon Auth on-the-fly
              await auth.signUp
                .email({
                  email,
                  password,
                  name: email.split("@")[0],
                })
                .catch((err) => {
                  console.error("Migration signup failed:", err);
                });
            }
          }
        }
      }
    }

    if (path === "set-password") {
      const baseUrl = process.env.NEON_AUTH_BASE_URL;
      if (!baseUrl) {
        return new Response(JSON.stringify({ error: { message: "NEON_AUTH_BASE_URL not configured" } }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }

      const url = new URL("set-password", baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
      const headersList = new Headers();
      const reqHeaders = request.headers;

      const cookie = reqHeaders.get("cookie");
      if (cookie) headersList.set("cookie", cookie);
      const origin = reqHeaders.get("origin");
      if (origin) headersList.set("origin", origin);
      const contentType = reqHeaders.get("content-type");
      if (contentType) headersList.set("content-type", contentType);

      const body = await request.text();
      const response = await fetch(url.toString(), {
        method: "POST",
        headers: headersList,
        body,
      });

      const resHeaders = new Headers();
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie" || key.toLowerCase() === "content-type") {
          resHeaders.append(key, value);
        }
      });

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: resHeaders,
      });
    }
  } catch (err) {
    console.error("Error in auth API proxy interceptor:", err);
  }

  // Forward the request to the standard handler
  const { POST: postHandler } = auth.handler();
  return postHandler(request, context);
}
