export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  name: "Vedamātā",
  org: "Sri Shankara Vedabhyasa Samithi",
  trust: "Vedamata Seva Trust",
  phone: "9716021144",
  email: "info@vedamata.in",
  city: "Delhi, India",
  logo: "https://vedamata.in/assets/logo.svg",
  founderImage: "https://vedamata.in/assets/vedamata_founder_img.png",
  galleryBase: "https://vedamata.in/assets/gallery/",
};

/* Placeholders shown on the Seva Trust page until the Trust shares the real values. */
export const TRUST_DETAILS = {
  registrationNo: "",
  pan: "",
  taxExemption: "",
  bank: { accountName: "", accountNo: "", ifsc: "", upi: "" },
  trustees: ["", "", ""],
};
