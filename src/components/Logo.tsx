import Image from "next/image";

interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 40, className = "" }: LogoProps) {
  return (
    <Image
      src="/assets/tgenai_logo.jpeg"
      alt="TGenAI Logo"
      width={size}
      height={size}
      className={`object-contain rounded-lg ${className}`}
    />
  );
}
