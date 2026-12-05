"use client";

import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";

interface ShinyButtonProps {
  href: string;
  label: string;
}

export default function ShinyButton({ href, label }: ShinyButtonProps) {
  return (
    <LazyMotion features={domAnimation}>
    <div className="hidden lg:flex gap-4 mb-4 w-full justify-center md:justify-start">
      <div className="relative group">
        <Link
          href={href}
          className="relative inline-block p-px font-semibold leading-6 text-white bg-gray-800 cursor-pointer rounded-xl transition-transform duration-300 ease-in-out hover:scale-105 active:scale-95 overflow-hidden"
        >
          <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2C7EF8] via-[#A146E6] to-[#F63689] p-[2px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"></span>

          <span className="relative z-10 block px-6 py-3 rounded-xl bg-gray-950">
            {label}
          </span>

          <m.span
            className="absolute -inset-y-12 -inset-x-4 bg-gradient-to-tr from-transparent via-white/40 to-transparent rotate-12"
            initial={{ x: "-150%" }}
            animate={{ x: ["-150%", "150%"] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatType: "loop",
              ease: "linear",
            }}
          />
        </Link>
      </div>
    </div>
    </LazyMotion>
  );
}
