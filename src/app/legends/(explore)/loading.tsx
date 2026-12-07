export default function Loading() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32" aria-busy="true" aria-label="Loading legends">
      <div className="skeleton h-4 w-32 rounded-full" />
      <div className="skeleton mt-4 h-14 w-80 max-w-full rounded-2xl" />
      <div className="skeleton mt-10 h-13 w-full rounded-full" />
      <div className="mt-10 grid gap-4 min-[520px]:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="glass overflow-hidden rounded-[28px]">
            <div className="skeleton aspect-[4/5]" />
            <div className="p-5">
              <div className="skeleton h-3 w-2/3 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
