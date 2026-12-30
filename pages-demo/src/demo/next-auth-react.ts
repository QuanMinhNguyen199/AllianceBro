import type { ReactNode } from "react";
import { MOCK_ACCOUNTS, MOCK_PASSWORD } from "@/lib/auth/mock-login";
import { signInAs } from "./session";

// Stands in for next-auth/react on the static demo.
export const SessionProvider = ({ children }: { children: ReactNode }) => children;
export const useSession = (): { data: { error?: string } | null } => ({ data: null });
export const getProviders = async () => ({ mock: {} });

export async function signIn(_provider: string, input: { username?: string; password?: string; callbackUrl?: string; redirect?: boolean }) {
  const username = input.username?.trim().toLowerCase();
  if (input.password !== MOCK_PASSWORD || !MOCK_ACCOUNTS.some((account) => account.username === username)) {
    return { ok: false, error: "CredentialsSignin" };
  }
  signInAs(username!);
  return { ok: true, error: null };
}
