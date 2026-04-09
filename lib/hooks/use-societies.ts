import { useCallback, useEffect, useState } from "react";

export interface SocietyOption {
  _id: string;
  name: string;
}

export function useSocieties() {
  const [societies, setSocieties] = useState<SocietyOption[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (loaded) return;
    try {
      const res = await fetch("/api/societies");
      const data = await res.json();
      if (res.ok && Array.isArray(data.societies)) {
        setSocieties(
          data.societies.map((s: { _id: string; name: string }) => ({
            _id: String(s._id),
            name: s.name,
          }))
        );
      }
    } catch {
      /* silent - filter just won't appear */
    } finally {
      setLoaded(true);
    }
  }, [loaded]);

  useEffect(() => {
    void load();
  }, [load]);

  return { societies, loaded };
}
