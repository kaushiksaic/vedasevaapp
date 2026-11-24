"use client";

import { useRef, useState } from "react";

type Resp = { ok: boolean; otpRequired?: boolean; expired?: boolean; message?: string };

async function post(url: string, body: unknown): Promise<Resp> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body),
  });
  return r.json().catch(() => ({ ok: false, message: "Unexpected response from the server." }));
}

export default function LoginForm({ supportEmail }: { supportEmail: string }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const cells = useRef<(HTMLInputElement | null)[]>([]);

  const done = () => {
    setStep(3);
    window.location.href = "/admin";
  };

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!username.trim() || !password) return setErr("Please enter your username and password.");
    setBusy(true);
    try {
      const r = await post("/api/admin/login", { username, password, remember });
      setBusy(false);
      if (!r.ok) return setErr(r.message || "Those details did not match. Please try again.");
      if (r.otpRequired) {
        setStep(2);
        setTimeout(() => cells.current[0]?.focus(), 50);
      } else done();
    } catch {
      setBusy(false);
      setErr("Could not reach the server. Check your connection and try again.");
    }
  }

  async function verify(digits: string[]) {
    const c = digits.join("");
    setErr("");
    if (c.length < 6) return setErr("Please enter all 6 digits.");
    setBusy(true);
    try {
      const r = await post("/api/admin/verify-otp", { code: c, remember });
      setBusy(false);
      if (r.ok) return done();
      if (r.expired) {
        setStep(1);
        setPassword("");
      }
      setCode(["", "", "", "", "", ""]);
      cells.current[0]?.focus();
      setErr(r.message || "That code was not correct.");
    } catch {
      setBusy(false);
      setErr("Could not reach the server. Try again.");
    }
  }

  const setDigits = (next: string[]) => {
    setCode(next);
    if (next.every((d) => d)) verify(next);
  };

  if (step === 3) {
    return (
      <div className="step">
        <h1>Signed in</h1>
        <p className="lead">Taking you to the dashboard…</p>
      </div>
    );
  }

  if (step === 2) {
    return (
      <form
        className="step"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          verify(code);
        }}
      >
        <h1>Verify it’s you</h1>
        <p className="lead">Enter the 6-digit code from your authenticator app.</p>
        {err && <div className="alert" role="alert">{err}</div>}
        <div className="otp" role="group" aria-label="6-digit code">
          {code.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                cells.current[i] = el;
              }}
              inputMode="numeric"
              maxLength={1}
              aria-label={`Digit ${i + 1}`}
              autoComplete={i === 0 ? "one-time-code" : "off"}
              value={d}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(-1);
                const next = [...code];
                next[i] = v;
                if (v && cells.current[i + 1]) cells.current[i + 1]?.focus();
                setDigits(next);
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !code[i] && i > 0) cells.current[i - 1]?.focus();
              }}
              onPaste={(e) => {
                const p = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
                if (!p) return;
                e.preventDefault();
                const next = ["", "", "", "", "", ""].map((_, k) => p[k] || "");
                cells.current[Math.min(p.length, 5)]?.focus();
                setDigits(next);
              }}
            />
          ))}
        </div>
        <p className="hint" style={{ marginBottom: 16 }} />
        <button className="btn" type="submit" disabled={busy}>
          {busy && <span className="spin" />}
          <span>Verify and sign in</span>
        </button>
        <button
          className="btn ghost"
          type="button"
          onClick={() => {
            setStep(1);
            setErr("");
            setCode(["", "", "", "", "", ""]);
          }}
        >
          Back
        </button>
      </form>
    );
  }

  return (
    <form className="step" noValidate onSubmit={login}>
      <h1>Welcome back</h1>
      <p className="lead">Sign in with your trust admin account.</p>
      {err && <div className="alert" role="alert">{err}</div>}
      <div className="f">
        <label htmlFor="u">Username or email</label>
        <input
          id="u"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>
      <div className="f">
        <label htmlFor="p">
          Password <span className="hint">{caps ? "Caps Lock is on" : ""}</span>
        </label>
        <div className="pw">
          <input
            id="p"
            type={showPw ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={(e) => setCaps(e.getModifierState?.("CapsLock") ?? false)}
          />
          <button type="button" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(!showPw)}>
            {showPw ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <div className="row">
        <label className="ck">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Trust this device for 7 days
        </label>
        <a href={`mailto:${supportEmail}?subject=Admin%20password%20reset`}>Forgot password?</a>
      </div>
      <button className="btn" type="submit" disabled={busy}>
        {busy && <span className="spin" />}
        <span>Continue</span>
      </button>
    </form>
  );
}
