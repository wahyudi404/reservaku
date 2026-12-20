"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SettingsDto } from "@/lib/types";
import { api } from "@/components/ui";
import { ScissorsIcon } from "@/components/icons";

export function LoginClient({ settings }: { settings: SettingsDto }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/auth", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-md p-6 sm:p-8">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ background: "var(--btn-bg)", color: "var(--btn-text)" }}
        >
          <ScissorsIcon size={24} />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">Admin Login</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
          Owner area for {settings.businessName}. Manage bookings, services,
          staff, and settings.
        </p>
        {error ? (
          <p
            className="mt-4 rounded-2xl px-4 py-3 text-sm font-semibold"
            style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
          >
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Username
            <input
              className="field"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Your username"
              autoComplete="username"
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Password
            <input
              className="field"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
              required
            />
          </label>
        </div>
        <button
          type="submit"
          className="btn-primary mt-6 w-full"
          disabled={loading}
        >
          {loading ? "Signing in…" : "Sign In"}
        </button>
        <Link href="/" className="btn-ghost mt-3 w-full">
          Back to Customer Site
        </Link>
      </form>
    </div>
  );
}
