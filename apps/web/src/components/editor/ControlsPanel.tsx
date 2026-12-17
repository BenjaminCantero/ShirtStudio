"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { KitPreview, type KitPatron } from "@/components/kit/KitPreview";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { Slider } from "@/components/ui/Slider";
import { FUENTES } from "@/lib/composicion/fuentes";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { useToast } from "@/components/ui/Toast";
import { PLANTILLAS, type Plantilla } from "@/lib/plantillas";
import { Ico, type IconName } from "./icons";
import type { DisenoEditor, ZonaColor } from "./useDisenoEditor";

export type LogoSlot = "escudo" | "sponsor";
export type Logos = Partial<Record<LogoSlot, { name: string; url: string }>>;

const TABS: { id: "color" | "dorsal" | "logos" | "patron"; label: string; icon: IconName }[] = [
  { id: "color", label: "Color", icon: "color" },
  { id: "dorsal", label: "Dorsal", icon: "dorsal" },
  { id: "logos", label: "Logos", icon: "logos" },
  { id: "patron", label: "Patrón", icon: "patron" },
];
export type TabId = (typeof TABS)[number]["id"];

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
  { id: "esports", label: "Esports", desc: "Paneles y líneas neón" },
];

const HEX_RE = /^#[0-9a-f]{6}$/i;

interface EyeDropperCtor {
  new (): { open: () => Promise<{ sRGBHex: string }> };
}

function EstiloTexto({ editor }: { editor: DisenoEditor }) {
  const uid = useId();
  const { appearance: diseno } = editor;
  return (
    <fieldset className="bg-surface-lowest border-outline-variant flex flex-col gap-3 rounded-xl border p-3">
      <legend className="sr-only">Estilo del texto</legend>
      <label htmlFor={`${uid}-fuente`} className="text-on-surface text-sm font-semibold">
        Tipografía
      </label>
      <select
        id={`${uid}-fuente`}
        value={diseno.fuente}
        onChange={(e) => editor.setFuente(e.target.value)}
        className="bg-surface-high border-outline-variant text-on-surface rounded-md border px-2 py-2 text-sm"
      >
        {FUENTES.map((f) => (
          <option key={f.id} value={f.id}>
            {f.etiqueta}
          </option>
        ))}
      </select>
      <div className="flex items-center justify-between gap-2">
        <span className="text-on-surface text-sm font-semibold">Contorno</span>
        <button
          type="button"
          aria-pressed={diseno.contorno === null}
          onClick={() => editor.setContorno(null)}
          className={`rounded-md border px-2 py-1 font-mono text-[11px] ${
            diseno.contorno === null
              ? "border-primary text-primary"
              : "border-outline-variant text-on-surface-variant"
          }`}
        >
          Automático
        </button>
      </div>
      <div className="flex flex-wrap gap-2.5 p-1">
        {PALETA.map((c) => (
          <ColorSwatch
            key={c.hex}
            color={c.hex}
            label={`Contorno: ${c.nombre}`}
            size="sm"
            selected={diseno.contorno?.toLowerCase() === c.hex}
            onSelect={(v) => editor.setContorno(v)}
          />
        ))}
      </div>
      <label className="flex items-center gap-3">
        <span className="text-on-surface text-sm font-semibold">Grosor</span>
        <span className="flex-1">
          <Slider
            value={Math.round(diseno.grosorContorno * 1000)}
            onValueChange={(v) => editor.setGrosorContorno(v / 1000)}
            onEditStart={() => editor.beginEdit("grosor")}
            onEditEnd={editor.endEdit}
            min={0}
            max={20}
            step={1}
          />
        </span>
        <output className="text-on-surface w-8 font-mono text-xs">
          {Math.round(diseno.grosorContorno * 1000)}
        </output>
      </label>
    </fieldset>
  );
}

