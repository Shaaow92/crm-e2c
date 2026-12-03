import { promises as fs } from "node:fs";
import path from "node:path";
import { DEFAULT_DOMAINS } from "@/lib/constants/domains";
import {
  CURRENT_SEED_VERSION,
  createEmptyDatabase,
  createSeedDatabase,
} from "@/lib/storage/seedData";
import type { CrmDatabase } from "@/types/crm";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "crm-db.json");

function normalizeDatabase(raw: Partial<CrmDatabase> | null | undefined): CrmDatabase {
  const fallback = createEmptyDatabase();
  if (!raw || typeof raw !== "object") {
    return createSeedDatabase();
  }
  if (raw.isDemoData && raw.seedVersion !== CURRENT_SEED_VERSION) {
    return createSeedDatabase();
  }
  return {
    version: typeof raw.version === "number" ? raw.version : 1,
    seedVersion:
      typeof raw.seedVersion === "number"
        ? raw.seedVersion
        : CURRENT_SEED_VERSION,
    updatedAt:
      typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
    isDemoData: Boolean(raw.isDemoData),
    domains:
      Array.isArray(raw.domains) && raw.domains.length > 0
        ? raw.domains
        : DEFAULT_DOMAINS.map((d) => ({ ...d })),
    trainees: Array.isArray(raw.trainees) ? raw.trainees : fallback.trainees,
    internships: Array.isArray(raw.internships)
      ? raw.internships
      : fallback.internships,
  };
}

export async function readCrmDatabase(): Promise<CrmDatabase> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const content = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(content) as Partial<CrmDatabase>;
    const normalized = normalizeDatabase(parsed);
    if (parsed.isDemoData && parsed.seedVersion !== CURRENT_SEED_VERSION) {
      await fs.writeFile(DB_FILE, JSON.stringify(normalized, null, 2), "utf8");
    }
    return normalized;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      const seed = createSeedDatabase();
      await writeCrmDatabase(seed);
      return seed;
    }
    throw err;
  }
}

export async function writeCrmDatabase(db: CrmDatabase): Promise<CrmDatabase> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized: CrmDatabase = {
    ...normalizeDatabase(db),
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(DB_FILE, JSON.stringify(normalized, null, 2), "utf8");
  return normalized;
}
