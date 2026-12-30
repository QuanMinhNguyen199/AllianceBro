export const uiVersionCookie = "ppm-ui";
export const uiVersions = ["classic", "new"] as const;
export type UiVersion = (typeof uiVersions)[number];

export function resolveUiVersion(value?: string): UiVersion {
  return value === "classic" ? "classic" : "new";
}
