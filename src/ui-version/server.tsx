import "server-only";
import { cookies } from "next/headers";
import type { ComponentType } from "react";
import { resolveUiVersion, uiVersionCookie } from "./version";

export async function getUiVersion() {
  return resolveUiVersion((await cookies()).get(uiVersionCookie)?.value);
}

// One route, two screens: the cookie decides which UI renders, both read the same data.
export function versioned<P extends object>(Classic: ComponentType<P>, Modern: ComponentType<P>) {
  return async function VersionedPage(props: P) {
    return (await getUiVersion()) === "classic" ? <Classic {...props} /> : <Modern {...props} />;
  };
}
