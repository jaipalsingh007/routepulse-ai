"use client";

import dynamic from "next/dynamic";
import type { RouteMapClientProps } from "./RouteMapClient";

export const RouteMap = dynamic<RouteMapClientProps>(
  () => import("./RouteMapClient"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[430px] rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-center text-sm text-slate-400">
        Loading Bengaluru Arterial Map &amp; A* Network...
      </div>
    ),
  }
);
