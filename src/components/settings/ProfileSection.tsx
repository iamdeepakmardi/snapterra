import { User as UserIcon, Mail } from "lucide-react";
import { User } from "@/hooks/useUser";

interface ProfileSectionProps {
  user: User | undefined;
}

export function ProfileSection({ user }: ProfileSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <UserIcon size={18} className="text-[#f06548]" />
        <h2 className="text-xl font-bold text-black tracking-tight">
          Profile
        </h2>
      </div>
      <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm space-y-4 hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-400">
            <UserIcon size={24} />
          </div>
          <div>
            <p className="text-sm font-bold text-black">
              {user?.email?.split("@")[0]}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Mail size={12} />
              {user?.email}
            </div>
          </div>
        </div>
        <div className="pt-4 border-t border-zinc-50">
          <div className="flex items-center justify-between text-sm">
            <span className="text-zinc-500 font-medium">Account Type</span>
            <span
              className={`font-bold ${user?.is_pro ? "text-[#f06548]" : "text-black"}`}
            >
              {user?.is_pro ? "Pro Member" : "Free User"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
