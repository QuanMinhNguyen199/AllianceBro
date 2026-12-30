"use client";

import { NoAccess } from "@/classic/components/no-access";
import { MyActionsScreen } from "@/classic/features/my-actions/my-actions-screen";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function HomePage() {
  const { data: me } = useMe();
  return can(me, "ppm.access") ? <MyActionsScreen /> : <NoAccess />;
}
