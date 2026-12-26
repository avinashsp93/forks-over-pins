import type { ReactNode } from "react";
import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import "./TrainingLayout.css";

type TrainingLayoutProps = {
  className?: string;
  title: string;
  description: string;
  streak: number;
  status: string;
  board: ReactNode;
  boardFooter?: ReactNode;
  children: ReactNode;
};

export function TrainingLayout({
  className,
  title,
  description,
  streak,
  status,
  board,
  boardFooter,
  children,
}: TrainingLayoutProps) {
  return (
    <Box
      component="section"
      className={["training-layout", className].filter(Boolean).join(" ")}
    >
      <Paper elevation={0} className="training-layout__surface training-layout__board">
        <Stack spacing={2}>
          <Stack direction="row" className="training-layout__board-meta">
            <Chip label={`Streak: ${streak}`} color="primary" />
            <Typography
              variant="body2"
              color="text.secondary"
              className="training-layout__status"
            >
              {status}
            </Typography>
          </Stack>
          <Box className="training-layout__board-content">{board}</Box>
          {boardFooter}
        </Stack>
      </Paper>

      <Paper elevation={0} className="training-layout__surface training-layout__details">
        <Stack spacing={2}>
          <Box>
            <Typography
              variant="h5"
              component="h1"
              className="training-layout__title"
            >
              {title}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              className="training-layout__description"
            >
              {description}
            </Typography>
          </Box>
          {children}
        </Stack>
      </Paper>
    </Box>
  );
}
