"use client";

import Image from "next/image";

interface AnimatedLogoProps {
  size?: number;
  className?: string;
}

export default function AnimatedLogo({
  size = 42,
  className = "",
}: AnimatedLogoProps) {
  return (
    <Image
      src="/assets/tgenai_logo.jpeg"
      alt="TGenAI Logo"
      width={size}
      height={size}
      priority
      className={`object-contain rounded-lg ${className}`}
    />
  );
}
