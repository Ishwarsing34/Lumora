"use client";

import { Favicon } from "@/components/globals/favicon";
import type { DashboardData } from "@/use-cases/dashboard";
import { countryLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  FileText,
  Gauge,
  Laptop,
  Link2,
  MapPinned,
  Monitor,
  MousePointerClick,
  Settings2,
  ShieldCheck,
  Smartphone,
  Tablet,
  Target,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BreakdownCard } from "./breakdown";
import { HealthPanel } from "./health";
import {
  EventsPanel,
  GoalsPanel,
  InteractionsPanel,
  PerformancePanel,
  ScrollFunnel,
} from "./insights";
import { KpiStrip, type MetricKey } from "./kpi-strip";
import { LiveBadge, LiveCard, useLiveVisitors } from "./live-card";
import { RangePicker } from "./range-picker";
import { ExportPanel, InstallPanel, SharePanel } from "./setup";
import { EmptyState, Panel } from "./shared";
import { TrafficChart } from "./traffic-chart";
import { WorldMap } from "./world-map";

type Mode = "owner" | "shared";

const TABS: { id: string; label: string; icon: ReactNode; owner?: boolean }[] =
  [
    { id: "overview", label: "Overview", icon: <BarChart3 /> },
    { id: "goals", label: "Events & Goals", icon: <Target /> },
    { id: "engagement", label: "Engagement", icon: <MousePointerClick /> },
    { id: "performance", label: "Performance", icon: <Gauge /> },
    { id: "health", label: "Site health", icon: <ShieldCheck />, owner: true },
    { id: "setup", label: "Setup & sharing", icon: <Settings2 />, owner: true },
  ];

const DEVICE_ICON: Record<string, ReactNode> = {
  DESKTOP: <Monitor className="size-3.5" />,
  MOBILE: <Smartphone className="size-3.5" />,
  TABLET: <Tablet className="size-3.5" />,
};

const sourceKey = (k: string) =>
  k === "direct" ? (
    <span className="flex items-center gap-2">
      <Link2 className="size-3.5 text-muted-foreground" /> Direct / none
    </span>
  ) : (
    <span className="flex items-center gap-2">
      <Favicon domain={k} size={14} className="rounded-sm" />
      {k}
    </span>
  );

