import type { Me } from "@/lib/me";
import { MOCK_ACCOUNTS } from "@/lib/auth/mock-login";
import { buildMeFixture } from "@/lib/bff/me.fixture";
import { basePath } from "./variant";

// Sample accounts over sample data: this only remembers who is trying the demo.
const key = "ppm-demo-user";

export function readMe(): Me | null {
  const account = MOCK_ACCOUNTS.find(({ username }) => username === localStorage.getItem(key));
  return account ? buildMeFixture({ sub: `mock-${account.username}`, name: account.name, email: `${account.username}@example.com` }) : null;
}

export const signInAs = (username: string) => localStorage.setItem(key, username);
export const signOutDemo = () => localStorage.removeItem(key);

export function openLogin(callbackUrl?: string) {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load clears the demo state
  window.location.assign(`${basePath}/login/${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`);
}
