const IS_DEV = import.meta.env.DEV || import.meta.env.VITE_ENV !== "production";

export function EnvBanner() {
  if (!IS_DEV) return null;

  return (
    <div
      className="w-full flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-semibold tracking-widest uppercase select-none"
      style={{
        background: "linear-gradient(90deg, #f59e0b 0%, #f97316 100%)",
        color: "#fff",
        letterSpacing: "0.12em",
      }}
    >
      <span
        className="inline-block h-2 w-2 rounded-full animate-pulse"
        style={{ background: "rgba(255,255,255,0.8)" }}
      />
      Development Environment — Data is isolated from production
    </div>
  );
}
