import { createSeedDatabase } from "@/lib/storage/seedData";
import type { CrmDatabase } from "@/types/crm";

const LOCAL_CACHE_KEY = "e2c_crm_cache_v1";

export async function fetchCrmDatabase(): Promise<CrmDatabase> {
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
    try {
      const cached = localStorage.getItem(LOCAL_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as CrmDatabase;
      }
    } catch {
      // Ignore JSON errors
    }
    return createSeedDatabase();
  }
}

export async function saveCrmDatabase(db: CrmDatabase): Promise<CrmDatabase> {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
  const res = await fetch("/api/crm", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(db),
  });
  if (!res.ok) {
    throw new Error("Erreur lors de la sauvegarde locale sur le serveur.");
  }
  return (await res.json()) as CrmDatabase;
}

export async function resetCrmDatabase(
  action: "reset_demo" | "clear_all",
): Promise<CrmDatabase> {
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
