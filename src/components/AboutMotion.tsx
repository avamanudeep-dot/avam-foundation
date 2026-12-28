"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Sections fade up as they are scrolled to, and the big number counts up once.
// Without JavaScript, or with motion turned off on the device, everything is simply shown.
export default function AboutMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        const el = target as HTMLElement;
        el.style.opacity = el.style.translate = "";
        const end = Number(el.dataset.count);
        if (!end) continue;
        const started = performance.now();
        const step = (now: number) => {
          const part = Math.min(1, (now - started) / 1400);
          el.textContent = `${Math.round(end * (1 - (1 - part) ** 3))}+`;
          if (part < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const el of root.current!.querySelectorAll<HTMLElement>("[data-reveal], [data-count]")) {
      // only what is still below the screen is hidden, so nothing on view blinks
      if (el.hasAttribute("data-reveal") && el.getBoundingClientRect().top > innerHeight) {
        el.style.opacity = "0";
        el.style.translate = "0 24px";
        el.style.transition = "opacity .7s ease, translate .7s ease";
      }
      seen.observe(el);
    }
    return () => seen.disconnect();
  }, []);
  return <div ref={root}>{children}</div>;
}
