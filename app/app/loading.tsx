/**
 * app/app/loading.tsx
 *
 * Next.js App Router Suspense boundary for the /app route.
 * Rendered instantly (streamed from server) while the main page.tsx JS
 * chunk is downloading and hydrating. Eliminates the blank-screen phase
 * when navigating to /app.
 */
export default function AppLoading() {
  return (
    <div
      className="flex bg-[#1F1F1F] overflow-hidden"
      style={{ height: "100dvh", maxHeight: "100dvh" }}
    >
      {/* Sidebar skeleton */}
      <div className="hidden sm:flex flex-col w-[260px] flex-shrink-0 bg-[#171717] border-r border-white/[0.06] p-3 gap-3">
        {/* New chat button */}
        <div className="h-9 rounded-lg bg-white/[0.06] animate-pulse" />
        {/* Chat list items */}
        <div className="flex flex-col gap-2 mt-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-8 rounded-md bg-white/[0.04] animate-pulse"
              style={{ opacity: 1 - i * 0.1 }}
            />
          ))}
        </div>
        {/* User profile at bottom */}
        <div className="mt-auto flex items-center gap-3 p-2">
          <div className="w-8 h-8 rounded-full bg-white/[0.08] animate-pulse flex-shrink-0" />
          <div className="flex-1 h-4 rounded bg-white/[0.06] animate-pulse" />
        </div>
      </div>

      {/* Main content skeleton */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
        {/* Animated spinner */}
        <div
          className="w-10 h-10 rounded-full border-2 border-white/10 border-t-[#3541ED] animate-spin"
          style={{ animationDuration: "700ms" }}
        />
        <p className="text-sm text-white/30 font-medium tracking-wide">
          Loading your workspace…
        </p>
      </div>
    </div>
  );
}
