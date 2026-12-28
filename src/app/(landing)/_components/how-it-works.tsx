import { LiveDot } from "@/components/motion";

const STEPS = [
  {
    title: "Tell us your website address",
    body: "Sign in with Google and type in your address.",
    piece: (
      <div className="panel flex items-center justify-between gap-3 rounded-xl p-2 pl-4 text-lg">
        rosies-bakery.com
        <span className="rounded-lg bg-primary px-4 py-2 text-base font-bold text-primary-foreground">
          Add
        </span>
      </div>
    ),
  },
  {
    title: "Paste one line into your website",
    body: "Lumora writes the line for you. Not technical? Send it to whoever looks after your site.",
    piece: (
      <pre className="slab overflow-x-auto rounded-xl p-4 font-mono text-[13px] leading-relaxed">
        <code>
          {"<script defer\n  data-domain="}
          <span className="text-lamp">&quot;rosies-bakery.com&quot;</span>
          {'\n  src="https://…/tracking-script.js"\n></script>'}
        </code>
      </pre>
    ),
  },
  {
    title: "Open your dashboard",
    body: "Visitors show up as they arrive. There's nothing else to set up.",
    piece: (
      <div className="panel flex items-center gap-4 rounded-xl p-4">
        <LiveDot />
        <p className="text-lg">
          <b>1 person</b> is on your site right now
        </p>
      </div>
    ),
  },
];

const HowItWorks = () => (
  <section
    id="how-it-works"
    aria-labelledby="how-heading"
    className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-8 lg:py-28"
  >
    <h2
      id="how-heading"
      className="text-4xl font-bold leading-[1.02] sm:text-6xl"
    >
      Set up in three steps.
    </h2>
    <ol className="mt-12 border-t-[1.5px] border-line">
      {STEPS.map((s, i) => (
        <li
          key={s.title}
          className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 border-b-[1.5px] border-line py-8 lg:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)] lg:items-center"
        >
          <span className="text-6xl font-bold leading-none tracking-[-0.05em]">
            {i + 1}
          </span>
          <div>
            <h3 className="text-2xl font-bold tracking-[-0.02em]">{s.title}</h3>
            <p className="mt-1.5 max-w-md text-lg text-muted-foreground">
              {s.body}
            </p>
          </div>
          {s.piece}
        </li>
      ))}
    </ol>
  </section>
);

export default HowItWorks;
