import React, { useState } from "react";
import { ShieldCheck, Zap, Activity, ArrowRight } from "lucide-react";
import { InterestPicker } from "../components/InterestPicker.jsx";
import { api, setStoredToken } from "../lib/api.js";

export function LandingPage({ availableInterests, onAuthenticated }) {
  const [mode, setMode] = useState("guest"); // guest | login | register
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedInterests, setSelectedInterests] = useState(["tech", "career"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleInterest = (tag) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let result;
      if (mode === "guest") {
        result = await api.createGuestSession({
          displayName: displayName.trim() || undefined,
          interests: selectedInterests,
        });
      } else if (mode === "register") {
        result = await api.register({
          displayName: displayName.trim(),
          email: email.trim(),
          password,
          interests: selectedInterests,
        });
      } else {
        result = await api.login({ email: email.trim(), password });
      }
      setStoredToken(result.token);
      onAuthenticated(result.user, result.token);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
          <Zap className="h-3.5 w-3.5" />
          WebRTC Peer-to-Peer Engine
        </span>
        <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
          Instant random video calls, engineered for low latency.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-400">
          PulseRelay pairs you with real people over encrypted P2P WebRTC streams, smart
          interest-based matchmaking, live connection telemetry, and built-in safety controls.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-surface p-4">
            <Zap className="h-5 w-5 text-accent" />
            <h3 className="mt-2.5 text-sm font-semibold text-white">Smart Matching</h3>
            <p className="mt-1 text-xs text-slate-400">
              Overlapping interest scoring with automatic fallback window.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-surface p-4">
            <Activity className="h-5 w-5 text-emeraldPulse" />
            <h3 className="mt-2.5 text-sm font-semibold text-white">Live Telemetry</h3>
            <p className="mt-1 text-xs text-slate-400">
              Real-time RTT latency, packet loss, and P2P vs. TURN path HUD.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-surface p-4">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            <h3 className="mt-2.5 text-sm font-semibold text-white">Safety First</h3>
            <p className="mt-1 text-xs text-slate-400">
              Skip cooldowns, one-click report & block, and auto-moderation.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-surface p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex gap-1 rounded-xl bg-obsidian p-1">
          {[
            { id: "guest", label: "Quick Guest" },
            { id: "login", label: "Sign In" },
            { id: "register", label: "Create Account" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === tab.id ? "bg-panel text-white shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === "guest" || mode === "register") && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Display Name {mode === "guest" && "(optional)"}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required={mode === "register"}
                minLength={2}
                maxLength={32}
                placeholder={mode === "guest" ? "Auto-generated if left blank" : "e.g. Aarav"}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-accent focus:outline-none"
              />
            </div>
          )}

          {(mode === "login" || mode === "register") && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === "register" ? 8 : 1}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-accent focus:outline-none"
                />
              </div>
            </>
          )}

          {(mode === "guest" || mode === "register") && (
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-300">
                Pick up to 5 interests for smart pairing
              </label>
              <InterestPicker
                available={availableInterests}
                selected={selectedInterests}
                onToggle={toggleInterest}
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:brightness-110 disabled:opacity-60"
          >
            {loading
              ? "Connecting…"
              : mode === "guest"
                ? "Enter as Guest"
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
