"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

// Demo only: keeps a module's writes in sessionStorage, per user, until ppm-api exposes the endpoints.
// `read` must accept null and broken input and return a safe default.
export function useDemoState<T>(name: string, permission: string, read: (raw: string | null) => T) {
  const { data: me } = useMe();
  const client = useQueryClient();
  const key = `ppm:demo:${name}:v1:` + me?.user.id;
  const enabled = !!me && can(me, permission);
  const { data } = useQuery({
    queryKey: [key],
    enabled,
    staleTime: Infinity,
    queryFn: () => {
      try {
        return read(sessionStorage.getItem(key));
      } catch {
        return read(null);
      }
    },
  });

  function save(updated: T): boolean {
    try {
      sessionStorage.setItem(key, JSON.stringify(updated));
    } catch {
      return false;
    }
    client.setQueryData([key], updated);
    return true;
  }

  return { value: enabled ? (data ?? null) : null, save };
}
