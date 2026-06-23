"use client";

import { useActionState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Compass, AlertCircle, Loader2 } from "lucide-react";
import { login } from "@/actions/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [state, formAction, isPending] = useActionState(login, null);

  useEffect(() => {
    if (state?.success) {
      router.push(callbackUrl);
      router.refresh();
    }
  }, [state, router, callbackUrl]);

  return (
    <div className="w-full max-w-md relative z-10 space-y-8 animate-fade-in">
      {/* Logo Header */}
      <div className="text-center">
        <Link href="/" className="inline-flex items-center gap-2 font-black text-2xl text-slate-900 dark:text-white mb-4">
          <Compass className="w-7 h-7 text-indigo-500" />
          <span>TravelBuddy</span>
        </Link>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Welcome back
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Sign in to search trips and match with travel buddies
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl space-y-6">
        {state && !state.success && state.message && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{state.message}</span>
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Email or Username
            </label>
            <input
              type="text"
              name="usernameOrEmail"
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              placeholder="rohan_travels"
            />
            {state?.errors?.usernameOrEmail && (
              <p className="text-xs text-red-500 mt-1 font-semibold">
                {state.errors.usernameOrEmail[0]}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              type="password"
              name="password"
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              placeholder="••••••••"
            />
            {state?.errors?.password && (
              <p className="text-xs text-red-500 mt-1 font-semibold">
                {state.errors.password[0]}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 border-t border-slate-100 dark:border-slate-800/80 pt-4">
          New to TravelBuddy?{" "}
          <Link href="/register" className="text-indigo-500 hover:text-indigo-400 font-bold">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 py-12 transition-colors">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-indigo-500/5 via-transparent to-transparent pointer-events-none"></div>
      <Suspense fallback={
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border dark:border-slate-800 p-8 rounded-2xl flex items-center justify-center shadow-xl">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
