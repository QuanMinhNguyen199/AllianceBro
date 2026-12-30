import {
  ActionIcon,
  Button,
  Checkbox,
  createTheme,
  type CSSVariablesResolver,
  Menu,
  Modal,
  type MantineColorsTuple,
  Popover,
  Radio,
  SegmentedControl,
  Select,
  Switch,
  Table,
  Tabs,
  Textarea,
  Tooltip,
} from "@mantine/core";
import { ChevronDown } from "lucide-react";
import { createElement } from "react";

// Tuples only feed Mantine's internals; the colours on screen come from the tokens in globals.css (see cssVariables).
const brand: MantineColorsTuple = ["#eef3fc", "#dbe5f6", "#b5c8ea", "#8da9dd", "#6b8fd2", "#4a74bd", "#2a57a0", "#0b3e85", "#0a356f", "#082b5a"];
const red: MantineColorsTuple = ["#fdeded", "#f9dcdc", "#f3c9c9", "#e79b9b", "#dc7070", "#d44f4f", "#d03b3b", "#ac2929", "#8f2121", "#731a1a"];

const OVERLAY_Z = 300;

// Menus drop out of their button, dialogs settle into place. Mantine turns both off for reduced motion.
const ease = "cubic-bezier(0.2, 0, 0, 1)";
const drop = {
  transition: { in: { opacity: 1, transform: "translateY(0)" }, out: { opacity: 0, transform: "translateY(-4px)" }, transitionProperty: "opacity, transform" },
  duration: 120, exitDuration: 80, timingFunction: ease,
};
export const settle = {
  transition: { in: { opacity: 1, transform: "scale(1)" }, out: { opacity: 0, transform: "scale(0.97)" }, transitionProperty: "opacity, transform" },
  duration: 180, exitDuration: 120, timingFunction: ease,
};

export const theme = createTheme({
  colors: { brand, red },
  primaryColor: "brand",
  primaryShade: 7,
  fontFamily: "inherit",
  fontFamilyMonospace: "var(--font-mono)",
  fontSizes: { xs: "0.875rem", sm: "0.875rem", md: "0.875rem", lg: "1rem", xl: "1.25rem" },
  lineHeights: { xs: "1.25rem", sm: "1.25rem", md: "1.25rem", lg: "1.5rem", xl: "1.75rem" },
  radius: { xs: "0.25rem", sm: "0.375rem", md: "var(--radius)", lg: "0.75rem", xl: "1.25rem" },
  defaultRadius: "md",
  cursorType: "pointer",
  respectReducedMotion: true,
  components: {
    Button: Button.extend({ defaultProps: { size: "sm" } }),
    ActionIcon: ActionIcon.extend({ defaultProps: { size: "sm", variant: "subtle", color: "gray" } }),
    Checkbox: Checkbox.extend({ defaultProps: { size: "xs", radius: "xs" } }),
    Radio: Radio.extend({ defaultProps: { size: "xs" } }),
    Switch: Switch.extend({ defaultProps: { size: "xs", withThumbIndicator: false } }),
    Select: Select.extend({
      defaultProps: {
        allowDeselect: false,
        rightSection: createElement(ChevronDown, { "aria-hidden": true, className: "size-4" }),
        rightSectionPointerEvents: "none",
        checkIconPosition: "right",
        maxDropdownHeight: 320,
        comboboxProps: { shadow: "md", offset: 4, zIndex: OVERLAY_Z, transitionProps: drop },
      },
    }),
    Menu: Menu.extend({ defaultProps: { returnFocus: true, shadow: "md", offset: 4, zIndex: OVERLAY_Z, transitionProps: drop } }),
    Popover: Popover.extend({ defaultProps: { returnFocus: true, shadow: "lg", offset: 6, zIndex: OVERLAY_Z, transitionProps: drop } }),
    Tooltip: Tooltip.extend({ defaultProps: { withArrow: true, openDelay: 250, offset: 6, zIndex: OVERLAY_Z, events: { hover: true, focus: true, touch: false } } }),
    Modal: Modal.extend({
      defaultProps: { centered: true, padding: "lg", radius: "lg", overlayProps: { backgroundOpacity: 0.25 }, transitionProps: settle },
    }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { size: "sm", withItemsBorders: false, transitionDuration: 200, transitionTimingFunction: ease } }),
    Table: Table.extend({ defaultProps: { captionSide: "top" } }),
    Textarea: Textarea.extend({ defaultProps: { resize: "vertical" } }),
    Tabs: Tabs.extend({ defaultProps: { variant: "none" } }),
  },
});

// Every Mantine colour points at a project token, so globals.css stays the only place that holds values.
export const cssVariables: CSSVariablesResolver = () => ({
  variables: {},
  dark: {},
  light: {
    "--mantine-color-body": "var(--card)",
    "--mantine-color-text": "var(--foreground)",
    "--mantine-color-bright": "var(--foreground)",
    "--mantine-color-dimmed": "var(--muted-foreground)",
    "--mantine-color-placeholder": "var(--muted-foreground)",
    "--mantine-color-error": "var(--danger)",
    "--mantine-color-anchor": "var(--primary)",
    "--mantine-color-default": "var(--card)",
    "--mantine-color-default-hover": "var(--muted)",
    "--mantine-color-default-color": "var(--foreground)",
    "--mantine-color-default-border": "var(--border)",
    "--mantine-color-disabled": "var(--muted)",
    "--mantine-color-disabled-color": "var(--muted-foreground)",
    "--mantine-color-disabled-border": "var(--border)",
    "--mantine-color-brand-filled": "var(--primary)",
    "--mantine-color-brand-filled-hover": "var(--primary-hover)",
    "--mantine-color-brand-light": "var(--accent)",
    "--mantine-color-brand-light-hover": "var(--accent)",
    "--mantine-color-brand-light-color": "var(--primary)",
    "--mantine-color-brand-outline": "var(--primary)",
    "--mantine-color-red-filled": "var(--danger)",
    "--mantine-color-red-light": "var(--danger-subtle)",
    "--mantine-color-red-light-hover": "var(--danger-border)",
    "--mantine-color-red-light-color": "var(--danger)",
    "--mantine-color-gray-light": "var(--muted)",
    "--mantine-color-gray-light-hover": "var(--muted)",
    "--mantine-color-gray-light-color": "var(--foreground)",
    "--mantine-color-gray-0": "var(--muted)",
    "--mantine-color-gray-1": "var(--muted)",
    "--mantine-color-gray-2": "var(--border)",
    "--mantine-color-gray-3": "var(--border)",
    "--mantine-color-gray-4": "var(--input)",
    "--mantine-color-gray-7": "var(--ink-secondary)",
    "--mantine-color-gray-9": "var(--foreground)",
  },
});
