"use client";

import { useUserQuery, useLogoutMutation } from "@/hooks/useUser";
import { Loader2, Check, Zap, LogOut } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import api from "@/lib/axios";

export default function UpgradePage() {
  const { isLoading: userLoading } = useUserQuery();
  const logoutMutation = useLogoutMutation();
  const [upgrading, setUpgrading] = useState(false);
  const [error, setError] = useState("");

  const handleUpgrade = async () => {
    setUpgrading(true);
    setError("");
    try {
      const productId = process.env.NEXT_PUBLIC_DODO_PRODUCT_ID;
      const { data } = await api.post("/checkouts", {
        productId,
        redirectUrl: window.location.origin + "/tasks",
      });

      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err: unknown) {
      console.error("Upgrade error:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to initiate checkout. Please try again.";
      setError(errorMessage);
      setUpgrading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <Link
            href="/screenshots"
            className="text-sm font-semibold text-zinc-500 hover:text-black transition-colors flex items-center gap-1 bg-white px-4 py-2 rounded-xl border border-zinc-200 shadow-sm hover:shadow-md active:scale-95"
          >
            ← Go to Dashboard (Free Version)
          </Link>
          <button
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-black transition-colors bg-white px-4 py-2 rounded-xl border border-zinc-200 shadow-sm hover:shadow-md active:scale-95 disabled:opacity-50"
          >
            <LogOut size={16} />
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </button>
        </div>

        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold text-black tracking-tight mb-4">
            Level Up Your Workflow
          </h1>
          <p className="text-zinc-500 text-lg">
            Get 10GB of premium storage and unlimited features with Snapterra
            Pro.
          </p>
        </div>

        {error && (
          <div className="max-w-md mx-auto mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl">
            {error}
          </div>
        )}

        <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl border border-zinc-200 overflow-hidden transition-all hover:shadow-2xl">
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-bold text-black">Pro Plan</h3>
                <p className="text-zinc-500 text-sm">
                  Everything you need to scale
                </p>
              </div>
              <div className="bg-black text-white p-3 rounded-2xl shadow-lg shadow-zinc-200">
                <Zap className="w-6 h-6 fill-current" />
              </div>
            </div>

            <div className="mb-8">
              <span className="text-5xl font-bold text-black">$6.9</span>
              <span className="text-zinc-500 ml-2">/month</span>
            </div>

            <ul className="space-y-4 mb-10">
              {[
                "10GB High-Performance Storage",
                "Unlimited Screenshots & Links",
                "Priority Task Management",
                "Custom Tags & Organization",
                "Priority Email Support",
              ].map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-3 text-zinc-600 text-sm font-medium"
                >
                  <div className="bg-green-100 p-1 rounded-full">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>

            <button
              onClick={handleUpgrade}
              disabled={upgrading}
              className="w-full py-4 bg-black text-white text-center rounded-2xl font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-300 hover:shadow-zinc-400 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {upgrading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Preparing Checkout...
                </>
              ) : (
                "Subscribe for $6.9/mo"
              )}
            </button>

            <p className="text-center text-zinc-400 text-xs mt-6">
              Secure payment via Dodo Payments.
              <br />
              Cancel anytime with one click.
            </p>
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-zinc-400 text-sm">
            Already paid? Wait a few seconds or{" "}
            <button
              onClick={() => window.location.reload()}
              className="text-black font-semibold hover:underline"
            >
              refresh the page
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
