import { openLogin, readMe, signOutDemo } from "@/demo/session";
import { basePath } from "@/demo/variant";

export class PpmApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PpmApiError";
  }
}

export async function handleUnauthorizedLogout(): Promise<void> {
  signOutDemo();
  openLogin();
}

/** Answers from the sample data in the page; without a demo user it opens the sign-in page. */
export async function ppmFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (path !== "me" || init?.body) throw new PpmApiError("NOT_MOCKED", "Chức năng này chưa có dữ liệu giả lập.", 501);
  const me = readMe();
  if (me) return me as T;
  const { pathname, search } = window.location;
  openLogin(pathname.slice(basePath.length) + search);
  return new Promise(() => {});
}
