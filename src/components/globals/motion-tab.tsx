"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type TabItem = { id: string; label: string };

export function MotionTab({
  tabs,
  activeTab,
  setActiveTab,
}: {
  tabs: TabItem[];
  activeTab: string;
  setActiveTab: (tabId: string) => void;
}) {
  return (
    <div role="tablist" className="glass flex w-fit gap-1 rounded-xl p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={activeTab === tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            "relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
            activeTab === tab.id
              ? "text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {activeTab === tab.id && (
            <motion.span
              layoutId="motion-tab"
              className="absolute inset-0 -z-0 rounded-lg bg-primary shadow-[0_4px_20px_-4px_hsl(var(--aurora-violet)/0.8)]"
              transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
            />
          )}
          <span className="relative">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
