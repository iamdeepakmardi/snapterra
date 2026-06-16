"use client";

import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function Pricing() {
  return (
    <section
      id="pricing"
      className="py-32 bg-white relative border-t border-zinc-100"
    >
      <div className="absolute inset-0 bg-[#f06548]/5 mask-[radial-gradient(ellipse_at_center,transparent_20%,#000)]" />

      <div className="max-w-7xl mx-auto px-6 relative z-10 space-y-16 text-center">
        <div className="space-y-4">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-[#f06548] text-sm font-semibold tracking-tight"
          >
            Pricing & Value
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold tracking-tight text-black"
          >
            Simple and Feasible Pricing
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-zinc-500 max-w-xl mx-auto"
          >
            Snapterra offers a premium experience for power users through its
            monthly Pro Plan. No hidden fees, just pure productivity.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto text-left">
          {/* Free Plan */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-1 rounded-[2.5rem] bg-zinc-100 border border-zinc-200"
          >
            <div className="bg-white rounded-[2.3rem] p-10 space-y-8 h-full flex flex-col justify-between">
              <div className="space-y-6">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-black">Free Plan</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed">
                    Organize your links and keep your focus board running.
                  </p>
                </div>

                <div className="flex items-baseline gap-1 pt-2">
                  <span className="text-6xl font-bold text-black">$0</span>
                  <span className="text-zinc-500 font-medium">/month</span>
                </div>

                <ul className="space-y-4 pt-6 border-t border-zinc-100">
                  {[
                    "Unlimited Links",
                    "Task Board (Tasks)",
                    "AI-Powered Link Autofill",
                    "AI-Powered Task Refinement",
                    "Basic Dashboard Stats",
                    "No Credit Card Required",
                  ].map((feature, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 text-zinc-700 text-sm"
                    >
                      <div className="shrink-0 text-zinc-400">
                        <CheckCircle2 size={16} />
                      </div>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/signup"
                className="block w-full py-4 mt-8 bg-zinc-100 text-black text-center font-bold rounded-2xl hover:bg-zinc-200 transition-all active:scale-[0.98]"
              >
                Sign Up Free
              </Link>
            </div>
          </motion.div>

          {/* Pro Plan */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative group p-1 rounded-[2.5rem] bg-linear-to-b from-[#f06548] to-[#f06548]/50 shadow-2xl shadow-[#f06548]/20"
          >
            <div className="bg-white rounded-[2.3rem] p-10 space-y-8 h-full flex flex-col justify-between">
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-bold text-black">
                      Pro Monthly
                    </h3>
                    <span className="px-3 py-1 rounded-full bg-[#f06548]/10 text-[#f06548] text-[10px] font-bold uppercase tracking-widest">
                      Popular
                    </span>
                  </div>
                  <p className="text-zinc-500 text-sm leading-relaxed">
                    Unlocks screenshot uploads with massive storage capacity.
                  </p>
                </div>

                <div className="flex items-baseline gap-1 pt-2">
                  <span className="text-6xl font-bold text-black">$6.9</span>
                  <span className="text-zinc-500 font-medium">/month</span>
                </div>

                <ul className="space-y-4 pt-6 border-t border-zinc-100">
                  {[
                    "10GB Premium Storage",
                    "Unlimited Screenshot Uploads",
                    "AI Screenshot Tagging & Title suggestions",
                    "Everything in Free Plan",
                    "Infinite Scroll Gallery",
                    "Full-Screen Image Previews",
                    "Priority Email Support",
                  ].map((feature, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 text-zinc-700 text-sm"
                    >
                      <div className="shrink-0 text-[#f06548]">
                        <CheckCircle2 size={16} />
                      </div>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/signup"
                className="block w-full py-4 mt-8 bg-[#212529] text-white text-center font-bold rounded-2xl hover:bg-black transition-all active:scale-[0.98] shadow-lg shadow-[#212529]/20"
              >
                Go Pro Now
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
