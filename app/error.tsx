"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="font-display text-3xl font-semibold text-foreground">
        Something went dim
      </h1>
      <p className="mt-2 max-w-md text-muted">
        {error.message || "An unexpected error occurred."}
      </p>
      <button
        onClick={reset}
        className="mt-8 rounded-full px-6 py-3 font-medium text-white shadow-md transition-transform hover:scale-[1.02]"
        style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a,#e8413a)" }}
      >
        Try again
      </button>
    </main>
  );
}
