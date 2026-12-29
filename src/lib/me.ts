import { useQuery } from "@tanstack/react-query";
import { ppmFetch, type PpmApiError } from "@/lib/api";

// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types
export type ScopeType = "DEFAULT" | "LEGAL_ENTITY" | "PORTFOLIO" | "PROJECT";

export interface RoleAssignment {
  roleCode: string;
  roleLabel: string;
  scopeType: ScopeType;
  scopeId: string | null;
  scopeName: string | null;
  isBackup: boolean;
  validFrom: string | null;
  validTo: string | null;
}

export interface Me {
  user: { id: string; name: string; email: string | null };
  roleAssignments: RoleAssignment[];
  permissions: string[];
}

export function useMe() {
  return useQuery<Me, PpmApiError>({
    queryKey: ["me"],
    queryFn: ({ signal }) => ppmFetch<Me>("me", { signal }),
    staleTime: 5 * 60_000,
  });
}
