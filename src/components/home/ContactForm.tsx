"use client";

import { useEffect, useState } from "react";
import { SITE } from "@/lib/site";
import { PREFILL_EVENT } from "./LevelFinder";

export default function ContactForm() {
  const [message, setMessage] = useState("");
  const [bad, setBad] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onPrefill = (e: Event) => setMessage((e as CustomEvent<string>).detail);
    window.addEventListener(PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_EVENT, onPrefill);
  }, []);

  /* No backend for enquiries yet: the form composes an email to the Samithi. */
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const errs = {
      fn: !v("fn"),
      em: !/^\S+@\S+\.\S+$/.test(v("em")),
      lo: !v("lo"),
    };
    setBad(errs);
    if (errs.fn || errs.em || errs.lo) return;
    const body = [
      `Name: ${v("fn")}`,
      `Gotram: ${v("go")}`,
      `Gender: ${v("g")}`,
      `Upanayana Sanskaram: ${v("u")}`,
      `Email: ${v("em")}`,
      `Phone: ${v("ph")}`,
      `Location: ${v("lo")}`,
      "",
      v("ms"),
    ].join("\n");
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("Joining a Vedamātā class")}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="card rv" noValidate onSubmit={submit}>
      <div className={`f${bad.fn ? " bad" : ""}`}>
        <label htmlFor="fn">Full name *</label>
        <input id="fn" name="fn" required autoComplete="name" />
        <span className="err">Please provide your name</span>
      </div>
      <div className="f">
        <label htmlFor="go">Gotram</label>
        <input id="go" name="go" />
      </div>
      <div className="f">
        <span className="lbl">Gender</span>
        <div className="seg">
          <label>
            <input type="radio" name="g" value="Male" defaultChecked />
            <span>Male</span>
          </label>
          <label>
            <input type="radio" name="g" value="Female" />
            <span>Female</span>
          </label>
        </div>
      </div>
      <div className="f">
        <span className="lbl">Upanayana Sanskaram</span>
        <div className="seg">
          <label>
            <input type="radio" name="u" value="Yes" defaultChecked />
            <span>Yes</span>
          </label>
          <label>
            <input type="radio" name="u" value="No" />
            <span>No</span>
          </label>
        </div>
      </div>
      <div className={`f${bad.em ? " bad" : ""}`}>
        <label htmlFor="em">Email ID *</label>
        <input id="em" name="em" type="email" required autoComplete="email" />
        <span className="err">Please provide a valid email</span>
      </div>
      <div className="f">
        <label htmlFor="ph">Phone number</label>
        <input id="ph" name="ph" type="tel" autoComplete="tel" />
      </div>
      <div className={`f full${bad.lo ? " bad" : ""}`}>
        <label htmlFor="lo">Location *</label>
        <input id="lo" name="lo" required />
        <span className="err">Please provide your location</span>
      </div>
      <div className="f full">
        <label htmlFor="ms">Message</label>
        <textarea
          id="ms"
          name="ms"
          rows={4}
          placeholder="Tell us a little about your Vedic study so far"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <div className="f full">
        <button className="btn fill" type="submit" style={{ justifySelf: "start" }}>
          Send message →
        </button>
      </div>
    </form>
  );
}
