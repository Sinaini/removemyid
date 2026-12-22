import { useEffect, useRef } from "react";

/** Large tagline whose words light up one by one as they scroll past. */
export default function TaglineReveal({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const words = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-word]") ?? []);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      words.forEach((w) => (w.style.opacity = "1"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).style.opacity = "1";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -35% 0px" }
    );
    words.forEach((w) => io.observe(w));
    return () => io.disconnect();
  }, []);

  return (
    <p
      ref={ref}
      className="mx-auto max-w-[680px] text-center text-4xl font-semibold tracking-tight text-ink-50 [text-wrap:balance] sm:text-5xl"
    >
      {text.split(" ").map((word, i) => (
        <span
          key={i}
          data-word
          style={{ opacity: 0.3 }}
          className="transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          {word}{" "}
        </span>
      ))}
    </p>
  );
}
