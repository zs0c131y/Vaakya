export default function DashboardLoading() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat lg:flex-row" role="status" aria-label="Loading the review workspace">
      <span className="sr-only">Loading the review workspace…</span>
      <div aria-hidden className="hidden w-[17rem] shrink-0 border-r border-line bg-card lg:block" />
      <main aria-hidden className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-[min(100%,1280px)] animate-pulse">
          <div className="h-3 w-36 rounded-full bg-oat-dark" />
          <div className="mt-4 h-9 w-80 max-w-full rounded-el bg-oat-dark" />
          <div className="mt-3 h-4 w-[26rem] max-w-full rounded-full bg-oat-dark" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="panel px-4 py-4 sm:px-5 sm:py-5">
                <div className="h-3 w-24 rounded-full bg-oat-dark" />
                <div className="mt-4 h-7 w-14 rounded-el bg-oat-dark" />
              </div>
            ))}
          </div>
          <div className="panel mt-8 space-y-4 px-4 py-5 sm:px-6">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="flex items-center gap-4">
                <div className="h-10 w-10 shrink-0 rounded-full bg-oat-dark" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 rounded-full bg-oat-dark" />
                  <div className="h-3 w-3/5 rounded-full bg-oat-deep" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
