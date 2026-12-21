export default function Loading() {
  return (
    <div
      className="flex flex-col gap-5 p-4 md:p-8"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-2">
          <div className="shimmer h-8 w-56 rounded-lg" />
          <div className="shimmer h-4 w-40 rounded" />
        </div>
        <div className="shimmer h-9 w-72 rounded-xl" />
      </div>
      <div className="shimmer h-9 w-full rounded-lg" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="shimmer h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-4">
        <div className="shimmer h-[380px] rounded-2xl xl:col-span-3" />
        <div className="shimmer h-[380px] rounded-2xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="shimmer h-72 rounded-2xl" />
        <div className="shimmer h-72 rounded-2xl" />
      </div>
    </div>
  );
}
