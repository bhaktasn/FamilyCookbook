import { BookOpen } from "lucide-react";
import { login, signup } from "@/lib/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="grid min-h-[70vh] items-center gap-8 lg:grid-cols-[1fr_420px]">
      <section className="wood wood-edge seam-top min-h-[520px] rounded-2xl p-8 text-[#fff8e8] md:p-10">
        <div className="flex h-full flex-col justify-between">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff8e8]/15 ring-1 ring-[#fff8e8]/25">
            <BookOpen size={26} />
          </span>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#ffe6bc]">
              Flour on the board, stories in the margins
            </p>
            <h1 className="mt-4 max-w-xl text-5xl font-black leading-tight">
              The place your family recipes keep living.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-[#fff0d1]">
              Invite family members, share recipes across sub-families, and get a weekly
              meal-prep pair with the groceries already scaled.
            </p>
          </div>
        </div>
      </section>

      <section className="panel p-6">
        <p className="eyebrow">Welcome back</p>
        <h2 className="mt-1 text-3xl font-black">Come to the table</h2>
        {params.message ? (
          <p className="mt-3 rounded-md bg-[#f3dec0] p-3 text-sm font-bold text-[#6e4329]">
            {params.message}
          </p>
        ) : null}
        <form className="mt-6 grid gap-3">
          <input type="hidden" name="next" value={params.next || "/families"} />
          <label className="grid gap-1 text-sm font-bold">
            Email
            <input className="field" name="email" type="email" required />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Password
            <input className="field" name="password" type="password" required />
          </label>
          <button className="btn btn-primary mt-2" formAction={login}>
            Sign in
          </button>
        </form>

        <div className="divider my-6">New here</div>

        <form className="grid gap-3">
          <label className="grid gap-1 text-sm font-bold">
            Name
            <input className="field" name="fullName" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Email
            <input className="field" name="email" type="email" required />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Password
            <input className="field" name="password" type="password" required />
          </label>
          <button className="btn btn-secondary" formAction={signup}>
            Create account
          </button>
        </form>
      </section>
    </div>
  );
}
