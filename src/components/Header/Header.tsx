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
import "./Header.css";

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

  const triggerClassName = (menu: "puzzles" | "vision" | "account") =>
    [
      "header__nav-trigger",
      openMenu === menu ? "header__nav-trigger--open" : "",
      menu === "account" ? "header__account-trigger" : "",
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <>
      <AppBar position="static" component="header">
        <Toolbar className="header__toolbar">
          <Button
            color="inherit"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="header__brand-button"
          >
            <Box
              component="img"
              src="/forks-over-pins-dark-mode.svg"
              alt="Forks Over Pins"
              className="header__brand-image"
            />
          </Button>
          <Stack
            direction="row"
            className="header__nav"
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleClose}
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
              className={triggerClassName("puzzles")}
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
              className={triggerClassName("vision")}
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
              className={triggerClassName("account")}
            >
              <Avatar aria-hidden="true" className="header__avatar">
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
              className="header__menu-popper"
            >
              <Paper
                elevation={8}
                onMouseEnter={cancelScheduledClose}
                onMouseLeave={scheduleClose}
                className="header__menu-surface"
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

      <Stack className="header__identity">
        <Typography
          variant="h4"
          component="h1"
          className="header__identity-title"
        >
          <Box
            component="img"
            src="/forks-over-pins-light-mode.svg"
            alt="Forks Over Pins"
            className="header__identity-logo"
          />
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Chess tactics and vision training
        </Typography>
      </Stack>
    </>
  );
}
