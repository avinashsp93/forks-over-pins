import { useState } from "react";
import {
  AppBar,
  Button,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { PUZZLE_SET_LABELS } from "../../types/puzzle";
import type { PuzzleSetKey } from "../../types/puzzle";

type TrainingView = "checkmates" | "guarding" | "arrange" | "replicate";
type HeaderProps = {
  activeSet: PuzzleSetKey;
  onSelectSet: (set: PuzzleSetKey) => void;
  activeView: TrainingView;
  onSelectView: (view: TrainingView) => void;
};

const SET_KEYS: PuzzleSetKey[] = ["mate_in_1", "mate_in_2", "mate_in_3"];

export function Header({
  activeSet,
  onSelectSet,
  activeView,
  onSelectView,
}: HeaderProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [openMenu, setOpenMenu] = useState<"puzzles" | "vision" | null>(null);

  const toggleMenu = (menu: "puzzles" | "vision", element: HTMLElement) => {
    if (openMenu === menu) {
      setAnchorEl(null);
      setOpenMenu(null);
      return;
    }
    setAnchorEl(element);
    setOpenMenu(menu);
  };

  const closeMenu = () => {
    setAnchorEl(null);
    setOpenMenu(null);
  };

  return (
    <>
      <AppBar position="static" component="header">
        <Toolbar sx={{ gap: 1, flexWrap: "wrap" }}>
          <Button
            color="inherit"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            sx={{ mr: "auto", fontSize: "1.15rem", fontWeight: 800 }}
          >
            FORKS OVER PINS
          </Button>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
            <Button
              color="inherit"
              aria-haspopup="menu"
              aria-expanded={openMenu === "puzzles"}
              onClick={(event) => toggleMenu("puzzles", event.currentTarget)}
            >
              Checkmates in #
            </Button>
            <Button
              color="inherit"
              aria-haspopup="menu"
              aria-expanded={openMenu === "vision"}
              onClick={(event) => toggleMenu("vision", event.currentTarget)}
            >
              Vision Training
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={anchorEl}
        open={openMenu === "puzzles"}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {SET_KEYS.map((key) => (
          <MenuItem
            key={key}
            selected={key === activeSet}
            onClick={() => {
              onSelectSet(key);
              closeMenu();
            }}
          >
            {PUZZLE_SET_LABELS[key]}
          </MenuItem>
        ))}
      </Menu>

      <Menu
        anchorEl={anchorEl}
        open={openMenu === "vision"}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          selected={activeView === "guarding"}
          onClick={() => {
            onSelectView("guarding");
            closeMenu();
          }}
        >
          Who&apos;s Guarding Whom
        </MenuItem>
        <MenuItem
          selected={activeView === "arrange"}
          onClick={() => {
            onSelectView("arrange");
            closeMenu();
          }}
        >
          Arrange what you saw
        </MenuItem>
        <MenuItem
          selected={activeView === "replicate"}
          onClick={() => {
            onSelectView("replicate");
            closeMenu();
          }}
        >
          Replicate moves
        </MenuItem>
      </Menu>

      <Stack
        spacing={0.25}
        sx={{ alignItems: "center", py: { xs: 2, sm: 3 }, px: 2, textAlign: "center" }}
      >
        <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
          Forks Over Pins
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Chess tactics and vision training
        </Typography>
      </Stack>
    </>
  );
}