export function Dashboard({
  data,
  mode,
  shareToken,
}: {
  data: DashboardData;
  mode: Mode;
  shareToken?: string | null;
}) {
  const params = useSearchParams();
  const tabs = TABS.filter((t) => !t.owner || mode === "owner");
  const initialTab = tabs.some((t) => t.id === params.get("tab"))
    ? params.get("tab")!
    : "overview";
  const [tab, setTab] = useState(initialTab);
  const [metric, setMetric] = useState<MetricKey>("visitors");
  const live = useLiveVisitors(data.project.id, data.live, shareToken);

  // keep ?tab= in the URL without a server round-trip
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (tab === "overview") sp.delete("tab");
    else sp.set("tab", tab);
    const qs = sp.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}`,
    );
  }, [tab]);

  const query = new URLSearchParams(
    Object.entries({
      range: params.get("range"),
      from: params.get("from"),
      to: params.get("to"),
    }).filter((e): e is [string, string] => !!e[1]),
  ).toString();

  const b = data.breakdowns;
  const s = data.summary.current;

  return (
    <div className="flex flex-col gap-5">
      {/* header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Favicon
              domain={data.project.domain}
              size={28}
              className="rounded-md"
            />
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {data.project.name}
            </h1>
            <LiveBadge count={live.visitors} />
          </div>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <a
              href={`https://${data.project.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-aurora-aqua hover:underline"
            >
              {data.project.domain}
            </a>
            <span aria-hidden>·</span>
            <span>{data.range.label}</span>
          </p>
        </div>
        <RangePicker current={data.range.preset} />
      </div>

      {/* tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-border/60 px-1"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="dashboard-panel"
            onClick={() => setTab(t.id)}
            className={cn(
              "relative flex shrink-0 items-center gap-1.5 px-3 pb-2.5 pt-1 text-sm transition-colors [&_svg]:size-4",
              tab === t.id
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.icon}
            {t.label}
            {tab === t.id && (
              <motion.span
                layoutId="dash-tab"
                className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-aurora-violet via-aurora-aqua to-aurora-coral"
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          role="tabpanel"
          id="dashboard-panel"
          aria-labelledby={`tab-${tab}`}
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-4"
        >
          {tab === "overview" && (
            <>
              {!data.hasData && mode === "owner" && (
                <Panel hue="amber">
                  <EmptyState
                    icon={<Activity />}
                    title="Waiting for the first visitor…"
                    hint="Install the tracking script from the Setup tab — data appears here in real time."
                  />
                </Panel>
              )}
              <KpiStrip
                summary={data.summary}
                metric={metric}
                onMetric={setMetric}
              />
              <div className="grid gap-4 xl:grid-cols-4">
                <Panel
                  hue={metric === "visitors" ? "aqua" : "violet"}
                  className="xl:col-span-3"
                  title="Traffic"
                  icon={<Activity />}
                >
                  <TrafficChart
                    series={data.series}
                    metric={metric}
                    granularity={data.range.granularity}
                  />
                </Panel>
                <LiveCard live={live} />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <BreakdownCard
                  title="Top pages"
                  icon={<FileText />}
                  hue="violet"
                  tabs={[
                    {
                      id: "pv",
                      label: "Pages",
                      rows: b.pages,
                      metric: "pageviews",
                    },
                    {
                      id: "uv",
                      label: "By visitors",
                      rows: [...b.pages].sort(
                        (x, y) => y.visitors - x.visitors,
                      ),
                    },
                  ]}
                />
                <BreakdownCard
                  title="Acquisition"
                  icon={<Link2 />}
                  hue="aqua"
                  tabs={[
                    {
                      id: "src",
                      label: "Sources",
                      rows: b.sources,
                      renderKey: sourceKey,
                    },
                    { id: "cmp", label: "Campaigns", rows: b.campaigns },
                  ]}
                />
              </div>
              <div className="grid gap-4 xl:grid-cols-3">
                <WorldMap
                  shapes={data.worldShapes}
                  countries={b.countries}
                  className="xl:col-span-2"
                />
                <BreakdownCard
                  title="Countries"
                  icon={<MapPinned />}
                  hue="aqua"
                  limit={9}
                  tabs={[
                    {
                      id: "c",
                      label: "Country",
                      rows: b.countries,
                      renderKey: countryLabel,
                    },
                  ]}
                />
              </div>
              <BreakdownCard
                title="Technology"
                icon={<Laptop />}
                hue="amber"
                tabs={[
                  {
                    id: "dev",
                    label: "Devices",
                    rows: b.devices,
                    renderKey: (k) => (
                      <span className="flex items-center gap-2 capitalize">
                        {DEVICE_ICON[k]} {k.toLowerCase()}
                      </span>
                    ),
                  },
                  { id: "os", label: "OS", rows: b.os },
                  { id: "br", label: "Browsers", rows: b.browsers },
                ]}
              />
            </>
          )}

          {tab === "goals" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <GoalsPanel
                goals={data.goals}
                projectId={data.project.id}
                editable={mode === "owner"}
              />
              <EventsPanel events={data.events} />
            </div>
          )}

          {tab === "engagement" && (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  {
                    label: "Bounce rate",
                    value: `${s.bounceRate}%`,
                    cls: "text-aurora-coral",
                  },
                  {
                    label: "Views per visit",
                    value: s.viewsPerSession.toFixed(2),
                    cls: "text-aurora-lime",
                  },
                  {
                    label: "Sessions",
                    value: s.sessions.toLocaleString(),
                    cls: "text-aurora-violet",
                  },
                ].map((k) => (
                  <Panel key={k.label}>
                    <div className="p-5">
                      <p className="text-xs text-muted-foreground">{k.label}</p>
                      <p
                        className={cn(
                          "mt-2 font-mono text-3xl font-semibold tabular",
                          k.cls,
                        )}
                      >
                        {k.value}
                      </p>
                    </div>
                  </Panel>
                ))}
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <ScrollFunnel scroll={data.scroll} sessions={s.sessions} />
                <InteractionsPanel events={data.events} />
              </div>
            </>
          )}

          {tab === "performance" && (
            <PerformancePanel perf={data.performance} />
          )}

          {tab === "health" && mode === "owner" && (
            <HealthPanel
              projectId={data.project.id}
              bounceRate={s.bounceRate}
              pages={b.pages}
              perf={data.performance}
            />
          )}

          {tab === "setup" && mode === "owner" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="lg:col-span-2">
                <InstallPanel
                  projectId={data.project.id}
                  domain={data.project.domain}
                />
              </div>
              <SharePanel
                projectId={data.project.id}
                isPublic={data.project.isPublic}
                shareToken={data.project.shareToken}
              />
              <ExportPanel projectId={data.project.id} query={query} />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {mode === "shared" && (
        <div className="flex justify-end">
          <ExportPanel
            projectId={data.project.id}
            query={query}
            shareToken={shareToken}
          />
        </div>
      )}
    </div>
  );
}
