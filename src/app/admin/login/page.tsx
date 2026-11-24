import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { getAdmin } from "@/lib/auth";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");

  return (
    <div className="alog">
      <aside className="side">
        <div className="brand">
          <span className="mark">ॐ</span>
          <span>
            <b>{SITE.trust}</b>
            <small>Internal admin</small>
          </span>
        </div>
        <div>
          <div className="leafcard">
            <div className="deva">सेवा परमो धर्मः</div>
            <p>Every donation received here sustains free Vedic education. Handle donor details with care.</p>
          </div>
          <h2>Stewardship, recorded with care.</h2>
          <p className="sub">Sign in to review donations received by the Trust.</p>
        </div>
        <div className="foot">Authorised trust staff only. Activity on this portal may be logged.</div>
      </aside>

      <main>
        <div className="box">
          <div className="tag">Admin portal</div>
          <LoginForm supportEmail={SITE.email} />
          <div className="note">
            Access is limited to authorised trustees and staff. If you cannot sign in, contact the Trust administrator.
          </div>
          <Link className="back" href="/seva-trust">← Back to Seva Trust website</Link>
        </div>
      </main>
    </div>
  );
}
