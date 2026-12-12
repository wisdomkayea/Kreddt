import { KreddtLogo } from "@/components/kreddt-logo";

const footerColumns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#main" },
      { label: "Contact", href: "mailto:support@kreddt.com" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "#" },
      { label: "Terms", href: "#" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-14 md:flex-row md:justify-between lg:px-8">
        <div className="max-w-xs">
          <KreddtLogo />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Installment payment management for vendors and the customers they
            serve.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-12 gap-y-8 sm:grid-cols-3"
        >
          {footerColumns.map((column) => (
            <div key={column.title}>
              <p className="font-heading text-sm font-semibold text-foreground">
                {column.title}
              </p>
              <ul className="mt-4 flex flex-col gap-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-muted-foreground lg:px-8">
          © {new Date().getFullYear()} Kreddt. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
