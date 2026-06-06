import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import IntakeForm from "@/components/IntakeForm";

export default async function StartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/start");

  return (
    <>
      <AppHeader email={user.email} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <div className="mb-8">
          <h1 className="text-sunrise font-display text-4xl font-semibold">
            Let&apos;s get you ready
          </h1>
          <p className="mt-2 text-muted">
            Three quick steps and your tailored mock interview is ready.
          </p>
        </div>
        <IntakeForm />
      </main>
    </>
  );
}
