import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  Avatar,
  AppBar,
  Box,
  Button,
  Divider,
  MenuItem,
  MenuList,
  Paper,
  Popper,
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
  const [openMenu, setOpenMenu] = useState<
    "puzzles" | "vision" | "account" | null
  >(null);
  const [keyboardOpened, setKeyboardOpened] = useState(false);
  const [menuOffset, setMenuOffset] = useState(0);
  const closeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelScheduledClose = () => {
    if (closeTimeout.current !== null) {
      clearTimeout(closeTimeout.current);
      closeTimeout.current = null;
    }
  };

  const showMenu = (
    menu: "puzzles" | "vision" | "account",
    element: HTMLElement,
    fromKeyboard = false,
  ) => {
    cancelScheduledClose();
    const headerBottom = element
      .closest("header")
      ?.getBoundingClientRect().bottom;
    const triggerBottom = element.getBoundingClientRect().bottom;
    setMenuOffset(
      headerBottom === undefined ? 0 : headerBottom - triggerBottom,
    );
    setAnchorEl(element);
    setOpenMenu(menu);
    setKeyboardOpened(fromKeyboard);
  };

  const closeMenu = () => {
    cancelScheduledClose();
    setAnchorEl(null);
    setOpenMenu(null);
    setKeyboardOpened(false);
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimeout.current = setTimeout(closeMenu, 350);
  };

  const handleTriggerKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    menu: "puzzles" | "vision" | "account",
  ) => {
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      showMenu(menu, event.currentTarget, true);
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key === "Escape") {
      closeMenu();
      anchorEl?.focus();
    }
  };

  const triggerStyles = (menu: "puzzles" | "vision" | "account") => ({
    borderRadius: 0,
    px: 1.5,
    py: 1.5,
    my: -0.75,
    transition: "background 160ms ease, color 160ms ease",
    ...(openMenu === menu
      ? {
          background: "linear-gradient(120deg, #fffaf4 0%, #efdfce 100%)",
          color: "primary.dark",
        }
      : {}),
    "&:hover": {
      background: "linear-gradient(120deg, #fffaf4 0%, #efdfce 100%)",
      color: "primary.dark",
    },
  });

  const menuSurface = {
    minWidth: 210,
    border: 0,
    borderRadius: 0,
    background:
      "linear-gradient(135deg, #fffaf4 0%, #f6ecdf 68%, #efdfce 100%)",
    boxShadow: "0 10px 24px rgba(61, 38, 24, 0.22)",
    "& .MuiMenuList-root": { py: 0.5 },
    "& .MuiMenuItem-root": {
      minHeight: 40,
      borderRadius: 0,
      px: 2,
      "&:hover": {
        background:
          "linear-gradient(90deg, rgba(148, 96, 62, 0.18), rgba(245, 240, 233, 0.45))",
        color: "primary.dark",
      },
      "&.Mui-selected": {
        background:
          "linear-gradient(90deg, rgba(148, 96, 62, 0.2), rgba(245, 240, 233, 0.58))",
        color: "primary.dark",
        "&:hover": {
          background:
            "linear-gradient(90deg, rgba(148, 96, 62, 0.26), rgba(245, 240, 233, 0.7))",
        },
      },
    },
  };

  return (
    <>
      <AppBar position="static" component="header">
        <Toolbar sx={{ gap: 1, flexWrap: "wrap", minHeight: 0, py: 0 }}>
          <Button
            color="inherit"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            sx={{ mr: "auto", minWidth: 0, p: 0 }}
          >
            <Box
              component="img"
              src="/forks-over-pins-dark-mode.svg"
              alt="Forks Over Pins"
              sx={{
                display: "block",
                width: { xs: 160, sm: 195 },
                height: "auto",
              }}
            />
          </Button>
          <Stack
            direction="row"
            spacing={{ xs: 1.5, sm: 3 }}
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleClose}
            sx={{ flexWrap: "wrap", position: "relative" }}
          >
            <Button
              color="inherit"
              aria-haspopup="menu"
              aria-expanded={openMenu === "puzzles"}
              onMouseEnter={(event) => showMenu("puzzles", event.currentTarget)}
              onPointerDown={(event) => {
                if (event.pointerType === "touch") {
                  showMenu("puzzles", event.currentTarget);
                }
              }}
              onKeyDown={(event) => handleTriggerKeyDown(event, "puzzles")}
              sx={triggerStyles("puzzles")}
            >
              Checkmates in #
            </Button>
            <Button
              color="inherit"
              aria-haspopup="menu"
              aria-expanded={openMenu === "vision"}
              onMouseEnter={(event) => showMenu("vision", event.currentTarget)}
              onPointerDown={(event) => {
                if (event.pointerType === "touch") {
                  showMenu("vision", event.currentTarget);
                }
              }}
              onKeyDown={(event) => handleTriggerKeyDown(event, "vision")}
              sx={triggerStyles("vision")}
            >
              Vision Training
            </Button>
            <Button
              color="inherit"
              aria-label="Account menu for Guest"
              aria-haspopup="menu"
              aria-expanded={openMenu === "account"}
              onMouseEnter={(event) =>
                showMenu("account", event.currentTarget)
              }
              onPointerDown={(event) => {
                if (event.pointerType === "touch") {
                  showMenu("account", event.currentTarget);
                }
              }}
              onClick={(event) => showMenu("account", event.currentTarget)}
              onKeyDown={(event) => handleTriggerKeyDown(event, "account")}
              sx={{ ...triggerStyles("account"), display: "flex", gap: 1 }}
            >
              <Avatar
                aria-hidden="true"
                sx={{
                  width: 28,
                  height: 28,
                  bgcolor: "secondary.light",
                  color: "primary.dark",
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                G
              </Avatar>
              Guest
            </Button>
            <Popper
              open={openMenu !== null && anchorEl !== null}
              anchorEl={anchorEl}
              placement="bottom-end"
              disablePortal
              modifiers={[
                {
                  name: "offset",
                  options: { offset: [0, menuOffset] },
                },
              ]}
              sx={{ zIndex: 1201 }}
            >
              <Paper
                elevation={8}
                onMouseEnter={cancelScheduledClose}
                onMouseLeave={scheduleClose}
                sx={menuSurface}
              >
                <MenuList
                  autoFocus={keyboardOpened}
                  onKeyDown={handleMenuKeyDown}
                >
                  {openMenu === "puzzles" &&
                    SET_KEYS.map((key) => (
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
                  {openMenu === "vision" && (
                    <>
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
                    </>
                  )}
                  {openMenu === "account" && (
                    <>
                      <MenuItem onClick={closeMenu}>Profile</MenuItem>
                      <MenuItem onClick={closeMenu}>Settings</MenuItem>
                      <Divider component="li" />
                      <MenuItem onClick={closeMenu}>Sign out</MenuItem>
                    </>
                  )}
                </MenuList>
              </Paper>
            </Popper>
          </Stack>
        </Toolbar>
      </AppBar>

      <Stack
        spacing={0.25}
        sx={{
          alignItems: "center",
          py: { xs: 2, sm: 3 },
          px: 2,
          textAlign: "center",
        }}
      >
        <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
          <Box
            component="img"
            src="/forks-over-pins-light-mode.svg"
            alt="Forks Over Pins"
            sx={{
              display: "block",
              width: 240,
              maxWidth: "80vw",
              height: "auto",
            }}
          />
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Chess tactics and vision training
        </Typography>
      </Stack>
    </>
  );
}
