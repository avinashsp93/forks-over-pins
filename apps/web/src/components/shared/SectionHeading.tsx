import type { ReactNode } from "react";
import { Typography } from "@mui/material";

type SectionHeadingProps = {
  children: ReactNode;
  className?: string;
};

export function SectionHeading({
  children,
  className,
}: SectionHeadingProps) {
  return (
    <Typography
      variant="overline"
      color="text.secondary"
      className={className}
    >
      {children}
    </Typography>
  );
}
