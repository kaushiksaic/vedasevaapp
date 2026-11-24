import Link from "next/link";

export default function Footer(props: { text: string; links: { href: string; label: string }[] }) {
  return (
    <footer>
      <div className="wrap row">
        <div>{props.text}</div>
        <div>
          {props.links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
