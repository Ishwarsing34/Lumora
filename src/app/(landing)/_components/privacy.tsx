const KEPT = [
  ["Page", "/birthday-cakes"],
  ["Came from", "Instagram"],
  ["Country", "Portugal"],
  ["Device", "Phone"],
  ["Visitor", "9f3ac1… until midnight"],
];

const NEVER = [
  "Name",
  "Email address",
  "IP address",
  "Exact location",
  "Other websites they visit",
  "Tracking cookies",
];

const Privacy = () => (
  <section
    id="privacy"
    aria-labelledby="privacy-heading"
    className="mx-auto grid w-full max-w-[1320px] gap-12 px-4 pb-20 sm:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:pb-28"
  >
    <div>
      <h2
        id="privacy-heading"
        className="text-4xl font-bold leading-[1.02] sm:text-6xl"
      >
        It counts people.
        <br />
        It doesn&apos;t follow them.
      </h2>
      <p className="mt-5 max-w-md text-lg text-muted-foreground">
        Each visitor gets a scrambled code that changes every day, so Lumora can
        count them without knowing who they are.
      </p>
    </div>
    <div className="grid gap-8 sm:grid-cols-2 sm:gap-10">
      <div>
        <h3 className="text-xl font-bold">What one visit looks like</h3>
        <dl className="mt-4 border-t-[1.5px] border-line">
          {KEPT.map(([k, v]) => (
            <div
              key={k}
              className="flex justify-between gap-4 border-b border-border py-3"
            >
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <h3 className="text-xl font-bold">What Lumora never stores</h3>
        <ul className="mt-4 border-t-[1.5px] border-line">
          {NEVER.map((n) => (
            <li key={n} className="border-b border-border py-3">
              <s className="decoration-bad decoration-2">{n}</s>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default Privacy;
