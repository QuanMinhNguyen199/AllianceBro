import { useEffect, useMemo } from "react";
import { useStored } from "@/hooks/use-stored";
import { useMe } from "@/lib/me";
import { isNew, nextSeen, readSeen, type NewsEntry } from "@/lib/news";

// Keys of the lists holding something this user has not opened yet.
export function useNews(entries: NewsEntry[]): Set<string> {
  const { data: me } = useMe();
  const [raw, store] = useStored("ppm:seen:v1:" + me?.user.id);
  const seen = useMemo(() => readSeen(raw), [raw]);

  useEffect(() => {
    if (!me) return;
    const next = nextSeen(seen, entries);
    if (next !== seen) store(JSON.stringify(next));
  });

  return new Set(me ? entries.filter((entry) => isNew(seen, entry)).map(({ key }) => key) : []);
}
