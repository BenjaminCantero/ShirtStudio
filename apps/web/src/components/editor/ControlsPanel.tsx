"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { KitPreview, type KitPatron } from "@/components/kit/KitPreview";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { Input } from "@/components/ui/Input";
import { MonoLabel } from "@/components/ui/MonoLabel";
import type { Plantilla } from "@/lib/plantillas";
import type { DisenoEditor, ZonaColor } from "./useDisenoEditor";

export type LogoSlot = "escudo" | "sponsor";
export type Logos = Partial<Record<LogoSlot, { name: string; url: string }>>;

const TABS = [
  { id: "color", label: "Color" },
  { id: "dorsal", label: "Dorsal" },
  { id: "logos", label: "Logos" },
  { id: "patron", label: "Patrón" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const PALETA = [
  { hex: "#a78bfa", nombre: "Violeta" },
  { hex: "#34d399", nombre: "Menta" },
  { hex: "#fafafa", nombre: "Blanco" },
  { hex: "#09090b", nombre: "Negro" },
  { hex: "#ef4444", nombre: "Rojo" },
  { hex: "#facc15", nombre: "Amarillo" },
  { hex: "#047857", nombre: "Verde" },
  { hex: "#2563eb", nombre: "Azul" },
  { hex: "#f97316", nombre: "Naranja" },
  { hex: "#71717a", nombre: "Gris" },
];

const ZONAS: { id: ZonaColor; label: string; en: (p: Plantilla) => boolean }[] = [
  { id: "cuerpo", label: "Cuerpo", en: (p) => p.tipo !== "short" },
  { id: "mangas", label: "Mangas", en: (p) => p.tipo !== "short" },
  { id: "vivos", label: "Vivos", en: () => true },
  { id: "short", label: "Short", en: (p) => p.tipo !== "camiseta" },
];

const PATRONES: { id: KitPatron; label: string; desc: string }[] = [
  { id: "solido", label: "Sólido", desc: "Un solo color" },
  { id: "franjas", label: "Franjas", desc: "Verticales" },
  { id: "bandas", label: "Bandas", desc: "Horizontal en el pecho" },
  { id: "hex", label: "Hexágonos", desc: "Textura técnica" },
];

const HEX_RE = /^#[0-9a-f]{6}$/i;
const MAX_BYTES = 2 * 1024 * 1024;

function ZonaColorRow({
  zona,
  value,
  onChange,
}: {
  zona: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const uid = useId();
  // null = sin edición en curso: se muestra el valor real.
  const [editando, setDraft] = useState<string | null>(null);
  const draft = editando ?? value;
  const invalid = !HEX_RE.test(draft);

  return (
    <fieldset className="border-outline-variant border-b pb-4 last:border-b-0">
      <legend className="text-on-surface mb-2 text-sm font-medium">{zona}</legend>
      <div className="flex flex-wrap gap-2.5 p-1">
        {PALETA.map((c) => (
          <ColorSwatch
            key={c.hex}
            color={c.hex}
            label={`${zona}: ${c.nombre}`}
            size="sm"
            selected={value.toLowerCase() === c.hex}
            onSelect={onChange}
          />
        ))}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-on-surface-variant text-xs">Personalizado</span>
          <input
            type="color"
            value={HEX_RE.test(value) ? value : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`${zona}: color personalizado`}
            className="border-outline-strong bg-surface-high h-9 w-12 cursor-pointer rounded-lg border p-1"
          />
        </label>
        <div className="w-28">
          <Input
            id={`${uid}-hex`}
            label="Hex"
            value={draft}
            maxLength={7}
            spellCheck={false}
            className="font-mono uppercase"
            error={invalid ? "Usa #RRGGBB" : undefined}
            onChange={(e) => {
              const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
              setDraft(v);
              if (HEX_RE.test(v)) onChange(v.toLowerCase());
            }}
            onBlur={() => setDraft(null)}
          />
        </div>
      </div>
    </fieldset>
  );
}

function LogoUpload({
  slot,
  titulo,
  logo,
  onChange,
}: {
  slot: LogoSlot;
  titulo: string;
  logo?: { name: string; url: string };
  onChange: (slot: LogoSlot, f: File | null) => string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();

  return (
    <div className="border-outline-variant rounded-xl border p-3">
      <label htmlFor={id} className="text-on-surface text-sm font-medium">
        {titulo}
      </label>
      <p id={`${id}-help`} className="text-on-surface-variant mt-0.5 text-xs">
        SVG o PNG, hasta 2 MB.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div className="bg-surface-lowest border-outline-variant flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo.url}
              alt={`Vista previa de ${logo.name}`}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span className="text-on-surface-variant text-xs">Vacío</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          {logo && <span className="text-on-surface w-full truncate text-xs">{logo.name}</span>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => ref.current?.click()}
              className="border-outline hover:border-outline-strong hover:bg-surface-high text-on-surface rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              {logo ? "Cambiar" : "Subir archivo"}
            </button>
            {logo && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChange(slot, null);
                }}
                className="text-on-surface-variant hover:text-on-surface rounded-lg px-2 py-1.5 text-xs"
              >
                Quitar
              </button>
            )}
          </div>
        </div>
        <input
          ref={ref}
          id={id}
          type="file"
          accept="image/svg+xml,image/png,.svg,.png"
          aria-describedby={`${id}-help`}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            if (f) setError(onChange(slot, f));
            e.target.value = "";
          }}
        />
      </div>
      <p role="alert" className="text-error-fg mt-2 text-xs empty:hidden">
        {error}
      </p>
    </div>
  );
}

