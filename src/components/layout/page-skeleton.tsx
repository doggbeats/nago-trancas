export function PageSkeleton() {
  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-4">
          <div className="skeleton h-20 w-20 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-40 rounded-full" />
            <div className="skeleton h-7 w-64 max-w-full rounded-full" />
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-12">
          <div className="card space-y-3 p-5 lg:col-span-7">
            <div className="skeleton h-4 w-32 rounded-full" />
            <div className="skeleton h-64 w-full rounded-2xl" />
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 14 }).map((_, index) => (
                <div key={index} className="skeleton h-9 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="card space-y-3 p-5 lg:col-span-5">
            <div className="skeleton h-4 w-28 rounded-full" />
            <div className="skeleton h-10 w-full rounded-xl" />
            <div className="skeleton h-10 w-full rounded-xl" />
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="skeleton h-11 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
