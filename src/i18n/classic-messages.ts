// Classic wording wins; keys that exist only in the new files (login, UI switch) stay available.
export function withClassic<T extends object>(current: T, classic: object): T {
  const old = classic as Record<string, object | undefined>;
  return Object.fromEntries(
    Object.entries(current).map(([name, messages]) => [name, { ...messages, ...old[name] }]),
  ) as T;
}