function ZonaColorCard({
  zona,
  value,
  onChange,
  beginEdit,
  endEdit,
}: {
  zona: string;
  value: string;
  onChange: (v: string) => void;
  beginEdit: () => void;
  endEdit: () => void;
}) {
  const uid = useId();
  const colorRef = useRef<HTMLInputElement>(null);
  // null = sin edición en curso: se muestra el valor real.
  const [editando, setDraft] = useState<string | null>(null);
  const draft = editando ?? value;
  const invalid = !HEX_RE.test(draft);

  const cuentagotas = async () => {
    const ED = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
    if (!ED) {
      colorRef.current?.click();
      return;
    }
    try {
      const r = await new ED().open();
      onChange(r.sRGBHex.toLowerCase());
    } catch {
      /* cancelado por el usuario */
    }
  };

  return (
    <fieldset className="bg-surface-lowest border-outline-variant rounded-xl border p-3">
      <legend className="sr-only">{zona}</legend>
      <div className="flex items-center justify-between gap-2">
        <span className="text-on-surface text-sm font-semibold" aria-hidden="true">
          {zona}
        </span>
        <div className="flex items-center gap-1.5">
          <input
            id={`${uid}-hex`}
            value={draft}
            maxLength={7}
            spellCheck={false}
            aria-label={`${zona}: código hex`}
            aria-invalid={invalid || undefined}
            onChange={(e) => {
              const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
              beginEdit();
              setDraft(v);
              if (HEX_RE.test(v)) onChange(v.toLowerCase());
            }}
            onBlur={() => {
              setDraft(null);
              endEdit();
            }}
            className={`bg-surface-high focus:border-primary w-[5.5rem] rounded-md border px-2 py-1 text-center font-mono text-[11px] uppercase outline-none transition-colors ${
              invalid ? "border-error text-error-fg" : "border-outline-variant text-on-surface"
            }`}
          />
          <button
            type="button"
            onClick={() => void cuentagotas()}
            title="Cuentagotas / color personalizado"
            aria-label={`${zona}: elegir color personalizado`}
            className="border-outline-variant bg-surface-high text-on-surface-variant hover:text-primary hover:border-primary/50 flex h-7 w-7 items-center justify-center rounded-md border transition-colors"
          >
            <Ico name="pipette" className="h-3.5 w-3.5" />
          </button>
          <input
            ref={colorRef}
            type="color"
            value={HEX_RE.test(value) ? value : "#000000"}
            onChange={(e) => {
              beginEdit();
              onChange(e.target.value);
            }}
            onBlur={endEdit}
            onPointerUp={endEdit}
            aria-label={`${zona}: selector de color`}
            tabIndex={-1}
            className="sr-only"
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2.5 p-1">
        {PALETA.map((c) => (
          <ColorSwatch
            key={c.hex}
            color={c.hex}
            label={`${zona}: ${c.nombre}`}
            size="sm"
            selected={value.toLowerCase() === c.hex}
            onSelect={(v) => {
              endEdit();
              onChange(v);
            }}
          />
        ))}
      </div>
      <p role="alert" className="text-error-fg mt-1.5 text-xs empty:hidden">
        {invalid ? "Usa el formato #RRGGBB" : null}
      </p>
    </fieldset>
  );
}

function PresetCard({ editor, actual }: { editor: DisenoEditor; actual: Plantilla }) {
  const { toast } = useToast();
  const otras = PLANTILLAS.filter((p) => p.slug !== actual.slug);
  const [slug, setSlug] = useState(otras[0]?.slug ?? "");
  const elegida = otras.find((p) => p.slug === slug);
  const id = useId();

  const aplicar = () => {
    if (!elegida) return;
    const c = elegida.preset.colores;
    editor.setColor("cuerpo", c.cuerpo);
    editor.setColor("mangas", c.mangas);
    editor.setColor("vivos", c.vivos);
    editor.setColor("short", c.short);
    editor.setPatron(elegida.preset.patron);
    toast({ type: "success", message: `Colores de «${elegida.nombre}» aplicados.` });
  };

  if (!elegida) return null;
  return (
    <div className="gradient-border bg-surface-lowest rounded-xl p-3">
      <label htmlFor={id} className="text-on-surface text-sm font-semibold">
        Preset
      </label>
      <p className="text-on-surface-variant mt-0.5 text-xs">
        Aplica los colores y el patrón de otra plantilla.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <select
          id={id}
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="bg-surface-high border-outline-strong text-on-surface focus:border-primary min-w-0 flex-1 rounded-lg border px-2.5 py-2 text-sm"
        >
          {otras.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.nombre}
            </option>
          ))}
        </select>
        <Button size="sm" variant="secondary" onClick={aplicar}>
          Aplicar
        </Button>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {(
          [
            elegida.preset.colores.cuerpo,
            elegida.preset.colores.mangas,
            elegida.preset.colores.vivos,
            elegida.preset.colores.short,
          ] as string[]
        ).map((hex, i) => (
          <span
            key={i}
            className="border-outline-strong h-4 w-4 rounded-full border"
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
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
  onChange: (slot: LogoSlot, f: File | null) => Promise<string | null>;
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
        PNG, JPEG o WebP; hasta 5 MB y 4096 px por lado.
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
                  void onChange(slot, null);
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
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          aria-describedby={`${id}-help`}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = "";
            if (f) {
              setError(null);
              void onChange(slot, f).then(setError);
            }
          }}
        />
      </div>
      <p role="alert" className="text-error-fg mt-2 text-xs empty:hidden">
        {error}
      </p>
    </div>
  );
}

