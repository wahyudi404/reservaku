import Link from "next/link";
import type { SettingsDto } from "@/lib/types";
import { ThemeToggle } from "./ui";
import {
  CalendarCheckIcon,
  HomeIcon,
  ScissorsIcon,
  TicketIcon,
} from "./icons";

export type PublicPage = "home" | "services" | "my-bookings" | "booking";

export function PublicShell({
  settings,
  active,
  children,
}: {
  settings: SettingsDto;
  active: PublicPage;
  children: React.ReactNode;
}) {
  const nav = [
    { key: "home", href: "/", label: "Home", Icon: HomeIcon },
    { key: "services", href: "/services", label: "Services", Icon: ScissorsIcon },
    {
      key: "my-bookings",
      href: "/my-bookings",
      label: "My Bookings",
      Icon: TicketIcon,
    },
  ] as const;
  const bottomNav = [
    ...nav,
    { key: "booking", href: "/book", label: "Book", Icon: CalendarCheckIcon },
  ] as const;

  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-40 border-b"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl text-sm font-extrabold"
              style={{ background: "var(--btn-bg)", color: "var(--btn-text)" }}
            >
              {settings.logoInitial || settings.businessName.slice(0, 2)}
            </span>
            <span className="truncate text-lg font-extrabold">
              {settings.businessName}
            </span>
          </Link>
          <nav className="pill-nav pill-nav-desktop" aria-label="Main">
            {nav.map(({ key, href, label, Icon }) => (
              <Link
                key={key}
                href={href}
                className={active === key ? "active" : undefined}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 md:px-6 md:pt-8 md:pb-12">
        {children}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t md:hidden"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        aria-label="Main"
      >
        {bottomNav.map(({ key, href, label, Icon }) => (
          <Link
            key={key}
            href={href}
            className="flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold"
            style={{
              color:
                active === key ? "var(--accent-strong)" : "var(--dim)",
            }}
          >
            <Icon size={21} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PublicFooter({ settings }: { settings: SettingsDto }) {
  return (
    <footer
      className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-sm"
      style={{ borderColor: "var(--border)", color: "var(--dim)" }}
    >
      <span>
        © {new Date().getFullYear()} {settings.businessName}
        {settings.address ? ` · ${settings.address}` : ""}
      </span>
      <span>Online booking powered by Reservaku</span>
    </footer>
  );
}
