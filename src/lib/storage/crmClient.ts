import {
  CURRENT_SEED_VERSION,
  createEmptyDatabase,
  createSeedDatabase,
} from "@/lib/storage/seedData";
import type { CrmDatabase } from "@/types/crm";

const LOCAL_CACHE_KEY = "e2c_crm_cache_v1";
const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

function readBrowserStorage(): CrmDatabase {
  try {
    const cached = localStorage.getItem(LOCAL_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as CrmDatabase;
      if (parsed.isDemoData && parsed.seedVersion !== CURRENT_SEED_VERSION) {
        const upgraded = createSeedDatabase();
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(upgraded));
        return upgraded;
      }
      return parsed;
    }
  } catch {
    // Ignore storage/JSON errors
  }
  const seed = createSeedDatabase();
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(seed));
  } catch {
    // Ignore storage quota errors
  }
  return seed;
}

export async function fetchCrmDatabase(): Promise<CrmDatabase> {
  if (IS_STATIC_EXPORT) {
    return readBrowserStorage();
  }

  try {
    const res = await fetch("/api/crm", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const db = (await res.json()) as CrmDatabase;
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
    return db;
  } catch {
    return readBrowserStorage();
  }
}

export async function saveCrmDatabase(db: CrmDatabase): Promise<CrmDatabase> {
  const stamped: CrmDatabase = {
    ...db,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors
  }

  if (IS_STATIC_EXPORT) {
    return stamped;
  }

  const res = await fetch("/api/crm", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(stamped),
  });
  if (!res.ok) {
    throw new Error("Erreur lors de la sauvegarde locale sur le serveur.");
  }
  return (await res.json()) as CrmDatabase;
}

export async function resetCrmDatabase(
  action: "reset_demo" | "clear_all",
): Promise<CrmDatabase> {
  if (IS_STATIC_EXPORT) {
    const next =
      action === "reset_demo" ? createSeedDatabase() : createEmptyDatabase();
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    return next;
  }

  const res = await fetch("/api/crm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) {
    throw new Error("Erreur lors de la réinitialisation.");
  }
  const db = (await res.json()) as CrmDatabase;
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(db));
  } catch {
    // Ignore
  }
  return db;
}

export function downloadDatabaseJson(db: CrmDatabase): void {
  const blob = new Blob([JSON.stringify(db, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const datePart = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `crm-e2c-sauvegarde-${datePart}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
