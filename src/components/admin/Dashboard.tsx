"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PURPOSES } from "@/lib/purposes";
import { buildXlsx } from "./xlsx";

export type DashRow = {
  id: string;
  date: string;
  createdAt: string;
  name: string;
  dob: string | null;
  city: string;
  gothram: string | null;
  phone: string;
  email: string;
  purpose: string;
  purposeNote: string | null;
  mode: string;
  amount: number;
  status: "Success" | "Pending" | "Failed" | "Expired";
  orderId: string | null;
  paymentId: string | null;
  failureReason: string | null;
  monthly: boolean;
  subscriptionId: string | null;
};
export type DashSub = {
  id: string;
  name: string;
  city: string;
  phone: string;
  email: string;
  purpose: string;
  purposeNote: string | null;
  amount: number;
  status: string;
  debits: number;
  received: number;
  mode: string | null;
  subscriptionId: string | null;
  nextCharge: string | null;
  createdAt: string;
  endedAt: string | null;
};
type Row = Omit<DashRow, "date"> & { date: Date };
type Period = "all" | "7d" | "month" | "year";
type TipRow = { c: string; v: string; n: string };

const C = { s1: "#1c8a63", s2: "#e0932b", muted: "#6B7569", grid: "#E7E3CF", axis: "#C9C4A9" };
const PURPOSE_NAMES = PURPOSES.map((p) => p.label);

/* ---------- helpers ---------- */
const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
function compact(n: number) {
  const f = (x: number) => String(parseFloat(x.toFixed(1)));
  if (n >= 1e7) return f(n / 1e7) + "Cr";
  if (n >= 1e5) return f(n / 1e5) + "L";
  if (n >= 1e3) return f(n / 1e3) + "K";
  return String(n);
}
const rc = (n: number) => "₹" + compact(n);
const fD = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const fDW = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const fM = new Intl.DateTimeFormat("en-IN", { month: "short" });
const fMY = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });
const fMYs = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" });
const fStamp = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const cityName = (c: string) => c.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase());
const fT = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
const fDOB = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
function fDT(d: Date, T: Date) {
  const dd = sod(d);
  if (dd.getTime() === T.getTime()) return "Today, " + fT.format(d);
  if (dd.getTime() === addDays(T, -1).getTime()) return "Yesterday, " + fT.format(d);
  return fD.format(d) + ", " + fT.format(d);
}

const PERIODS: Record<Period, { name: string; cmp: string }> = {
  all: { name: "All time", cmp: "" },
  "7d": { name: "Last 7 days", cmp: "previous 7 days" },
  month: { name: "This month", cmp: "same days last month" },
  year: { name: "This year", cmp: "same period last year" },
};
function range(p: Period, T: Date) {
  const tm = addDays(T, 1);
  if (p === "all") return { cur: [new Date(2000, 0, 1), tm], prev: [tm, tm] };
  const y = T.getFullYear();
  const m = T.getMonth();
  if (p === "7d") return { cur: [addDays(T, -6), tm], prev: [addDays(T, -13), addDays(T, -6)] };
  if (p === "month") {
    const pf = new Date(y, m - 1, 1);
    return { cur: [new Date(y, m, 1), tm], prev: [pf, new Date(Math.min(addDays(pf, T.getDate()).getTime(), new Date(y, m, 1).getTime()))] };
  }
  return { cur: [new Date(y, 0, 1), tm], prev: [new Date(y - 1, 0, 1), addDays(new Date(y - 1, m, T.getDate()), 1)] };
}
const within = (rows: Row[], rg: Date[]) => rows.filter((r) => r.date >= rg[0] && r.date < rg[1]);
const ok = (rows: Row[]) => rows.filter((r) => r.status === "Success");
const sum = (rows: Row[]) => rows.reduce((a, r) => a + r.amount, 0);

function Delta({ c, p, cmp }: { c: number; p: number; cmp: string }) {
  if (!p) return <span className="dl">{c ? "● New" : "—"}</span>;
  const pc = ((c - p) / p) * 100;
  return (
    <span className={`dl ${pc >= 0 ? "up" : "dn"}`} title={`vs ${cmp}`}>
      {(pc >= 0 ? "▲ " : "▼ ") + Math.abs(pc).toFixed(1)}%
    </span>
  );
}

/* ---------- tooltip ---------- */
type TipState = { title: string; rows: TipRow[]; x?: number; y?: number; rect?: DOMRect } | null;
const TipCtx = createContext<{ show: (t: string, rows: TipRow[], e: React.PointerEvent | null, el?: Element) => void; hide: () => void }>({
  show: () => {},
  hide: () => {},
});

