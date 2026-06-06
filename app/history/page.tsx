import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/history");

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, job_title, status, overall_rating, num_questions, created_at")
    .order("created_at", { ascending: false });

  return (
    <>
      <AppHeader email={user.email} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-sunrise font-display text-3xl font-semibold">
            Your sessions
          </h1>
          <Link
            href="/start"
            className="rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-md transition-transform hover:scale-[1.02]"
            style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a)" }}
          >
            New session
          </Link>
        </div>

        {!sessions || sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="font-display text-xl text-foreground">No sessions yet</p>
            <p className="mt-2 text-muted">
              Start your first mock interview and your results will appear here.
            </p>
            <Link
              href="/start"
              className="mt-5 inline-block rounded-full px-6 py-3 font-medium text-white shadow-md"
              style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a,#e8413a)" }}
            >
              Begin your prep
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {sessions.map((s) => {
              const completed = s.status === "completed";
              const href = completed ? `/summary/${s.id}` : `/interview/${s.id}`;
              return (
                <li key={s.id}>
                  <Link
                    href={href}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-5 py-4 transition-colors hover:border-sun-amber"
                  >
                    <div>
                      <p className="font-medium text-foreground">{s.job_title}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        {formatDate(s.created_at)} · {s.num_questions} questions ·{" "}
                        {completed ? "Completed" : "In progress"}
                      </p>
                    </div>
                    {completed && s.overall_rating != null ? (
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-full font-display text-lg font-semibold text-white"
                        style={{
                          background:
                            "radial-gradient(circle at 35% 30%,#ffd24a,#ff9e3d 60%,#ff6b4a)",
                        }}
                      >
                        {s.overall_rating}
                      </span>
                    ) : (
                      <span className="text-sm text-sun-coral">Resume →</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
