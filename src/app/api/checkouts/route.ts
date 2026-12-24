import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth";
import DodoPayments from "dodopayments";
import { dodoEnvironment } from "@/lib/env";

function getSafeReturnUrl(redirectUrl: unknown, origin: string): string {
  const fallback = `${origin}/tasks`;
  if (typeof redirectUrl !== "string" || !redirectUrl.trim()) {
    return fallback;
  }

  try {
    const parsed = new URL(redirectUrl, origin);
    if (parsed.origin !== origin) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserIdFromRequest();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const productId = body?.productId;
    const redirectUrl = body?.redirectUrl;

    if (typeof productId !== "string" || !productId.trim()) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    const allowedProductId = process.env.NEXT_PUBLIC_DODO_PRODUCT_ID;
    if (allowedProductId && productId !== allowedProductId) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const apiKey = process.env.DODO_PAYMENTS_API_KEY;
    if (!apiKey) {
      console.error("DODO_PAYMENTS_API_KEY is not configured");
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const dodo = new DodoPayments({
      bearerToken: apiKey,
      environment: dodoEnvironment,
    });

    const origin = new URL(request.url).origin;
    const session = await dodo.checkoutSessions.create({
      product_cart: [{ product_id: productId.trim(), quantity: 1 }],
      metadata: { client_reference_id: userId.toString() },
      return_url: getSafeReturnUrl(redirectUrl, origin),
    });

    return NextResponse.json({ checkout_url: session.checkout_url });
  } catch (error: unknown) {
    console.error("Checkout Session Route Error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
