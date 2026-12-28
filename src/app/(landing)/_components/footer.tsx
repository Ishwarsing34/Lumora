import { Logo } from "@/components/globals/logo";
import { NAV_LINKS } from "@/config/nav";
import { siteConfig } from "@/config/site";
import Link from "next/link";

const links: { name: string; href: string }[] = [
  ...NAV_LINKS.map((l) => ({ name: l.name, href: l.link })),
  { name: "Agent results", href: "/results" },
  { name: "Sign in", href: "/signin" },
  ...(siteConfig.sourceUrl
    ? [{ name: "Source", href: siteConfig.sourceUrl }]
    : []),
];

const Footer = () => (
  <footer className="slab border-t-[1.5px] border-line">
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-4 py-12 sm:px-8">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-7 gap-y-3 font-bold">
            {links.map((l) => (
              <li key={l.name}>
                <Link
                  href={l.href}
                  className="decoration-lamp decoration-[3px] underline-offset-[6px] hover:underline"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="text-sm text-slab-muted">
        © {new Date().getFullYear()} {siteConfig.name}. Open source under
        AGPL-3.0.
      </p>
    </div>
  </footer>
);

export default Footer;
