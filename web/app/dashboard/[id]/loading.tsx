export default function TranscriptReviewLoading() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat lg:flex-row" role="status" aria-label="Loading the transcript">
      <span className="sr-only">Loading the transcript…</span>
      <div aria-hidden className="hidden w-[17rem] shrink-0 border-r border-line bg-card lg:block" />
      <main aria-hidden className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-[min(100%,1280px)] animate-pulse">
          <div className="h-3.5 w-40 rounded-full bg-oat-dark" />
          <div className="mt-5 h-9 w-96 max-w-full rounded-el bg-oat-dark" />
          <div className="mt-3 h-4 w-64 max-w-full rounded-full bg-oat-dark" />
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="panel space-y-5 px-4 py-5 sm:px-6">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className={item % 2 === 0 ? "mr-10 space-y-2" : "ml-10 space-y-2"}>
                  <div className="h-3 w-16 rounded-full bg-oat-deep" />
                  <div className="h-16 rounded-el bg-oat-dark" />
                </div>
              ))}
            </div>
            <div className="space-y-4">
              <div className="panel px-4 py-5 sm:px-6">
                <div className="h-3 w-28 rounded-full bg-oat-dark" />
                <div className="mt-4 h-4 w-full rounded-full bg-oat-deep" />
                <div className="mt-2 h-4 w-4/5 rounded-full bg-oat-deep" />
                <div className="mt-6 h-10 w-36 rounded-el bg-oat-dark" />
              </div>
              <div className="panel px-4 py-5 sm:px-6">
                <div className="h-3 w-32 rounded-full bg-oat-dark" />
                <div className="mt-4 h-24 rounded-el bg-oat-deep" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
