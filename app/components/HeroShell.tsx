// Static Hero shell component - server-side rendered for consistent hydration
// Contains critical above-the-fold placeholder layout (product schema removed per S26).
export default function HeroShell() {
  return (
    <div
      data-hero
      data-critical
      className="relative w-full min-h-[calc(100vh-20px)] overflow-hidden box-border flex flex-col items-center justify-center bg-[#000000]"
    >
      {/* Clean black background - no media */}
      <div className="absolute inset-0 bg-black z-0"></div>
    </div>
  );
}
