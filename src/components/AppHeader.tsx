"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { LOGO_SRC } from "@/lib/constants/assets";
import type { AppView } from "@/types/crm";

interface AppHeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  totalTrainees: number;
  totalInternships: number;
  isDemoData: boolean;
  isSaving: boolean;
  onOpenImport: () => void;
  onOpenPdfModal: () => void;
  onExportExcel: () => void;
  onDownloadBackupJson: () => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: "presentation", label: "Vue globale" },
  { id: "pivot", label: "Croisé & Graphiques" },
  { id: "trainees", label: "Stagiaires" },
  { id: "domains", label: "Domaines & Liste" },
];

export function AppHeader({
  activeView,
  onSelectView,
  totalTrainees,
  totalInternships,
  isDemoData,
  isSaving,
  onOpenImport,
  onOpenPdfModal,
  onExportExcel,
  onDownloadBackupJson,
  onResetDemo,
  onClearAll,
}: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#EDE6DE] bg-white/95 backdrop-blur-md">
      <div className="h-1 w-full bg-[#E85C2A]" />
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
          {/* Brand with official E2C logo + Nav */}
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EDE6DE] bg-white shadow-2xs">
                <Image
                  src={LOGO_SRC}
                  alt="Logo E2C Hauts-de-Seine"
                  width={44}
                  height={44}
                  unoptimized
                  className="h-full w-full scale-125 object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-extrabold tracking-tight text-[#1E1B18] sm:text-base">
                    CRM Stages · E2C
                  </h1>
                  {isDemoData && (
                    <span className="rounded-full bg-[#FFF4EE] px-2 py-0.5 text-[10px] font-semibold text-[#C9471A] border border-[#FED7AA]">
                      Démo
                    </span>
                  )}
                  {isSaving && (
                    <span className="text-[11px] text-slate-400">
                      Sauvegarde…
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#6B655E]">
                  {totalTrainees} stagiaires · {totalInternships} stages
                </p>
              </div>
            </div>

            <nav className="flex items-center gap-1 rounded-xl bg-[#F7F3EE] p-1 overflow-x-auto">
              {NAV_ITEMS.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-[#E85C2A] text-white shadow-xs"
                        : "text-[#575049] hover:bg-white/70 hover:text-[#1E1B18]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Clean Orange & White Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E85C2A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#CF4B1B] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Importer UP2C
            </button>

            <button
              type="button"
              onClick={onOpenPdfModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E85C2A]/30 bg-white px-3 py-2 text-xs font-semibold text-[#C9471A] transition hover:bg-[#FFF4EE] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5DDD4] bg-white px-2.5 py-2 text-xs font-semibold text-[#575049] transition hover:bg-[#FAF8F5] cursor-pointer"
              >
                Plus
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#EDE6DE] bg-white p-1.5 shadow-xl z-40">
                  <button
                    type="button"
                    onClick={() => {
                      onExportExcel();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1E1B18] hover:bg-[#FFF4EE] cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                    Exporter bilan Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDownloadBackupJson();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1E1B18] hover:bg-[#FFF4EE] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#E85C2A]" />
                    Sauvegarde locale (.json)
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1E1B18] hover:bg-[#FFF4EE] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#E85C2A]" />
                    Recharger les stagiaires d&apos;exemple
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Vider pour import réel UP2C
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