export function validarLogo(f: File): string | null {
  const okTipo = f.type === "image/svg+xml" || f.type === "image/png";
  if (!okTipo) return "Formato no admitido. Sube un SVG o un PNG.";
  if (f.size > MAX_BYTES) return "El archivo pesa más de 2 MB. Sube uno más ligero.";
  return null;
}

export function ControlsPanel({
  editor,
  plantilla,
  logos,
  onLogo,
}: {
  editor: DisenoEditor;
  plantilla: Plantilla;
  logos: Logos;
  onLogo: (slot: LogoSlot, f: File | null) => string | null;
}) {
  const [tab, setTab] = useState<TabId>("color");
  const uid = useId();
  const { diseno } = editor;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    let n = i;
    if (e.key === "ArrowRight") n = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = TABS.length - 1;
    else return;
    e.preventDefault();
    const next = TABS[n]!;
    setTab(next.id);
    document.getElementById(`${uid}-tab-${next.id}`)?.focus();
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div
        role="tablist"
        aria-label="Herramientas de diseño"
        onKeyDown={onKeyDown}
        className="border-outline-variant flex shrink-0 gap-1 overflow-x-auto border-b px-2 pt-1"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`${uid}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`${uid}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`-mb-px flex-1 shrink-0 border-b-2 px-2 py-2.5 text-center text-sm font-medium transition-colors ${
              tab === t.id
                ? "border-primary text-on-surface"
                : "text-on-surface-variant hover:text-on-surface border-transparent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel-${tab}`}
        aria-labelledby={`${uid}-tab-${tab}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-4"
      >
        {tab === "color" && (
          <div className="flex flex-col gap-4">
            {ZONAS.filter((z) => z.en(plantilla)).map((z) => (
              <ZonaColorRow
                key={z.id}
                zona={z.label}
                value={diseno.colores[z.id]}
                onChange={(v) => editor.setColor(z.id, v)}
              />
            ))}
          </div>
        )}

        {tab === "dorsal" && (
          <div className="flex flex-col gap-4">
            <Input
              id={`${uid}-numero`}
              label="Número (0 a 99)"
              inputMode="numeric"
              autoComplete="off"
              value={diseno.numero}
              maxLength={2}
              onChange={(e) => editor.setNumero(e.target.value.replace(/\D/g, "").slice(0, 2))}
              helper="El color del dorsal se ajusta solo para contrastar con el cuerpo."
            />
            <Input
              id={`${uid}-nombre`}
              label="Nombre (máx. 12 letras)"
              autoComplete="off"
              value={diseno.nombre}
              maxLength={12}
              onChange={(e) => editor.setNombre(e.target.value.slice(0, 12))}
              helper={`${diseno.nombre.length}/12`}
            />
          </div>
        )}

        {tab === "logos" && (
          <div className="flex flex-col gap-3">
            <LogoUpload
              slot="escudo"
              titulo="Escudo del club"
              logo={logos.escudo}
              onChange={onLogo}
            />
            <LogoUpload
              slot="sponsor"
              titulo="Sponsor frontal"
              logo={logos.sponsor}
              onChange={onLogo}
            />
            {/* TODO (API): subir a almacenamiento y guardar la URL en el diseño. */}
            <p className="text-on-surface-variant text-xs">
              Por ahora los archivos solo se previsualizan aquí. Aparecerán sobre la prenda con el
              visor 3D.
            </p>
          </div>
        )}

        {tab === "patron" && (
          <div role="group" aria-label="Patrón de la camiseta" className="grid grid-cols-2 gap-3">
            {PATRONES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={diseno.patron === p.id}
                onClick={() => editor.setPatron(p.id)}
                className={`bg-surface-lowest flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors ${
                  diseno.patron === p.id
                    ? "border-primary"
                    : "border-outline-variant hover:border-outline-strong"
                }`}
              >
                <KitPreview
                  colorCuerpo={diseno.colores.cuerpo}
                  colorMangas={diseno.colores.mangas}
                  colorVivos={diseno.colores.vivos}
                  patron={p.id}
                  numero=""
                  nombre=""
                  mostrarShort={false}
                  className="h-24 w-auto"
                  title={`Patrón ${p.label}`}
                />
                <span className="text-on-surface text-sm font-medium">{p.label}</span>
                <MonoLabel>{p.desc}</MonoLabel>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
