"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "./Logo";

export type NavLink = { href: string; label: string; className?: string };

export default function Header(props: { homeHref: string; title: string; subtitle: string; links: NavLink[] }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="wrap nav">
        <Link className="brand" href={props.homeHref} aria-label="Vedamātā home">
          <Logo />
          <span>
            <b>{props.title}</b>
            <small>{props.subtitle}</small>
          </span>
        </Link>
        <nav aria-label="Main">
          <ul id="menu" className={open ? "open" : undefined}>
            {props.links.map((l) => (
              <li key={l.href}>
                <Link className={l.className} href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <button className="menu" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          Menu
        </button>
      </div>
    </header>
  );
}
