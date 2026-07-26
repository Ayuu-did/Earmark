"use client";

import ActivityFeed from "@/components/ActivityFeed";
import { Activity } from "lucide-react";

export default function ActivityPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Activity Feed</h1>
        <p className="mt-2 text-slate-400">
          Real-time events from all Earmark purses on the network.
        </p>
      </div>

      <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Activity className="h-4 w-4 text-emerald-400" />
          Live Event Stream
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        </div>
        <div className="mt-4">
          <ActivityFeed />
        </div>
      </div>
    </div>
  );
}
