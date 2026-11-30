"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DKLogo, GajanandLogo } from "@/components/Logos";
import toast, { Toaster } from "react-hot-toast";
import { KeyRound, Lock } from "lucide-react";
import { api, ApiError } from "@/components/daybook/api";
import PersonalBook from "@/components/PersonalBook";

type Session = { authed: boolean; pinSet: boolean; lockedUntil: number | null };

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

export default function PinGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "error" | "info" } | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await api<Session>("/api/auth");
      setSession(s);
      setLockedUntil(s.lockedUntil);
      setLoadError(null);
    } catch (e) {
      setLoadError((e as ApiError).message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Countdown while login is paused.
  useEffect(() => {
    if (!lockedUntil) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= lockedUntil) {
        setLockedUntil(null);
        setMessage({ text: "You can try your PIN again.", tone: "info" });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [lockedUntil]);

  const locked = !!lockedUntil && lockedUntil > now;

  useEffect(() => {
    if (session && !session.authed && !locked) inputRef.current?.focus();
  }, [session, locked]);

  const submit = async (value: string) => {
    if (busy || locked) return;
    setBusy(true);
    setMessage(null);
    try {
      await api("/api/auth", { method: "POST", body: { pin: value } });
      setSession((s) => (s ? { ...s, authed: true } : s));
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "LOCKED") {
        setLockedUntil(Number(err.body.lockedUntil));
        setNow(Date.now());
        setMessage({ text: "Too many wrong PINs. Login is paused for 2 hours.", tone: "error" });
      } else {
        setMessage({ text: err.message, tone: "error" });
      }
    } finally {
      setPin("");
      setBusy(false);
    }
  };

  const onChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    if (digits.length === 4) submit(digits);
  };

  const forgot = async () => {
    if (busy) return;
    if (!window.confirm("Send a new PIN to your registered email? Your old PIN will stop working.")) return;
    setBusy(true);
    try {
      await api("/api/auth/forgot", { method: "POST", body: {} });
      setLockedUntil(null);
      setSession((s) => (s ? { ...s, pinSet: true } : s));
      setMessage({ text: "A new PIN has been sent to your email.", tone: "info" });
      toast.success("New PIN sent to your email");
    } catch (e) {
      setMessage({ text: (e as ApiError).message, tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const lock = async () => {
    await api("/api/auth", { method: "DELETE" }).catch(() => {});
    setPin("");
    setMessage(null);
    await refresh();
  };

  if (loadError && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="text-center space-y-4">
          <p className="text-gray-700 font-semibold">{loadError}</p>
          <button className="px-4 py-2 rounded-lg bg-orange-600 text-white font-semibold" onClick={refresh}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">Loading…</div>;
  }

  if (session.authed) return <PersonalBook onLock={lock} />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Toaster position="top-right" />
      <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 p-6 space-y-5 text-center">
        <div className="flex items-center justify-center gap-3">
          <GajanandLogo size={56} />
          <DKLogo size={56} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-orange-500">Personal Day Book</h1>
          <p className="text-sm text-gray-500 mt-1">
            {session.pinSet ? "Enter your 4 digit PIN" : "No PIN is set yet. Use Forgot PIN to get one by email."}
          </p>
        </div>

        {locked ? (
          <div className="rounded-xl bg-red-50 text-red-700 p-4 space-y-1">
            <Lock className="mx-auto" size={22} />
            <p className="font-semibold">Login is paused</p>
            <p className="text-2xl font-bold tabular-nums">{formatRemaining(lockedUntil! - now)}</p>
            <p className="text-xs">Too many wrong PINs. You can also use Forgot PIN below.</p>
          </div>
        ) : (
          session.pinSet && (
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              disabled={busy}
              onChange={(e) => onChange(e.target.value)}
              aria-label="4 digit PIN"
              placeholder="••••"
              className="w-40 mx-auto block text-center text-3xl tracking-[0.6em] pl-[0.6em] rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white py-3 focus:border-orange-500 focus:ring-orange-500"
            />
          )
        )}

        {message && !locked && (
          <p className={`text-sm font-medium ${message.tone === "error" ? "text-red-600" : "text-green-700"}`}>{message.text}</p>
        )}

        <button
          type="button"
          onClick={forgot}
          disabled={busy}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:underline disabled:opacity-50"
        >
          <KeyRound size={15} /> Forgot PIN
        </button>
      </div>
    </div>
  );
}
