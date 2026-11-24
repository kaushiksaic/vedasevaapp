import { SITE } from "@/lib/site";
import FallbackImg from "./FallbackImg";

export default function Logo() {
  return <FallbackImg src={SITE.logo} alt="Vedamātā" height={38} fallback={<span className="mark">ॐ</span>} />;
}
