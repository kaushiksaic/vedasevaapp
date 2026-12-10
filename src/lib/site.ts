export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  name: "Vedamātā",
  org: "Sri Shankara Vedabhyasa Samithi",
  trust: "Vedamata Seva Trust",
  phone: "9650622344",
  email: "info@vedamata.in",
  /* Contact email shown on the policy pages (Terms, Privacy, Refund, Shipping, Contact). */
  policyEmail: "vedamataseva@gmail.com",
  city: "Secunderabad, Telangana",
  /* Full postal address of the Trust, shown on the Contact page and policies. Falls back to the city while empty. */
  address: "10/9A, 1st Floor, Janapriya Bungalow, Dowton Road, Macha Bolarum, Secunderabad – 500010, Telangana, India",
  logo: "https://vedamata.in/assets/logo.svg",
  founderImage: "https://vedamata.in/assets/vedamata_founder_img.png",
  galleryBase: "https://vedamata.in/assets/gallery/",
};

/* Placeholders shown on the Seva Trust page until the Trust shares the real values. */
export const TRUST_DETAILS = {
  registrationNo: "127/2026",
  pan: "",
  taxExemption: "",
  bank: { accountName: "", accountNo: "", ifsc: "", upi: "" },
  trustees: ["", "", ""],
};

/* Policy pages required by Razorpay; linked from every footer. */
export const POLICY_LINKS = [
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Cancellation & Refund" },
  { href: "/shipping-policy", label: "Shipping & Exchange" },
  { href: "/contact", label: "Contact Us" },
];
