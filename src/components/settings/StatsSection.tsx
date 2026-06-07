"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";
import { LayoutGrid, Link2, Camera } from "lucide-react";
import { useUserQuery } from "@/hooks/useUser";

interface StatsData {
  tasks: Array<{ status: string; count: number }>;
  linksCount: number;
  screenshotsCount: number;
  activity: Array<{
    type: "link" | "screenshot";
    title: string;
    created_at: string;
    description: string;
  }>;
}

export function StatsSection() {
  const { data: user, isLoading: userLoading } = useUserQuery();
  const isPro = !!user?.is_pro;

  const { data, isLoading: statsLoading } = useQuery<StatsData>({
    queryKey: ["stats"],
    queryFn: async () => {
      const { data } = await api.get("/stats");
      return data;
    },
    enabled: isPro,
  });

  const isLoading = userLoading || (isPro && statsLoading);

  // If user loaded and is not Pro, show premium locked state
  if (!userLoading && !isPro && user) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <LayoutGrid size={18} className="text-[#f06548]" />
          <h2 className="text-xl font-bold text-black tracking-tight">
            Library Overview
          </h2>
        </div>
        <div className="relative overflow-hidden bg-white p-8 rounded-2xl border border-zinc-100 shadow-sm text-center space-y-4 min-h-[200px] flex flex-col justify-center items-center">
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-6">
            <div className="p-4 bg-zinc-50 rounded-full border border-zinc-100 mb-2">
              <LayoutGrid size={24} className="text-zinc-400" />
            </div>
            <h3 className="text-lg font-bold text-black">
              Unlock Library Statistics
            </h3>
            <p className="text-zinc-500 text-xs max-w-sm mt-1 leading-relaxed">
              Get visual insights of your saved links, tasks, screenshots count
              and chronological recent activity updates by upgrading to Pro.
            </p>
          </div>
          {/* Faked blurred content underneath */}
          <div className="grid grid-cols-3 gap-4 opacity-10 select-none pointer-events-none w-full">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-zinc-50 p-4 rounded-xl border border-zinc-100"
              >
                <div className="h-3 w-16 bg-zinc-200 rounded" />
                <div className="h-8 w-10 bg-zinc-200 rounded mt-2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const activeTasksCount = data?.tasks
    ? data.tasks
        .filter((t) => t.status !== "done")
        .reduce((sum, current) => sum + current.count, 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <LayoutGrid size={18} className="text-[#f06548]" />
        <h2 className="text-xl font-bold text-black tracking-tight">
          Library Overview
        </h2>
      </div>
      <div className="bg-white p-8 rounded-2xl border border-zinc-100 shadow-sm space-y-8 hover:shadow-md transition-shadow">
        <div>
          <p className="text-sm text-zinc-500 mt-1">
            A quick glance at your content and recent activity.
          </p>
        </div>

        {/* Stats cards (Links count, Screenshots count, and Active Tasks count) */}
        {isLoading ? (
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 animate-pulse"
              >
                <div className="h-3 w-16 bg-zinc-200 rounded" />
                <div className="h-8 w-10 bg-zinc-200 rounded mt-2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {/* Card 1: Screenshots Count */}
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 hover:bg-zinc-100/50 transition-colors">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                Screenshots
              </p>
              <p className="text-2xl font-extrabold text-black mt-1">
                {data?.screenshotsCount ?? 0}
              </p>
            </div>

            {/* Card 2: Links Count */}
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 hover:bg-zinc-100/50 transition-colors">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                Links
              </p>
              <p className="text-2xl font-extrabold text-black mt-1">
                {data?.linksCount ?? 0}
              </p>
            </div>

            {/* Card 3: Tasks Count */}
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 hover:bg-zinc-100/50 transition-colors">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                Tasks
              </p>
              <p className="text-2xl font-extrabold text-black mt-1">
                {activeTasksCount}
              </p>
            </div>
          </div>
        )}

        {/* Recent activity list */}
        <div className="space-y-4 pt-4 border-t border-zinc-100">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
            Recent Activity
          </h3>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 py-3 animate-pulse"
                >
                  <div className="w-8 h-8 rounded-lg bg-zinc-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 bg-zinc-200 rounded" />
                    <div className="h-3.5 w-1/2 bg-zinc-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : data?.activity && data.activity.length > 0 ? (
            <div className="divide-y divide-zinc-100">
              {data.activity.map((activity, index) => {
                const isLink = activity.type === "link";
                const Icon = isLink ? Link2 : Camera;
                const formattedDate = new Date(
                  activity.created_at,
                ).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={index}
                    className="flex items-start gap-4 py-4 first:pt-0 last:pb-0 group"
                  >
                    <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100 text-zinc-400 group-hover:text-[#f06548] group-hover:bg-red-50 group-hover:border-red-100 transition-colors">
                      <Icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                          {activity.type}
                        </span>
                        <span className="text-xs text-zinc-300">•</span>
                        <span className="text-xs text-zinc-400 font-medium">
                          {formattedDate}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-black truncate mt-0.5">
                        {activity.title ||
                          (isLink ? "Untitled Link" : "Untitled Screenshot")}
                      </h4>
                      <p className="text-xs text-zinc-500 font-medium truncate mt-0.5 max-w-xl">
                        {activity.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 bg-zinc-50 rounded-xl border border-zinc-100/50">
              <p className="text-sm text-zinc-400 font-medium">
                No recent activity found.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
