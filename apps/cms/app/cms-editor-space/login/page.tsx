"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  cmsBtnPrimary,
  cmsCardClass,
  cmsCodeInlineClass,
  cmsInputClass,
  cmsLabelClass,
  cmsShowPasswordBtnClass,
  cmsTextMuted,
  cmsTextPrimary,
  cmsTextMutedXs,
} from "../cms-ui-classes";

export default function CmsEditorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/cms-editor-space/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Login failed. Check your email and password.");
        return;
      }
      router.replace("/cms-editor-space");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center pt-4 sm:pt-12">
      <div className={`p-8 shadow-lg ${cmsCardClass}`}>
        <h1 className={`text-xl font-semibold tracking-tight ${cmsTextPrimary}`}>
          Sign in to the editor
        </h1>
        <p className={`mt-2 text-sm leading-relaxed ${cmsTextMuted}`}>
          Update landing and pricing copy stored in the database. Only people with
          editor credentials can access this page.
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label className={`mb-1.5 ${cmsLabelClass}`} htmlFor="cms-email">
              Email
            </label>
            <input
              id="cms-email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cmsInputClass}
              placeholder="you@company.com"
              required
            />
          </div>
          <div>
            <label className={`mb-1.5 ${cmsLabelClass}`} htmlFor="cms-password">
              Password
            </label>
            <div className="relative">
              <input
                id="cms-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${cmsInputClass} pr-16`}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className={cmsShowPasswordBtnClass}
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error ? (
            <div
              className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] px-3 py-2 text-sm text-[var(--cms-danger)]"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 ${cmsBtnPrimary} disabled:cursor-not-allowed`}
          >
            {loading ? "Signing you in…" : "Continue"}
          </button>
        </form>
      </div>

      <p className={`mt-6 text-center ${cmsTextMutedXs}`}>
        Having trouble? Confirm{" "}
        <code className={cmsCodeInlineClass}>CMS_ADMIN_*</code> and{" "}
        <code className={cmsCodeInlineClass}>CMS_SESSION_SECRET</code> are set on
        the server.
      </p>
    </div>
  );
}
