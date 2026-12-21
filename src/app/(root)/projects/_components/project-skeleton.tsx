export const ProjectSkelteon = () => (
  <div
    className="grid w-full grid-cols-1 gap-4 p-4 md:grid-cols-2 md:p-8 xl:grid-cols-3"
    aria-busy="true"
  >
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="shimmer h-[210px] rounded-2xl border" />
    ))}
  </div>
);
