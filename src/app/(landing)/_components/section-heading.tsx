import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  color?: string;
  children?: React.ReactNode;
};

export const SectionHeading = ({
  id,
  eyebrow,
  title,
  accent,
  color = "text-aurora-violet",
  children,
}: Props) => (
  <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
    <p className={cn("text-sm font-semibold", color)}>{eyebrow}</p>
    <h2
      id={id}
      className="text-balance text-4xl font-bold tracking-tight sm:text-5xl"
    >
      {title}{" "}
      <span className="text-aurora inline-block pr-1 font-serif font-normal italic">
        {accent}
      </span>
    </h2>
    {children && (
      <p className="text-pretty text-base text-muted-foreground sm:text-lg">
        {children}
      </p>
    )}
  </Reveal>
);
