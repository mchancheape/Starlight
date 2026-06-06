import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <p className="font-display text-6xl text-sunrise">☀</p>
      <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">
        This page slipped below the horizon
      </h1>
      <p className="mt-2 max-w-sm text-muted">
        We couldn&apos;t find what you were looking for.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full px-6 py-3 font-medium text-white shadow-md transition-transform hover:scale-[1.02]"
        style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a,#e8413a)" }}
      >
        Back to Starlight
      </Link>
    </main>
  );
}
