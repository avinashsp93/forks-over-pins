import type { ReactNode } from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';

type TrainingLayoutProps = {
  title: string;
  description: string;
  streak: number;
  status: string;
  board: ReactNode;
  boardFooter?: ReactNode;
  children: ReactNode;
};

export function TrainingLayout({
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
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.2fr) minmax(320px, 0.8fr)' },
        gap: 3,
        width: '100%',
        maxWidth: 1200,
        mx: 'auto',
        alignItems: 'start',
      }}
    >
      <Paper elevation={3} sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 } }}>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={`Streak: ${streak}`} color="primary" />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              {status}
            </Typography>
          </Stack>
          <Box sx={{ width: '100%', maxWidth: 560, mx: 'auto' }}>{board}</Box>
          {boardFooter}
        </Stack>
      </Paper>

      <Paper elevation={3} sx={{ minWidth: 0, p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>
          </Box>
          {children}
        </Stack>
      </Paper>
    </Box>
  );
}