export function ControlsPanel({
  editor,
  plantilla,
  logos,
  onLogo,
  tab,
  onTab,
}: {
  editor: DisenoEditor;
  plantilla: Plantilla;
  logos: Logos;
  onLogo: (slot: LogoSlot, f: File | null) => Promise<string | null>;
  tab: TabId;
  onTab: (t: TabId) => void;
}) {
  const uid = useId();
  const { appearance: diseno } = editor;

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
    onTab(next.id);
    document.getElementById(`${uid}-tab-${next.id}`)?.focus();
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div
        role="tablist"
        aria-label="Herramientas de diseño"
        onKeyDown={onKeyDown}
        className="bg-surface-lowest border-outline-variant m-3 flex shrink-0 gap-1 rounded-xl border p-1"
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
            onClick={() => onTab(t.id)}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[11px] font-medium transition-colors ${
              tab === t.id
                ? "bg-surface-highest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Ico name={t.icon} className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel-${tab}`}
        aria-labelledby={`${uid}-tab-${tab}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto px-3 pb-4"
      >
        {tab === "color" && (
          <div className="flex flex-col gap-3">
            <MonoLabel as="h3" className="block">
              Zonas de color
            </MonoLabel>
            {ZONAS.filter((z) => z.en(plantilla)).map((z) => (
              <ZonaColorCard
                key={z.id}
                zona={z.label}
                value={diseno.colores[z.id]}
                onChange={(v) => editor.setColor(z.id, v)}
                beginEdit={() => editor.beginEdit(`color:${z.id}`)}
                endEdit={editor.endEdit}
              />
            ))}
            <PresetCard editor={editor} actual={plantilla} />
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
              className="font-mono"
              onChange={(e) => {
                editor.beginEdit("numero");
                editor.setNumero(e.target.value.replace(/\D/g, "").slice(0, 2));
              }}
              onBlur={editor.endEdit}
              helper="El color del dorsal se ajusta solo para contrastar con el cuerpo."
            />
            <Input
              disabled={plantilla.tipo === "short"}
              id={`${uid}-nombre`}
              label="Nombre (máx. 12 letras)"
              autoComplete="off"
              value={diseno.nombre}
              maxLength={12}
              className="font-mono uppercase"
              onChange={(e) => {
                editor.beginEdit("nombre");
                editor.setNombre(Array.from(e.target.value).slice(0, 12).join(""));
              }}
              onBlur={editor.endEdit}
              helper={`${diseno.nombre.length}/12`}
            />
            <EstiloTexto editor={editor} />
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

            <p className="text-on-surface-variant text-xs">
              Los logos solo se previsualizan durante esta sesión. No se guardan en Mis diseños y se
              perderán al recargar la página.
            </p>
          </div>
        )}

        {tab === "patron" && (
          <div role="group" aria-label="Patrón de la camiseta" className="flex flex-col gap-3">
            <MonoLabel as="h3" className="block">
              Patrón
            </MonoLabel>
            {PATRONES.map((p) => {
              const on = diseno.patron === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => editor.setPatron(p.id)}
                  className={`bg-surface-lowest group flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    on
                      ? "border-primary bg-primary/5"
                      : "border-outline-variant hover:border-outline-strong"
                  }`}
                >
                  <span className="bg-surface-high flex h-16 w-16 shrink-0 items-center justify-center rounded-lg">
                    <KitPreview
                      colorCuerpo={diseno.colores.cuerpo}
                      colorMangas={diseno.colores.mangas}
                      colorVivos={diseno.colores.vivos}
                      patron={p.id}
                      numero=""
                      nombre=""
                      mostrarShort={false}
                      className="h-14 w-auto transition-transform group-hover:scale-110 motion-reduce:transform-none"
                      title={`Patrón ${p.label}`}
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-on-surface text-sm font-semibold">{p.label}</span>
                    <span className="text-on-surface-variant font-mono text-[11px]">{p.desc}</span>
                  </span>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${on ? "bg-primary" : "bg-outline-variant"}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
