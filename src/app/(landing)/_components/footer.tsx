import { siteConfig } from "@/config/site";
import Image from "next/image";
import Link from "next/link";

const links: { name: string; href: string }[] = [
  { name: "What it does", href: "#what-it-does" },
  { name: "How to start", href: "#how-it-works" },
  { name: "Privacy", href: "#privacy" },
  { name: "FAQ", href: "#faq" },
  { name: "Sign in", href: "/signin" },
  ...(siteConfig.sourceUrl
    ? [{ name: "Source", href: siteConfig.sourceUrl }]
    : []),
];

const Footer = () => {
  return (
    <footer className="relative border-t border-border/70">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col gap-8 px-4 py-12 lg:px-20">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-xs">
            <Link href="/" className="inline-flex items-center gap-2">
              <Image src="/logo.svg" width={26} height={26} alt="" />
              <span className="text-lg font-bold tracking-tight">Lumora</span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              See how many people visit your website, how they found it and what
              they like.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {links.map((l) => (
                <li key={l.name}>
                  <Link
                    href={l.href}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col justify-between gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. Open source under
            AGPL-3.0.
          </p>
          <p className="font-mono">Built with Next.js · Prisma · Postgres</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
