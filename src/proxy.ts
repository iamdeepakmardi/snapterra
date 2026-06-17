import { auth } from "@/lib/auth/server";

export default auth.middleware({
  // Redirects unauthenticated users to the login page
  loginUrl: "/login",
});

export const config = {
  matcher: [
    "/screenshots/:path*",
    "/tasks/:path*",
    "/links/:path*",
    "/settings/:path*",
    "/upgrade/:path*",
  ],
};
