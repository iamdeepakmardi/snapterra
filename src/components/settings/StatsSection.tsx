"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";
import { LayoutGrid } from "lucide-react";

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
  const { data } = useQuery<StatsData>({
    queryKey: ["stats"],
    queryFn: async () => {
      const { data } = await api.get("/stats");
      return data;
    },
  });
  console.log(data);

  // TODO: add loading state (global loading will be better for this)

  const activeTasksCount = data?.tasks
    .filter((t) => t.status !== "done")
    .reduce((sum, current) => sum + current.count, 0);
  // console.log("activeTasksCount: ", activeTasksCount);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <LayoutGrid size={18} className="text-[#f06548]" />
        <h2 className="text-xl font-bold text-black tracking-tight">
          Library Overview
        </h2>
      </div>
      <div className="bg-white p-8 rounded-2xl border border-zinc-100 shadow-sm space-y-6 hover:shadow-md transition-shadow">
        <div>
          <p className="text-sm text-zinc-500 mt-1">
            A quick glance at your content and recent activity.
          </p>
        </div>

        {/* TODO: Add stats cards (Links count, Screenshots count, and Active Tasks count) */}
        <div className="grid grid-cols-3 gap-4">
          {/* Card 1: Screenshots Count */}
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              Screenshots
            </p>
            <p className="text-2xl font-extrabold text-black mt-1">
              {data?.screenshotsCount}
            </p>
          </div>

          {/* Card 2: Links Count */}
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              Links
            </p>
            <p className="text-2xl font-extrabold text-black mt-1">
              {data?.linksCount}
            </p>
          </div>

          {/* Card 3: Tasks Count */}
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              Tasks
            </p>
            <p className="text-2xl font-extrabold text-black mt-1">
              {activeTasksCount}
            </p>
          </div>
        </div>

        {/* TODO: Add recent activity list */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
            Recent Activity
          </h3>

          {/* 
          
          Loop through activity list 
          TODO: fix design or remove it completly
          */}
          <div className="text-sm text-zinc-500 italic">
            {data?.activity.map((activity) => (
              <div
                key={activity.created_at}
                className="flex items-center gap-2"
              >
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {activity.type}
                </p>
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {activity.title}
                </p>
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {activity.description}
                </p>
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {activity.created_at}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
