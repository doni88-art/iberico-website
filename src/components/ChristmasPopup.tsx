"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useLanguage, type Lang } from "@/lib/i18n";
import { ShimmerButton } from "./ShimmerButton";

// Seasonal greeting + Christmas menu. Shown until the end of 27 Dec 2026
// (Vietnam time), once per visitor per day. `?christmas` forces it.
const SHOW_UNTIL = new Date("2026-12-28T00:00:00+07:00").getTime();
const SEEN_KEY = "iberico:christmas-seen";
const SEEN_EVERY_MS = 24 * 60 * 60 * 1000;

const COPY: Record<
  Lang,
  { tabCover: string; tabMenu: string; cta: string; later: string; close: string }
> = {
  en: {
    tabCover: "Feliz Navidad",
    tabMenu: "Menu",
    cta: "Reserve a table",
    later: "Maybe later",
    close: "Close",
  },
  vi: {
    tabCover: "Feliz Navidad",
    tabMenu: "Thực đơn",
    cta: "Đặt bàn",
    later: "Để sau",
    close: "Đóng",
  },
  es: {
    tabCover: "Feliz Navidad",
    tabMenu: "Menú",
    cta: "Reservar mesa",
    later: "Quizá luego",
    close: "Cerrar",
  },
  zh: {
    tabCover: "Feliz Navidad",
    tabMenu: "菜单",
    cta: "预订餐桌",
    later: "稍后再说",
    close: "关闭",
  },
};

const ALT = {
  cover:
    "Feliz Navidad from IBÉRICO — Menú de Navidad, 24, 25, 31 December 2026 and 1 January 2027, 899k++ VND per person including a glass of sparkling wine",
  menu:
    "Menú de Navidad: appetizers (tabla mixta Ibérico, gilda de pulpo, cono de paté de pato, croqueta de cecina), starter, main and dessert to choose, 899k++ VND per person",
};

export function ChristmasPopup() {
  const { lang } = useLanguage();
  const c = COPY[lang] ?? COPY.en;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"cover" | "menu">("cover");
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const skipRestore = useRef(false);

  const close = useCallback(() => setOpen(false), []);

  // Decide after mount so server and first client render agree.
  useEffect(() => {
    if (Date.now() >= SHOW_UNTIL) return;
    const forced = new URLSearchParams(window.location.search).has("christmas");
    try {
      const last = Number(window.localStorage.getItem(SEEN_KEY) ?? 0);
      if (!forced && Date.now() - last < SEEN_EVERY_MS) return;
    } catch {}
    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        window.localStorage.setItem(SEEN_KEY, String(Date.now()));
      } catch {}
    }, forced ? 300 : 2500);
    return () => window.clearTimeout(timer);
  }, []);

  // While open: lock scroll, trap focus, Esc closes, restore focus on close.
  useEffect(() => {
    if (!open) return;
    lastFocused.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const card = cardRef.current;
    card?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab" || !card) return;
      const f = card.querySelectorAll<HTMLElement>(
        'button, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (!card.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      if (
        !skipRestore.current &&
        lastFocused.current &&
        document.contains(lastFocused.current)
      ) {
        lastFocused.current.focus();
      }
      skipRestore.current = false;
    };
  }, [open, close]);

  const onReserve = () => {
    skipRestore.current = true;
    setOpen(false);
    document
      .getElementById("reserve")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const tabs = [
    { id: "cover" as const, label: c.tabCover },
    { id: "menu" as const, label: c.tabMenu },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={close}
        >
          <motion.div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-label="Feliz Navidad — Menú de Navidad"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[96vh] w-full max-w-md flex-col items-center rounded-sm border border-gold/30 bg-ink px-4 pb-4 pt-3 text-cream shadow-2xl outline-none"
          >
            <button
              type="button"
              onClick={close}
              aria-label={c.close}
              className="absolute right-1.5 top-1.5 flex h-11 w-11 cursor-pointer items-center justify-center text-cream/60 transition-colors hover:text-cream"
            >
              <X size={20} />
            </button>

            <div
              role="tablist"
              className="mb-3 flex w-full gap-1 pr-10 text-[10px] font-semibold uppercase tracking-[0.08em]"
            >
              {tabs.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === tb.id}
                  onClick={() => setTab(tb.id)}
                  className={`min-h-9 cursor-pointer whitespace-nowrap rounded-full px-2.5 transition-colors ${
                    tab === tb.id
                      ? "bg-gold text-ink"
                      : "text-cream/65 hover:text-cream"
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            <div className="flex min-h-0 w-full justify-center">
              <Image
                key={tab}
                src={
                  tab === "cover"
                    ? "/images/christmas/feliz-navidad.jpg"
                    : "/images/christmas/menu-de-navidad.jpg"
                }
                alt={tab === "cover" ? ALT.cover : ALT.menu}
                width={1425}
                height={2000}
                priority
                unoptimized
                className="max-h-[68vh] w-auto rounded-sm"
              />
            </div>

            <div className="mt-4 flex flex-col items-center gap-1">
              <ShimmerButton
                type="button"
                variant="wine"
                onClick={onReserve}
                className="min-w-[200px]"
              >
                {c.cta}
              </ShimmerButton>
              <button
                type="button"
                onClick={close}
                className="min-h-11 cursor-pointer text-xs uppercase tracking-[0.1em] text-cream/55 transition-colors hover:text-cream/90"
              >
                {c.later}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
