// Test stub for the "server-only" package, which throws when imported outside
// React Server Components. Server library modules import it for build-time
// safety; under Vitest we neutralize it so the modules can be unit-tested.
export {}