function Tip({ tip }: { tip: TipState }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !tip) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let x: number;
    let y: number;
    if (tip.x != null && tip.y != null) {
      x = tip.x + 16;
      y = tip.y + 16;
      if (x + w > innerWidth - 8) x = tip.x - w - 16;
      if (y + h > innerHeight - 8) y = tip.y - h - 16;
    } else {
      const a = tip.rect!;
      x = a.left + a.width / 2 - w / 2;
      y = a.top - h - 8;
      if (y < 8) y = a.bottom + 8;
    }
    el.style.left = Math.max(8, x) + "px";
    el.style.top = Math.max(8, y) + "px";
  }, [tip]);
  if (!tip) return null;
  return (
    <div className="adm-tip" ref={ref} role="tooltip">
      <div className="tt">{tip.title}</div>
      {tip.rows.map((r, i) => (
        <div className="tr" key={i}>
          <i style={{ background: r.c }} />
          <b>{r.v}</b>
          <span>{r.n}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- column chart (SVG) ---------- */
type Col = { label: string; title: string; v: number | null; n: number; p?: number | null; aria: string; rows: TipRow[] };

function niceTicks(mx: number) {
  if (mx <= 0) return [0, 1];
  const raw = mx / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  const s = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  const out: number[] = [];
  let v = 0;
  while (v < mx - s * 1e-9) {
    out.push(v);
    v += s;
  }
  out.push(v);
  return out;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function ColChart(o: {
  data: Col[];
  prev?: boolean;
  axis: (n: number) => string;
  peakFmt: (n: number) => string;
  height?: number;
  left?: number;
  labW?: number;
  aria: string;
}) {
  const [host, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const tip = useContext(TipCtx);
  const H = o.height || 290;

  let svg: React.ReactNode = null;
  if (width > 0) {
    const W = Math.max(width, 280);
    const m = { t: 26, r: 8, b: 30, l: o.left || 50 };
    const iw = W - m.l - m.r;
    const ih = H - m.t - m.b;
    const n = o.data.length;
    let mx = 0;
    o.data.forEach((d) => {
      if ((d.v ?? 0) > mx) mx = d.v!;
      if (o.prev && (d.p ?? 0) > mx) mx = d.p!;
    });
    const tk = niceTicks(mx);
    const top = tk[tk.length - 1];
    const band = iw / n;
    const bw = Math.min(24, band * 0.62);
    let peak = -1;
    let pv = 0;
    o.data.forEach((d, i) => {
      if ((d.v ?? 0) > pv) {
        pv = d.v!;
        peak = i;
      }
    });
    const pts = o.prev
      ? o.data.flatMap((d, i) => (d.p != null ? [`${m.l + band * i + band / 2},${m.t + ih - (d.p / top) * ih}`] : []))
      : [];
    const step = Math.max(1, Math.ceil((o.labW || 34) / band));
    const px = Math.min(Math.max(m.l + band * peak + band / 2, m.l + 16), W - m.r - 16);

    svg = (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={o.aria}>
        {tk.map((t) => {
          const y = m.t + ih - (t / top) * ih;
          return (
            <g key={t}>
              <line x1={m.l} x2={W - m.r} y1={y} y2={y} stroke={t === 0 ? C.axis : C.grid} strokeWidth={1} />
              <text x={m.l - 8} y={y + 4} textAnchor="end" className="tk">{o.axis(t)}</text>
            </g>
          );
        })}
        {o.data.map((d, i) => {
          if (!d.v) return null;
          const x = m.l + band * i + (band - bw) / 2;
          const h = Math.max((d.v / top) * ih, 2);
          const y = m.t + ih - h;
          const r = Math.min(4, bw / 2, h);
          return (
            <path
              key={i}
              className={`bar${hover != null && hover !== i ? " dim" : ""}`}
              fill={C.s1}
              d={`M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + h}Z`}
            />
          );
        })}
        {pts.length > 1 && (
          <polyline points={pts.join(" ")} fill="none" stroke={C.muted} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        )}
        {o.data.map((d, i) =>
          i % step === 0 ? (
            <text key={i} x={m.l + band * i + band / 2} y={H - 9} textAnchor="middle" className="tk">{d.label}</text>
          ) : null,
        )}
        {peak >= 0 && pv > 0 && (
          <text x={px} y={m.t + ih - (pv / top) * ih - 7} textAnchor="middle" className="pk">{o.peakFmt(pv)}</text>
        )}
        {o.data.map((d, i) => (
          <rect
            key={i}
            className="hit"
            x={m.l + band * i}
            y={m.t - 8}
            width={band}
            height={ih + 8}
            tabIndex={0}
            aria-label={d.aria}
            onPointerEnter={(e) => {
              setHover(i);
              tip.show(d.title, d.rows, e);
            }}
            onPointerMove={(e) => tip.show(d.title, d.rows, e)}
            onPointerLeave={() => {
              setHover(null);
              tip.hide();
            }}
            onFocus={(e) => {
              setHover(i);
              tip.show(d.title, d.rows, null, e.currentTarget);
            }}
            onBlur={() => {
              setHover(null);
              tip.hide();
            }}
          />
        ))}
      </svg>
    );
  }

  return (
    <div className="chart" ref={host} style={{ minHeight: H }}>
      {svg}
    </div>
  );
}

/* ---------- ranked horizontal bars ---------- */
type HItem = { label: string; v: number; count: number };
function HBars({ items, total }: { items: HItem[]; total: number }) {
  const tip = useContext(TipCtx);
  const mx = Math.max(1, ...items.map((i) => i.v));
  if (!items.length) return <p className="note">No successful donations in this period.</p>;
  return (
    <div className="hbs">
      {items.map((it) => {
        const pct = total ? (it.v / total) * 100 : 0;
        const rows = [{ c: C.s1, v: rupee(it.v), n: `${it.count} donations · ${pct.toFixed(1)}%` }];
        return (
          <div
            key={it.label}
            className="hb"
            tabIndex={0}
            aria-label={`${it.label}: ${rupee(it.v)}`}
            onPointerEnter={(e) => tip.show(it.label, rows, e)}
            onPointerMove={(e) => tip.show(it.label, rows, e)}
            onPointerLeave={tip.hide}
            onFocus={(e) => tip.show(it.label, rows, null, e.currentTarget)}
            onBlur={tip.hide}
          >
            <div className="l">{it.label}</div>
            <div className="a">
              <div className="b" style={{ "--r": it.v / mx } as React.CSSProperties} />
              <div className="v">
                <b>{rupee(it.v)}</b> · {Math.round(pct)}%
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function groupBy(rows: Row[], f: (r: Row) => string): HItem[] {
  const m = new Map<string, HItem>();
  rows.forEach((r) => {
    const k = f(r);
    const it = m.get(k) || { label: k, v: 0, count: 0 };
    it.v += r.amount;
    it.count++;
    m.set(k, it);
  });
  return [...m.values()].sort((a, b) => b.v - a.v);
}

/* ---------- dashboard ---------- */
export default function Dashboard({ rows, subs }: { rows: DashRow[]; subs: DashSub[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [period, setPeriod] = useState<Period>("all");
  const [purpose, setPurpose] = useState("all");
  const [mode, setMode] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [city, setCity] = useState("all");
  const [limit, setLimit] = useState(10);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [open, setOpen] = useState<string | null>(null);
  const [tip, setTip] = useState<TipState>(null);

  useEffect(() => setNow(new Date()), []);

  const tipApi = useMemo(
    () => ({
      show: (title: string, rows: TipRow[], e: React.PointerEvent | null, el?: Element) =>
        setTip(e ? { title, rows, x: e.clientX, y: e.clientY } : { title, rows, rect: el!.getBoundingClientRect() }),
      hide: () => setTip(null),
    }),
    [],
  );

  const DATA: Row[] = useMemo(
    () => rows.map((r) => ({ ...r, date: new Date(r.date) })).sort((a, b) => b.date.getTime() - a.date.getTime()),
    [rows],
  );
  const modes = useMemo(() => [...new Set(DATA.map((r) => r.mode))].sort(), [DATA]);
  const cities = useMemo(() => [...new Set(DATA.map((r) => cityName(r.city)))].sort(), [DATA]);

  if (!now) {
    return (
      <main>
        <div className="top"><div><h1>Donations overview</h1><p>Loading…</p></div></div>
      </main>
    );
  }

  const T = sod(now);
  const scoped = DATA.filter(
    (r) =>
      (purpose === "all" || r.purpose === purpose) &&
      (mode === "all" || r.mode === mode) &&
      (kind === "all" || (kind === "monthly") === r.monthly),
  );
  const rg = range(period, T);
  const okScoped = ok(scoped);
  const cur = within(okScoped, rg.cur);
  const allCur = within(scoped, rg.cur);
  const total = sum(cur);

  /* main chart buckets */
  const dm = new Map<string, { a: number; n: number }>();
  okScoped.forEach((r) => {
    const k = key(r.date);
    const x = dm.get(k) || { a: 0, n: 0 };
    x.a += r.amount;
    x.n++;
    dm.set(k, x);
  });
  const dsum = (d: Date) => dm.get(key(d)) || { a: 0, n: 0 };
  type B = { label: string; title: string; v: number | null; n: number; p: number | null; pn: number; prevTitle: string };
  const bk: B[] = [];
  if (period === "7d") {
    for (let i = 0; i < 7; i++) {
      const d = addDays(T, -6 + i);
      const c = dsum(d);
      const pr = dsum(addDays(d, -7));
      bk.push({ label: fDW.format(d).replace(",", ""), title: fDW.format(d), v: c.a, n: c.n, p: pr.a, pn: pr.n, prevTitle: fDW.format(addDays(d, -7)) });
    }
  } else if (period === "month") {
    const y = T.getFullYear();
    const m = T.getMonth();
    const dim = new Date(y, m + 1, 0).getDate();
    const pdim = new Date(y, m, 0).getDate();
    for (let j = 1; j <= dim; j++) {
      const d = new Date(y, m, j);
      const fut = d > T;
      const c = dsum(d);
      const pd = j <= pdim ? dsum(new Date(y, m - 1, j)) : null;
      bk.push({
        label: String(j),
        title: fD.format(d),
        v: fut ? null : c.a,
        n: fut ? 0 : c.n,
        p: pd ? pd.a : null,
        pn: pd ? pd.n : 0,
        prevTitle: j <= pdim ? fD.format(new Date(y, m - 1, j)) : "",
      });
    }
  } else if (period === "all") {
    const first = okScoped.length ? okScoped[okScoped.length - 1].date : T;
    const am: Record<string, { a: number; n: number }> = {};
    okScoped.forEach((r) => {
      const k = `${r.date.getFullYear()}-${r.date.getMonth()}`;
      am[k] = am[k] || { a: 0, n: 0 };
      am[k].a += r.amount;
      am[k].n++;
    });
    for (let d = new Date(first.getFullYear(), first.getMonth(), 1); d <= T; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const c = am[`${d.getFullYear()}-${d.getMonth()}`] || { a: 0, n: 0 };
      bk.push({ label: fMYs.format(d), title: fMY.format(d), v: c.a, n: c.n, p: null, pn: 0, prevTitle: "" });
    }
  } else {
    const yy = T.getFullYear();
    const mm: Record<number, { a: number; n: number }> = {};
    const pm: Record<number, { a: number; n: number }> = {};
    okScoped.forEach((r) => {
      const yr = r.date.getFullYear();
      const tg = yr === yy ? mm : yr === yy - 1 ? pm : null;
      if (!tg) return;
      const mo = r.date.getMonth();
      tg[mo] = tg[mo] || { a: 0, n: 0 };
      tg[mo].a += r.amount;
      tg[mo].n++;
    });
    for (let k = 0; k < 12; k++) {
      const fut = k > T.getMonth();
      const c = mm[k] || { a: 0, n: 0 };
      const p = pm[k] || { a: 0, n: 0 };
      const nm = fM.format(new Date(yy, k, 1));
      bk.push({ label: nm, title: `${nm} ${yy}`, v: fut ? null : c.a, n: c.n, p: p.a, pn: p.n, prevTitle: `${nm} ${yy - 1}` });
    }
  }
  const mainCols: Col[] = bk.map((d) => ({
    ...d,
    aria: `${d.title}: ${d.v == null ? "no data yet" : `${rupee(d.v)} from ${d.n} donations`}`,
    rows: [
      { c: C.s1, v: d.v == null ? "—" : rupee(d.v), n: `This period · ${d.n} donations` },
      ...(d.p != null ? [{ c: C.muted, v: rupee(d.p), n: `${d.prevTitle || "Comparison"} · ${d.pn} donations` }] : []),
    ],
  }));
  const firstDate = okScoped.length ? okScoped[okScoped.length - 1].date : T;
  const sub = { all: `${fMY.format(firstDate)} – ${fMY.format(T)}`, "7d": `${fD.format(addDays(T, -6))} – ${fD.format(T)}`, month: fMY.format(T), year: String(T.getFullYear()) }[period];

  /* gift size */
  const bands: [string, number, number][] = [
    ["<₹500", 0, 500],
    ["₹500–1K", 500, 1000],
    ["₹1–2.5K", 1000, 2500],
    ["₹2.5–5K", 2500, 5000],
    ["₹5–11K", 5000, 11000],
    ["₹11K+", 11000, 1e12],
  ];
  const giftCols: Col[] = bands.map(([label, lo, hi]) => {
    const r = cur.filter((x) => x.amount >= lo && x.amount < hi);
    return { label, title: label, v: r.length, n: r.length, aria: `${label}: ${r.length} donations`, rows: [{ c: C.s1, v: `${r.length} donations`, n: `${rupee(sum(r))} received` }] };
  });

  /* stats */
  const big = cur.reduce((m, r) => Math.max(m, r.amount), 0);
  const pend = allCur.filter((r) => r.status === "Pending").length;
  const fail = allCur.filter((r) => r.status === "Failed").length;
  const exp = allCur.filter((r) => r.status === "Expired").length;

  /* table */
  const ql = q.trim().toLowerCase();
  const fromD = from ? new Date(from + "T00:00:00") : null;
  const toD = to ? addDays(new Date(to + "T00:00:00"), 1) : null;
  const tableFiltered = Boolean(q.trim() || from || to || city !== "all" || status !== "all");
  const tableRows = scoped.filter(
    (r) =>
      (!fromD || r.date >= fromD) &&
      (!toD || r.date < toD) &&
      (city === "all" || cityName(r.city) === city) &&
      (status === "all" || r.status === status) &&
      (!ql ||
        r.name.toLowerCase().includes(ql) ||
        r.id.toLowerCase().includes(ql) ||
        r.city.toLowerCase().includes(ql) ||
        r.phone.includes(ql) ||
        r.email.toLowerCase().includes(ql) ||
        (r.gothram || "").toLowerCase().includes(ql) ||
        (r.paymentId || "").toLowerCase().includes(ql)),
  );
  const tableTotal = sum(ok(tableRows));
  const clearTable = () => {
    setQ("");
    setFrom("");
    setTo("");
    setCity("all");
    setStatus("all");
    setLimit(10);
  };
  const fileStem = `seva-donations-${from || "start"}-to-${to || key(T).replace(/-/g, "")}`;

  const reset = () => {
    setPurpose("all");
    setMode("all");
    setKind("all");
    setLimit(10);
  };

  const EXPORT_HEAD = ["Reference", "Type", "Date", "Donor", "Date of birth", "Gothram", "City", "Phone", "Email", "Purpose", "Purpose note", "Mode", "Amount (INR)", "Status", "Razorpay order", "Razorpay payment", "Razorpay subscription", "Failure reason"];
  const exportRows = () =>
    tableRows.map((r) => [r.id, r.monthly ? "Monthly" : "One-time", fStamp(r.date), r.name, r.dob, r.gothram, r.city, r.phone, r.email, r.purpose, r.purposeNote, r.mode, r.amount, r.status, r.orderId, r.paymentId, r.subscriptionId, r.failureReason]);
  const download = (blob: Blob, name: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const exportXlsx = () =>
    download(
      buildXlsx("Donations", EXPORT_HEAD, exportRows(), [12, 10, 17, 24, 13, 14, 16, 15, 28, 20, 20, 13, 13, 10, 22, 22, 22, 28]),
      `${fileStem}.xlsx`,
    );

  const exportCsv = () => {
    const cell = (v: unknown) => {
      let s = v == null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [EXPORT_HEAD.map(cell).join(","), ...exportRows().map((r) => r.map(cell).join(","))];
    download(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), `${fileStem}.csv`);
  };

  const pill = { Success: ["ok", "✓"], Pending: ["pe", "◔"], Failed: ["fa", "✕"], Expired: ["ex", "–"] } as const;
  const scopeParts = [purpose !== "all" && purpose, mode !== "all" && mode, kind !== "all" && (kind === "monthly" ? "Monthly" : "One-time")].filter(Boolean);

  return (
    <TipCtx.Provider value={tipApi}>
      <main>
        <div className="top">
          <div>
            <h1>Donations overview</h1>
            <p>Vedamata Seva Trust · internal view · As of {fD.format(now)}, {fT.format(now)}</p>
          </div>
          <div className="exports">
            <button className="btn fill" type="button" onClick={exportXlsx} title="Downloads the rows in the Donations table below">↓ Download Excel</button>
            <button className="btn" type="button" onClick={exportCsv}>↓ CSV</button>
          </div>
        </div>
        {!DATA.length && (
          <div className="banner">
            <b>No donations yet.</b> Donations made on the Seva Trust page will appear here as soon as they are created.
          </div>
        )}

        <div className="tiles" role="radiogroup" aria-label="Date range">
          {(Object.keys(PERIODS) as Period[]).map((p) => {
            const r = range(p, T);
            const c = within(okScoped, r.cur);
            const pr = within(okScoped, r.prev);
            return (
              <button
                key={p}
                type="button"
                className="tile"
                role="radio"
                aria-checked={period === p}
                onClick={() => {
                  setPeriod(p);
                  setLimit(10);
                }}
              >
                <div className="lab">{PERIODS[p].name}<i>✓</i></div>
                <div className="val">{rupee(sum(c))}</div>
                <div className="meta">
                  <span>{c.length.toLocaleString("en-IN")} donations</span>
                  {p === "all" ? (
                    <span style={{ opacity: 0.85 }}>since the first donation</span>
                  ) : (
                    <>
                      <Delta c={sum(c)} p={sum(pr)} cmp={PERIODS[p].cmp} />
                      <span style={{ opacity: 0.85 }}>vs {PERIODS[p].cmp}</span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="filters">
          <label>
            Purpose
            <select value={purpose} onChange={(e) => { setPurpose(e.target.value); setLimit(10); }}>
              <option value="all">All purposes</option>
              {PURPOSE_NAMES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>
            Payment mode
            <select value={mode} onChange={(e) => { setMode(e.target.value); setLimit(10); }}>
              <option value="all">All modes</option>
              {modes.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <label>
            Type
            <select value={kind} onChange={(e) => { setKind(e.target.value); setLimit(10); }}>
              <option value="all">One-time and monthly</option>
              <option value="once">One-time</option>
              <option value="monthly">Monthly auto-pay</option>
            </select>
          </label>
          <button className="rs" type="button" onClick={reset}>Reset filters</button>
          <span className="sc">{scopeParts.length ? `Filtered: ${scopeParts.join(" · ")}` : "Showing all purposes, modes and types"}</span>
        </div>

        <div className="grid">
          <section className="card c8" aria-labelledby="mt">
            <div className="ch">
              <div>
                <h2 id="mt">Donations received</h2>
                <p>{PERIODS[period].name} · {sub} · successful payments only</p>
              </div>
              <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                <div className="legend">
                  <span><i style={{ background: C.s1 }} />This period</span>
                  {period !== "all" && <span><i className="ln" style={{ background: C.muted }} />Comparison: {PERIODS[period].cmp}</span>}
                </div>
                <div className="view" role="group" aria-label="View">
                  <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>Chart</button>
                  <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
                </div>
              </div>
            </div>
            {view === "chart" ? (
              <ColChart
                key={period}
                data={mainCols}
                prev
                axis={rc}
                peakFmt={rc}
                labW={period === "month" ? 26 : period === "7d" ? 68 : period === "all" ? 52 : 40}
                aria={`Column chart of donations received, ${PERIODS[period].name}`}
              />
            ) : (
              <div className="chart">
                <div className="tvwrap">
                  <table className="tv">
                    <thead><tr><th>Period</th><th>Amount</th><th>Donations</th><th>Comparison</th></tr></thead>
                    <tbody>
                      {bk.map((d) => (
                        <tr key={d.title}>
                          <td>{d.title}</td>
                          <td>{d.v == null ? "—" : rupee(d.v)}</td>
                          <td>{d.v == null ? "—" : d.n}</td>
                          <td>{d.p == null ? "—" : rupee(d.p)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="stats">
              <div><small>Average gift</small><b>{cur.length ? rupee(total / cur.length) : "—"}</b></div>
              <div><small>Largest gift</small><b>{cur.length ? rupee(big) : "—"}</b></div>
              <div>
                <small>Donations</small>
                <b>{cur.length.toLocaleString("en-IN")}</b>
                {allCur.length ? <span>{Math.round((cur.length / allCur.length) * 100)}% payment success</span> : null}
              </div>
              <div>
                <small>Not completed</small>
                <b>{pend + fail + exp}</b>
                <span>{pend} pending · {fail} failed · {exp} expired</span>
              </div>
            </div>
          </section>

          <section className="card c4" aria-labelledby="tm">
            <div className="ch"><div><h2 id="tm">Payment mode</h2><p>Amount received by payment method</p></div></div>
            <HBars items={groupBy(cur, (r) => r.mode)} total={total} />
            <h2 style={{ fontSize: "1.05rem", margin: "26px 0 8px" }}>Top cities</h2>
            <HBars items={groupBy(cur, (r) => r.city.trim().replace(/\b\w/g, (c) => c.toUpperCase())).slice(0, 6)} total={total} />
          </section>

          <section className="card c6" aria-labelledby="tp">
            <div className="ch"><div><h2 id="tp">By purpose</h2><p>Amount received for each seva</p></div></div>
            <HBars items={groupBy(cur, (r) => r.purpose)} total={total} />
          </section>

          <section className="card c6" aria-labelledby="tg">
            <div className="ch"><div><h2 id="tg">Gift size</h2><p>Number of donations in each amount band</p></div></div>
            <ColChart key={`g-${period}`} data={giftCols} axis={String} peakFmt={String} height={250} left={36} labW={56} aria="Column chart of donations by gift size" />
          </section>

          <section className="card c12" aria-labelledby="tr">
            <div className="ch">
              <div>
                <h2 id="tr">Donations</h2>
                <p>
                  {tableRows.length.toLocaleString("en-IN")} donations {tableFiltered ? "matching the filters" : "since the start"} · {rupee(tableTotal)} received ·
                  newest first · click a row for details
                </p>
              </div>
            </div>
            <div className="tools tf">
                <input type="search" placeholder="Search name, phone, email, gothram or ID" aria-label="Search donations" value={q} onChange={(e) => { setQ(e.target.value); setLimit(10); }} />
                <label>
                  From
                  <input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setLimit(10); }} />
                </label>
                <label>
                  To
                  <input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setLimit(10); }} />
                </label>
                <select aria-label="City" value={city} onChange={(e) => { setCity(e.target.value); setLimit(10); }}>
                  <option value="all">All cities</option>
                  {cities.map((c) => <option key={c}>{c}</option>)}
                </select>
                <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setLimit(10); }}>
                  <option value="all">All statuses</option>
                  <option value="Success">Success</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                  <option value="Expired">Expired</option>
                </select>
                {tableFiltered && <button className="rs" type="button" onClick={clearTable}>Clear</button>}
            </div>
            <div className="tw">
              <table className="dt">
                <thead>
                  <tr><th>Date</th><th>Donor</th><th>City</th><th>Gothram</th><th>Purpose</th><th>Mode</th><th className="n">Amount</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {tableRows.slice(0, limit).map((r) => {
                    const [pc, pi] = pill[r.status];
                    const isOpen = open === r.id;
                    return [
                      <tr
                        key={r.id}
                        className={`row${isOpen ? " open" : ""}`}
                        tabIndex={0}
                        aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : r.id)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(isOpen ? null : r.id))}
                      >
                        <td>{fDT(r.date, T)}</td>
                        <td>{r.name}<span className="id">{r.id}</span></td>
                        <td>{r.city}</td>
                        <td>{r.gothram || "—"}</td>
                        <td>{r.purpose}{r.purposeNote ? <span className="id">{r.purposeNote}</span> : null}</td>
                        <td>{r.mode}</td>
                        <td className="n">{rupee(r.amount)}{r.monthly ? <span className="id">Monthly</span> : null}</td>
                        <td><span className={`pill ${pc}`}>{pi} {r.status}</span></td>
                      </tr>,
                      isOpen ? (
                        <tr key={r.id + "-d"} className="detail">
                          <td colSpan={8}>
                            <div className="kv">
                              <div><small>Date of birth</small><span>{r.dob ? fDOB.format(new Date(r.dob + "T00:00:00Z")) : "—"}</span></div>
                              <div><small>Phone</small><span>{r.phone}</span></div>
                              <div><small>Email</small><span>{r.email}</span></div>
                              <div><small>Started</small><span>{fDT(new Date(r.createdAt), T)}</span></div>
                              <div><small>Razorpay order</small><span>{r.orderId || "—"}</span></div>
                              <div><small>Razorpay payment</small><span>{r.paymentId || "—"}</span></div>
                              {r.monthly && <div><small>Razorpay subscription</small><span>{r.subscriptionId || "—"}</span></div>}
                              <div><small>Failure reason</small><span>{r.failureReason || "—"}</span></div>
                            </div>
                          </td>
                        </tr>
                      ) : null,
                    ];
                  })}
                  {!tableRows.length && (
                    <tr><td className="empty" colSpan={8}>No donations match these filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {tableRows.length > limit && (
              <div className="more">
                <button className="btn" type="button" onClick={() => setLimit(limit + 10)}>
                  Show more ({Math.min(10, tableRows.length - limit)} of {tableRows.length - limit} remaining)
                </button>
              </div>
            )}
          </section>

          <MonthlyDonors subs={subs} T={T} />
        </div>
      </main>
      <Tip tip={tip} />
    </TipCtx.Provider>
  );
}

/* ---------- monthly auto-pay donors ---------- */
const SUB_STATUS: Record<string, { label: string; cls: "ok" | "pe" | "fa" | "ex"; icon: string; live: boolean }> = {
  active: { label: "Active", cls: "ok", icon: "✓", live: true },
  authenticated: { label: "Active", cls: "ok", icon: "✓", live: true },
  pending: { label: "Retrying", cls: "pe", icon: "◔", live: true },
  paused: { label: "Paused", cls: "pe", icon: "Ⅱ", live: true },
  created: { label: "Awaiting approval", cls: "pe", icon: "◔", live: false },
  halted: { label: "Halted", cls: "fa", icon: "✕", live: false },
  failed: { label: "Failed", cls: "fa", icon: "✕", live: false },
  cancelled: { label: "Cancelled", cls: "ex", icon: "–", live: false },
  completed: { label: "Completed", cls: "ex", icon: "–", live: false },
  expired: { label: "Not approved", cls: "ex", icon: "–", live: false },
};
const subStatus = (s: string) => SUB_STATUS[s] || { label: s, cls: "ex" as const, icon: "–", live: false };

function MonthlyDonors({ subs, T }: { subs: DashSub[]; T: Date }) {
  const [show, setShow] = useState<"live" | "all">("live");
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const live = subs.filter((s) => subStatus(s.status).live);
  const committed = live.filter((s) => s.status !== "paused").reduce((a, s) => a + s.amount, 0);
  const list = show === "live" ? live : subs;

  return (
    <section className="card c12" aria-labelledby="tmd">
      <div className="ch">
        <div>
          <h2 id="tmd">Monthly donors</h2>
          <p>
            {live.length.toLocaleString("en-IN")} active auto-pay mandates · {rupee(committed)} per month · donors cancel from their UPI app
            or bank
          </p>
        </div>
        <div className="tools">
          <select aria-label="Show" value={show} onChange={(e) => { setShow(e.target.value as "live" | "all"); setLimit(10); }}>
            <option value="live">Active and retrying</option>
            <option value="all">All, including ended</option>
          </select>
        </div>
      </div>
      <div className="tw">
        <table className="dt">
          <thead>
            <tr><th>Started</th><th>Donor</th><th>City</th><th>Purpose</th><th className="n">Per month</th><th className="n">Debits</th><th>Next debit</th><th>Status</th></tr>
          </thead>
          <tbody>
            {list.slice(0, limit).map((s) => {
              const st = subStatus(s.status);
              const isOpen = open === s.id;
              return [
                <tr
                  key={s.id}
                  className={`row${isOpen ? " open" : ""}`}
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(isOpen ? null : s.id))}
                >
                  <td>{fDT(new Date(s.createdAt), T)}</td>
                  <td>{s.name}<span className="id">{s.id}</span></td>
                  <td>{s.city}</td>
                  <td>{s.purpose}{s.purposeNote ? <span className="id">{s.purposeNote}</span> : null}</td>
                  <td className="n">{rupee(s.amount)}</td>
                  <td className="n">{s.debits}<span className="id">{rupee(s.received)} received</span></td>
                  <td>{st.live && s.nextCharge ? fD.format(new Date(s.nextCharge)) : "—"}</td>
                  <td><span className={`pill ${st.cls}`}>{st.icon} {st.label}</span></td>
                </tr>,
                isOpen ? (
                  <tr key={s.id + "-d"} className="detail">
                    <td colSpan={8}>
                      <div className="kv">
                        <div><small>Phone</small><span>{s.phone}</span></div>
                        <div><small>Email</small><span>{s.email}</span></div>
                        <div><small>Mode</small><span>{s.mode || "—"}</span></div>
                        <div><small>Razorpay subscription</small><span>{s.subscriptionId || "—"}</span></div>
                        <div><small>Ended</small><span>{s.endedAt ? fDT(new Date(s.endedAt), T) : "—"}</span></div>
                      </div>
                    </td>
                  </tr>
                ) : null,
              ];
            })}
            {!list.length && (
              <tr><td className="empty" colSpan={8}>{show === "live" ? "No active monthly donors yet." : "No monthly donations yet."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {list.length > limit && (
        <div className="more">
          <button className="btn" type="button" onClick={() => setLimit(limit + 10)}>
            Show more ({Math.min(10, list.length - limit)} of {list.length - limit} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
