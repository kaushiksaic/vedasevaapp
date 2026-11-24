import RevealObserver from "@/components/site/RevealObserver";
import "./site.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      {children}
      <RevealObserver />
    </div>
  );
}
