import { Database, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { User } from "@/hooks/useUser";

interface StorageSectionProps {
  user: User | undefined;
  storagePercent: number;
  storageUsed: number;
  storageLimit: number;
  formatSize: (bytes: number) => string;
}

export function StorageSection({
  user,
  storagePercent,
  storageUsed,
  storageLimit,
  formatSize,
}: StorageSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Database size={18} className="text-[#f06548]" />
        <h2 className="text-xl font-bold text-black tracking-tight">
          Storage Usage
        </h2>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-zinc-100 shadow-sm space-y-6 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-4xl font-black text-black tracking-tighter">
              {storagePercent}% used
            </p>
            <p className="text-sm text-zinc-500 font-medium">
              {formatSize(storageUsed)} of {formatSize(storageLimit)}{" "}
              utilized
            </p>
          </div>
          {!user?.is_pro && (
            <Link
              href="/upgrade"
              className="text-xs font-black text-[#f06548] hover:underline"
            >
              Increase Limit
            </Link>
          )}
        </div>

        <div className="h-4 w-full bg-zinc-50 rounded-full overflow-hidden border border-zinc-100 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${
              storagePercent > 90
                ? "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)]"
                : "bg-[#f06548]"
            }`}
            style={{ width: `${storagePercent}%` }}
          />
        </div>

        <div className="flex items-start gap-4 p-5 bg-zinc-50/50 rounded-xl border border-zinc-100">
          <ShieldCheck
            size={20}
            className="text-[#f06548] mt-0.5 shrink-0"
          />
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-black uppercase tracking-widest">
              Storage Policy
            </p>
            <p className="text-xs leading-relaxed text-zinc-500 font-medium">
              {user?.is_pro
                ? "As a Pro member, you have a generous 10GB limit. Screenshots are optimized for fast delivery across your devices."
                : "You are currently on the Free plan with a 100MB limit. Upgrade to Pro for 10GB and instant search."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
