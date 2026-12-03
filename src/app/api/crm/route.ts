import { NextResponse, connection } from "next/server";
import { readCrmDatabase, writeCrmDatabase } from "@/lib/server/crmStore";
import { createEmptyDatabase, createSeedDatabase } from "@/lib/storage/seedData";
import type { CrmDatabase } from "@/types/crm";

export async function GET() {
  await connection();
  try {
    const db = await readCrmDatabase();
    return NextResponse.json(db, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Impossible de lire les données locales du CRM.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const payload = (await request.json()) as CrmDatabase;
    if (
      !payload ||
      !Array.isArray(payload.domains) ||
      !Array.isArray(payload.trainees) ||
      !Array.isArray(payload.internships)
    ) {
      return NextResponse.json(
        { error: "Format de base CRM invalide." },
        { status: 400 },
      );
    }

    const saved = await writeCrmDatabase(payload);
    return NextResponse.json(saved, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Impossible d'enregistrer les données locales du CRM.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { action?: string };
    if (body.action === "reset_demo") {
      const seed = await writeCrmDatabase(createSeedDatabase());
      return NextResponse.json(seed);
    }
    if (body.action === "clear_all") {
      const empty = await writeCrmDatabase(createEmptyDatabase());
      return NextResponse.json(empty);
    }
    return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Erreur lors de l'action demandée.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
