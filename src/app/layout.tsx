import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Nunito_Sans } from "next/font/google";
import { BookOpen, CalendarDays, ChevronDown, LogIn, LogOut, Users, Wheat } from "lucide-react";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Family Cookbook",
  description: "Share family recipes and plan weekly meal prep.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("full_name,email").eq("id", user.id).maybeSingle()
    : { data: null };
  const { data: families } = user
    ? await supabase.from("families").select("id,name").order("name").limit(6)
    : { data: null };

  const displayName = String(profile?.full_name || user?.email || "Account");
  const initials = displayName
    .split(/[ @.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <html lang="en" className={`${fraunces.variable} ${nunito.variable}`}>
      <body>
        <header className="wood wood-edge sticky top-0 z-30 text-[#fff8e8]">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff8e8]/15 ring-1 ring-[#fff8e8]/25">
                <BookOpen size={19} />
              </span>
              <span className="font-serif text-xl font-black tracking-tight">Family Cookbook</span>
            </Link>
            {user ? (
              <nav className="flex items-center gap-2 text-sm font-bold">
                <Link className="btn hover:bg-white/10" href="/families">
                  <Users size={16} />
                  Families
                </Link>
                <Link
                  className="btn hover:bg-white/10"
                  href={families?.[0] ? `/families/${families[0].id}/meal-prep` : "/families"}
                >
                  <CalendarDays size={16} />
                  Meal Prep
                </Link>
                <details className="group relative">
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fff8e8] text-sm font-black text-[#6e4329]">
                      {initials || "FC"}
                    </span>
                    <ChevronDown size={15} className="transition group-open:rotate-180" />
                  </summary>
                  <div className="absolute right-0 z-20 mt-2 w-72 rounded-lg border border-[#5c3925]/20 bg-[#fff8e8] p-3 text-[#2f2118] shadow-2xl">
                    <div className="border-b border-[#6e4329]/15 pb-3">
                      <p className="font-black">{displayName}</p>
                      <p className="truncate text-xs text-[#6e4329]">{user.email}</p>
                    </div>
                    <div className="py-2">
                      <p className="px-2 py-1 text-xs font-black uppercase tracking-[0.18em] text-[#a9472b]">
                        Your families
                      </p>
                      {families?.length ? (
                        families.map((family) => (
                          <Link
                            className="block rounded-md px-2 py-2 font-bold hover:bg-[#f3dec0]"
                            href={`/families/${family.id}`}
                            key={family.id}
                          >
                            {family.name}
                          </Link>
                        ))
                      ) : (
                        <p className="px-2 py-2 text-sm text-[#6e4329]">No families yet.</p>
                      )}
                      <Link className="block rounded-md px-2 py-2 font-bold hover:bg-[#f3dec0]" href="/families">
                        Manage families
                      </Link>
                    </div>
                    <form action="/auth/signout" method="post" className="border-t border-[#6e4329]/15 pt-2">
                      <button className="flex w-full items-center gap-2 rounded-md px-2 py-2 font-bold hover:bg-[#f3dec0]" type="submit">
                        <LogOut size={16} />
                        Sign out
                      </button>
                    </form>
                  </div>
                </details>
              </nav>
            ) : (
              <Link className="btn bg-[#fff8e8] text-[#6e4329]" href="/login">
                <LogIn size={16} />
                Sign in
              </Link>
            )}
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-69px)] max-w-6xl px-4 py-8">
          {children}
        </main>
        <footer className="wood mt-8 text-[#fbe7c9]/80">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm sm:flex-row">
            <span className="flex items-center gap-2 font-serif text-base font-black text-[#fff8e8]">
              <Wheat size={18} />
              Family Cookbook
            </span>
            <span className="text-xs tracking-wide">
              Recipes worth passing down · meal prep made simple
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
