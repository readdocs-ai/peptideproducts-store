import { SUPPORT_PHONE_NUMBER } from "@/lib/supportWhatsApp";

export const brand = {
  name: "Peptide Products",
  tagline: "Premium UK research peptide supplier",
  description:
    "UK supplier of research peptides and laboratory compounds. Explore antioxidant, regenerative, hydration, and retatrutide-related products with secure checkout and documentation available on selected lines.",
  domain: "peptideproducts.co.uk",
  phone: SUPPORT_PHONE_NUMBER,
  wholesale: "Wholesale enquiries welcome",
  supportEmail: "info@peptideproducts.co.uk",
} as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/research-peptides", label: "Research" },
  { href: "/quality-assurance", label: "Quality" },
  { href: "/wholesale", label: "Wholesale" },
  { href: "/contact", label: "Contact" },
] as const;