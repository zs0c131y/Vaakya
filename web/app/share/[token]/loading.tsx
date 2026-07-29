export default function SharedRecordLoading() {
  return (
    <div className="min-h-[100dvh] bg-oat px-4 py-10 sm:py-14" role="status" aria-label="Loading the shared record">
      <span className="sr-only">Loading the shared record…</span>
      <main aria-hidden className="mx-auto w-full max-w-3xl animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-oat-dark" />
          <div className="h-3.5 w-28 rounded-full bg-oat-dark" />
        </div>
        <div className="panel mt-8 px-4 py-6 sm:px-8">
          <div className="h-3 w-36 rounded-full bg-oat-dark" />
          <div className="mt-4 h-8 w-72 max-w-full rounded-el bg-oat-dark" />
          <div className="mt-3 h-4 w-48 max-w-full rounded-full bg-oat-deep" />
          <div className="mt-8 space-y-5">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className={item % 2 === 0 ? "mr-10 space-y-2" : "ml-10 space-y-2"}>
                <div className="h-3 w-16 rounded-full bg-oat-deep" />
                <div className="h-14 rounded-el bg-oat-dark" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
