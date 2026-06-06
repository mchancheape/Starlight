"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

export default function LandingPage() {
  const reduceMotion = useReducedMotion();
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-20">
      {/* Soft sky wash behind everything */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 100%, #ffe9b8 0%, #fff8ec 55%, #fff8ec 100%)",
        }}
      />

      {/* The rising sun */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -z-10 h-[60vmin] w-[60vmin] rounded-full"
        style={{
          bottom: "-18vmin",
          background:
            "radial-gradient(circle at 50% 50%, #ffd24a 0%, #ff9e3d 45%, rgba(255,107,74,0.35) 72%, rgba(255,107,74,0) 78%)",
          filter: "blur(2px)",
        }}
        initial={{ y: "40vmin", opacity: 0, scale: 0.85 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Sun glow halo that breathes */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -z-10 h-[26vmin] w-[26vmin] rounded-full"
        style={{
          bottom: "12vmin",
          background:
            "radial-gradient(circle, rgba(255,210,74,0.55) 0%, rgba(255,210,74,0) 70%)",
        }}
        initial={{ opacity: 0 }}
        animate={reduceMotion ? { opacity: 0.55 } : { opacity: [0.4, 0.75, 0.4] }}
        transition={
          reduceMotion
            ? { duration: 0.6, delay: 1.6 }
            : { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.6 }
        }
      />

      <div className="flex flex-col items-center text-center">
        {/* Wordmark rises and opens */}
        <motion.h1
          className="text-sunrise font-display text-6xl font-semibold tracking-tight sm:text-7xl md:text-8xl"
          initial={{ y: 48, opacity: 0, letterSpacing: "0.18em", filter: "blur(8px)" }}
          animate={{ y: 0, opacity: 1, letterSpacing: "-0.01em", filter: "blur(0px)" }}
          transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
        >
          Starlight
        </motion.h1>

        <motion.p
          className="mt-6 font-display text-2xl italic text-foreground/80 sm:text-3xl"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: "easeOut", delay: 2.1 }}
        >
          Ready to shine?
        </motion.p>

        <motion.p
          className="mt-5 max-w-md text-base text-muted sm:text-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, ease: "easeOut", delay: 2.6 }}
        >
          Your personal interview coach. Upload your CV, choose the job you
          want, and practise answering — with live STAR-L feedback on every
          response.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 3.1 }}
        >
          <Link
            href="/start"
            className="group mt-10 inline-flex items-center gap-2 rounded-full px-8 py-4 text-lg font-medium text-white shadow-lg shadow-sun-coral/30 transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-4 focus-visible:ring-sun-yellow/60"
            style={{
              background:
                "linear-gradient(100deg, #ff9e3d 0%, #ff6b4a 55%, #e8413a 100%)",
            }}
          >
            Begin your prep
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
