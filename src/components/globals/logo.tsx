import { cn } from "@/lib/utils";
import Image from "next/image";

export const Logo = ({
  size = 30,
  className,
}: {
  size?: number;
  className?: string;
}) => (
  <span className={cn("flex items-center gap-2.5", className)}>
    <Image src="/logo.svg" width={size} height={size} alt="" priority />
    <span className="text-xl font-bold tracking-[-0.03em]">Lumora</span>
  </span>
);
