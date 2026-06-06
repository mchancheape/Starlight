"use client";

import { motion } from "framer-motion";
import { STARL_KEYS, STARL_LABELS, type StarlScores } from "@/lib/types";

/**
 * The five STAR-L elements. Each lights up with a golden yellow tick when
 * present; absent ones stay muted. Ticks animate in sequence when `animate`.
 */
export default function StarlTicks({
  scores,
  animate = true,
  size = "md",
}: {
  scores: StarlScores;
  animate?: boolean;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-8 w-8 text-sm" : "h-11 w-11 text-base";

  return (
    <div className="flex flex-wrap items-start gap-3">
      {STARL_KEYS.map((key, i) => {
        const present = scores[key]?.present;
        return (
          <motion.div
            key={key}
            className="flex flex-col items-center gap-1"
            initial={animate ? { scale: 0.6, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: animate ? i * 0.18 : 0, type: "spring", stiffness: 260, damping: 18 }}
          >
            <div
              className={`flex ${dim} items-center justify-center rounded-full font-semibold ${
                present
                  ? "text-[#5a3a10]"
                  : "border border-border bg-surface text-muted"
              }`}
              style={
                present
                  ? {
                      background:
                        "radial-gradient(circle at 35% 30%, #ffe07a 0%, #ffd24a 55%, #ffb52e 100%)",
                      boxShadow: "0 2px 10px rgba(255,178,46,0.45)",
                    }
                  : undefined
              }
              aria-label={`${STARL_LABELS[key]}: ${present ? "present" : "missing"}`}
            >
              {present ? "✓" : STARL_LABELS[key][0]}
            </div>
            <span
              className={`text-xs ${present ? "font-medium text-foreground" : "text-muted"}`}
            >
              {STARL_LABELS[key]}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
