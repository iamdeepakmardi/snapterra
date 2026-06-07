import { Settings2, XCircle, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { User } from "@/hooks/useUser";

interface SubscriptionSectionProps {
  user: User | undefined;
  onCancel: () => Promise<void>;
}

export function SubscriptionSection({
  user,
  onCancel,
}: SubscriptionSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings2 size={18} className="text-[#f06548]" />
        <h2 className="text-xl font-bold text-black tracking-tight">
          Subscription
        </h2>
      </div>
      <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm flex flex-col justify-between min-h-[160px] hover:shadow-md transition-shadow">
        <div>
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1">
            Current Plan
          </p>
          <div className="flex items-center gap-2">
            <h3 className="text-3xl font-black text-black">
              {user?.is_pro ? "$6.9/mo" : "Free"}
            </h3>
            {user?.is_pro && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                  user?.cancel_at_period_end
                    ? "bg-amber-100 text-amber-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {user?.cancel_at_period_end ? "Cancelling" : "Active"}
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          {user?.is_pro ? (
            !user?.cancel_at_period_end ? (
              <button
                onClick={onCancel}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 border border-red-100 rounded-xl text-red-600 hover:bg-red-100 transition-colors text-sm font-bold"
              >
                <XCircle size={18} />
                Cancel Subscription
              </button>
            ) : (
              <p className="text-xs text-zinc-500 font-medium italic">
                Your subscription will remain active until the end of the
                current billing period.
              </p>
            )
          ) : (
            <Link
              href="/upgrade"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#212529] text-white rounded-xl text-sm font-bold hover:bg-black transition-all shadow-lg active:scale-[0.98]"
            >
              <ArrowUpRight size={16} className="text-[#f06548]" />
              Upgrade to Pro
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
