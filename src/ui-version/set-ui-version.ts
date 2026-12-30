"use server";

import { cookies } from "next/headers";
import { resolveUiVersion, uiVersionCookie } from "./version";

export async function setUiVersion(value: string) {
  (await cookies()).set(uiVersionCookie, resolveUiVersion(value), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });
}
