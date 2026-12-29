"use server";

import { cookies } from "next/headers";
import { localeCookie, resolveLocale } from "./locale";

export async function setLocale(value: string) {
  (await cookies()).set(localeCookie, resolveLocale(value), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });
}
