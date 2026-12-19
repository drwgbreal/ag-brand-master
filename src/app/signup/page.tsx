"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() || email.split("@")[0] },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      if (data.session) {
        router.push("/");
        router.refresh();
      } else {
        setNotice("Check your email to confirm your account, then sign in.");
      }
    } catch {
      setError("Could not create account. Please verify your Supabase configuration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="ag-dot-grid relative flex min-h-screen items-center justify-center px-4 py-12" style={{ backgroundSize: "24px 24px" }}>
      <ThemeToggle className="fixed right-4 top-4" />
      <div className="w-full max-w-[400px] rounded-2xl border border-[#E4E4E7] bg-white p-8 shadow-floating">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 font-serif text-5xl tracking-tight text-[#18181B]">
            AG!
          </div>
          <p className="text-sm text-[#71717A]">
            Create your private studio workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[#52525B]">
              Full name
            </label>
            <input
              id="name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none transition focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#52525B]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="director@studio.com"
              className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none transition focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#52525B]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none transition focus:border-[#18181B] focus:bg-white"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create workspace
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#71717A]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[#18181B] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
