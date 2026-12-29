import "server-only";
import type { User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { optionalEnv } from "@/lib/env";

export const MOCK_PROVIDER_ID = "mock";
// Not a real secret: it only opens sample data, and only while PPM_API_MOCK=1.
export const MOCK_PASSWORD = "dev";

const MOCK_USERS: Record<string, User> = {
  "an.nguyen": { id: "mock-an.nguyen", name: "Nguyễn Văn An", email: "an.nguyen@example.com" },
  "binh.tran": { id: "mock-binh.tran", name: "Trần Thị Bình", email: "binh.tran@example.com" },
};

export const MOCK_ACCOUNTS = Object.entries(MOCK_USERS).map(([username, user]) => ({ username, name: user.name ?? username }));

export function isMockLogin(): boolean {
  return optionalEnv("PPM_API_MOCK") === "1";
}

export function authorizeMockUser(credentials?: { username?: string; password?: string }): User | null {
  if (!isMockLogin() || credentials?.password !== MOCK_PASSWORD) return null;
  const username = credentials.username?.trim().toLowerCase() ?? "";
  return Object.hasOwn(MOCK_USERS, username) ? MOCK_USERS[username] : null;
}

export function mockLoginProvider() {
  return CredentialsProvider({
    id: MOCK_PROVIDER_ID,
    name: "Mock",
    credentials: { username: {}, password: {} },
    authorize: async (credentials) => authorizeMockUser(credentials),
  });
}
