"use client";
import clsx from "clsx";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PrimaryAction } from "@/components/ui/PrimaryAction";
import { useActiveSection } from "@/hooks/useActiveSection";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeButton, ThemePicker } from "./ThemeSwitcher";

const LINKS = [
  { key: "features", href: "/#features", section: "features" },
  { key: "how", href: "/#how", section: "how" },
  { key: "security", href: "/#security", section: "security" },
  { key: "changelog", href: "/changelog", section: null },
  { key: "faq", href: "/#faq", section: "faq" },
] as const;
const SECTIONS = ["features", "how", "security", "faq"] as const;

const useScrolled = () =>
  useSyncExternalStore(
    (notify) => {
      addEventListener("scroll", notify, { passive: true });
      return () => removeEventListener("scroll", notify);
    },
    () => scrollY > 24,
    () => false,
  );

export function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const scrolled = useScrolled();
  const active = useActiveSection(SECTIONS, pathname === "/");
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onPointer = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onResize = () => innerWidth >= 1024 && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      removeEventListener("resize", onResize);
    };
  }, [open]);

  const isCurrent = (l: (typeof LINKS)[number]) => (l.section ? active === l.section : pathname.startsWith(l.href));
  return (
    <header ref={root} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={clsx(
          "mx-auto max-w-[1200px] rounded-[19px] border transition-[background-color,border-color,box-shadow] duration-300",
          scrolled || open
            ? "border-line2 bg-[var(--nav)] shadow-[var(--edge),0_16px_40px_-20px_rgba(0,0,0,.6)] backdrop-blur-xl backdrop-saturate-150"
            : "border-transparent",
        )}
      >
        <div className="flex h-[60px] items-center gap-2 pr-2 pl-3.5">
          <Link href="/" aria-label={t("home")} className="flex items-center gap-2.5 rounded-lg pr-2">
            <Image src="/brand/logo.webp" alt="" width={34} height={34} sizes="34px" loading="eager" />
            <span className="text-[1.0625rem] font-semibold tracking-[-0.025em]">FlowDesk</span>
          </Link>
          <nav aria-label={t("label")} className="mx-auto hidden lg:block">
            <ul className="flex">
              {LINKS.map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    aria-current={isCurrent(l) ? (l.section ? "location" : "page") : undefined}
                    className={clsx(
                      "relative flex h-11 items-center rounded-[10px] px-3.5 text-[0.9375rem] font-medium transition-colors after:absolute after:inset-x-3.5 after:bottom-1.5 after:h-0.5 after:origin-left after:rounded-full after:bg-primary after:transition-transform after:duration-300",
                      isCurrent(l) ? "text-ink after:scale-x-100" : "text-ink2 after:scale-x-0 hover:text-ink",
                    )}
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <LanguageSwitcher className="hidden sm:flex" />
            <div className="hidden sm:block">
              <ThemeButton />
            </div>
            <PrimaryAction className="ml-1 max-[479px]:hidden" />
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t("close") : t("open")}
              onClick={() => setOpen((o) => !o)}
              className="grid size-11 place-items-center rounded-[11px] hover:bg-glass2 lg:hidden"
            >
              {open ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
            </button>
          </div>
        </div>
        <div
          id="mobile-menu"
          inert={!open}
          className={clsx(
            "grid transition-[grid-template-rows,visibility] duration-300 ease-flow lg:hidden",
            open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <nav aria-label={t("label")} className="border-t border-line px-2 py-2">
              <ul>
                {LINKS.map((l) => (
                  <li key={l.key}>
                    <Link href={l.href} onClick={() => setOpen(false)} className="flex min-h-13 items-center rounded-xl px-3 text-xl font-medium tracking-[-0.02em] active:bg-glass2">
                      {t(l.key)}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="px-1 pt-2 min-[480px]:hidden" onClick={() => setOpen(false)}>
                <PrimaryAction large className="w-full" />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line px-1 pt-3 pb-1 sm:hidden">
                <ThemePicker name="theme-mobile" />
                <LanguageSwitcher />
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
