export default function AppLoading() {
  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      <aside className="hidden w-[210px] shrink-0 bg-[#352D2A] p-5 lg:block">
        <div className="mx-auto h-10 w-24 animate-pulse rounded-xl bg-white/10" />
        <div className="mt-8 space-y-2.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-9 w-full animate-pulse rounded-full bg-white/10"
            />
          ))}
        </div>
      </aside>
      <main className="mx-auto flex-1 max-w-[1220px] space-y-5 px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="h-8 w-44 animate-pulse rounded-full bg-[#E8DACB]/70" />
          <div className="h-9 w-28 animate-pulse rounded-full bg-[#E8DACB]/70" />
        </div>
        <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-[#E8DACB]/50" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl bg-[#FAF4ED]/80 lg:col-span-8" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#FAF4ED]/80 lg:col-span-4" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl bg-[#FAF4ED]/80"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
