"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

export interface RevealProps {
  children: ReactNode;
  /** Retraso en ms para escalonar hermanos. */
  delay?: number;
  as?: ElementType;
  className?: string;
}

/**
 * Aparece (fade + translate-y) al entrar en el viewport, una sola vez.
 * Sin JS o con prefers-reduced-motion el contenido se ve de inmediato (ver .reveal en globals.css).
 */
export function Reveal({ children, delay = 0, as: Tag = "div", className }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-in={shown}
      className={`reveal ${className ?? ""}`}
      style={delay ? ({ transitionDelay: `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
