import { readResults, type AgentResult } from "@/lib/evals";
import type { Metadata } from "next";

export const dynamic = "force-static";
export const metadata: Metadata = {
  title: "How good is the agent?",
  description:
    "Lumora's incident agent, scored on 30 simulated incidents with known causes.",
};

const KINDS: Record<string, string> = {
  site_down: "Website down",
  traffic_spike: "High traffic",
  traffic_drop: "Visits stopped",
};
const percent = (n: number, of: number) =>
  of ? `${Math.round((n / of) * 100)}%` : "–";
const nameOf = (r: AgentResult) =>
  r.provider === "practice" ? "Script, no AI" : r.model;
const cell = "border-b border-border px-3 py-3 text-right tabular-nums";
const head = "px-3 py-2 text-right text-sm font-bold align-bottom";

export default function ResultsPage() {
  const { agents, retrieval } = readResults();
  const scored = agents.filter((a) => a.provider !== "practice");
  const search = (by: string) =>
    retrieval?.rows.find((r) => r.search === by && r.split === "test");
  const words = search("words");
  const shipped = search("both");

  return (
    <article className="mx-auto flex w-full max-w-[960px] flex-col gap-14 px-4 py-14 sm:px-8 md:py-20">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold leading-tight md:text-6xl">
          How good is the agent?
        </h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          When a website breaks, Lumora&apos;s AI agent works out why. To
          measure it, we give it 30 simulated incidents where we already know
          the cause, and count how often it&apos;s right.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold md:text-3xl">Finding the cause</h2>
        {scored.length === 0 && (
          <p className="max-w-prose rounded-xl bg-warn/10 px-4 py-3">
            <strong>No AI model has been scored yet.</strong> The row below is a
            simple script that only looks at whether the site loads. It&apos;s
            the score an AI model has to beat to be worth its cost.
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead className="border-b-[1.5px] border-line">
              <tr>
                <th className="py-2 pr-3 text-left align-bottom text-sm font-bold">
                  Model
                </th>
                <th className={head}>Right cause</th>
                <th className={head}>With memory</th>
                <th className={head}>Sure but wrong</th>
                <th className={head}>Passed on a known fix</th>
                <th className={head}>Cost each</th>
                <th className={head}>Typical time</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => {
                const plain = a.withoutMemory;
                const memory = a.withMemory;
                const main = memory ?? plain;
                return (
                  <tr key={`${a.provider}/${a.model}`}>
                    <th
                      scope="row"
                      className="border-b border-border py-3 pr-3 text-left"
                    >
                      {nameOf(a)}
                    </th>
                    <td className={cell}>
                      {plain ? percent(plain.rightCause, plain.incidents) : "–"}
                    </td>
                    <td className={cell}>
                      {memory
                        ? percent(memory.rightCause, memory.incidents)
                        : "–"}
                    </td>
                    <td className={cell}>{main?.confidentlyWrong ?? "–"}</td>
                    <td className={cell}>
                      {memory
                        ? `${memory.knewFix} of ${memory.fixesKnown}`
                        : "–"}
                    </td>
                    <td className={cell}>
                      {main?.costPerIncident
                        ? `$${main.costPerIncident.toFixed(3)}`
                        : "Free"}
                    </td>
                    <td className={cell}>
                      {a.provider === "practice" || !main
                        ? "–"
                        : `${main.medianSeconds.toFixed(0)} s`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {scored[0] && (
          <p className="max-w-prose text-muted-foreground">
            Each incident ran once with memory and once without, so a gap of one
            or two could be chance. Before a report is accepted, a checker
            compares its figures with the data. For {nameOf(scored[0])} it sent
            back{" "}
            {(scored[0].withoutMemory?.falseClaims ?? 0) +
              (scored[0].withMemory?.falseClaims ?? 0)}{" "}
            unsupported statements before an owner would have seen them.
          </p>
        )}
        {agents[0] && <ByKind result={agents[0]} />}
      </section>

      {words && shipped && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold md:text-3xl">
            Remembering the right fix
          </h2>
          <p className="max-w-prose">
            Site owners write down what fixed a problem, and the agent searches
            those notes next time. On questions worded differently from the
            notes, it found the right one{" "}
            <strong className="bg-marker px-1">
              {percent(shipped.rightNoteInTop4, 1)}
            </strong>{" "}
            of the time. Plain word search managed{" "}
            {percent(words.rightNoteInTop4, 1)}.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold md:text-3xl">How we score it</h2>
        <ul className="max-w-prose list-disc space-y-2 pl-5">
          <li>
            The agent, its instructions and its fact checker are the real ones.
            Only the website and its numbers are simulated.
          </li>
          <li>
            Scoring uses fixed rules, not another AI, so every mark can be
            explained.
          </li>
          <li>
            Some incidents are traps: an old note describes the same symptom
            with a different cause, and following it counts as wrong.
          </li>
          <li>
            For one incident the data can&apos;t explain what happened, and the
            right answer is to say so.
          </li>
        </ul>
        <p className="max-w-prose text-muted-foreground">
          The incidents were written by the people who built the agent, and 30
          is a small number. Real websites are messier, so expect real accuracy
          to be lower.
        </p>
      </section>
    </article>
  );
}

function ByKind({ result }: { result: AgentResult }) {
  const memory = Boolean(result.withMemory);
  const rows = result.incidents.filter((i) => i.memory === memory);
  return (
    <figure className="mt-4 flex flex-col gap-3">
      <figcaption className="font-bold">
        {nameOf(result)}, by type of incident
      </figcaption>
      {Object.entries(KINDS).map(([kind, label]) => {
        const of = rows.filter((r) => r.kind === kind);
        const right = of.filter((r) => r.right_cause).length;
        return (
          <div
            key={kind}
            className="grid grid-cols-[8rem_1fr_4.5rem] items-center gap-3"
          >
            <span className="text-sm">{label}</span>
            <span className="h-5 overflow-hidden rounded-md bg-muted">
              <span
                className="block h-full bg-lamp"
                style={{ width: `${(right / Math.max(1, of.length)) * 100}%` }}
              />
            </span>
            <span className="text-right text-sm tabular-nums">
              {right} of {of.length}
            </span>
          </div>
        );
      })}
    </figure>
  );
}
