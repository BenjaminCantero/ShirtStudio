/** Iconos de trazo del editor (24x24, heredan currentColor). */
const PATHS = {
  color:
    "M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-3.9-4-7.3-9-7.3ZM7.5 12a1 1 0 1 0 0-.01M10 7.5a1 1 0 1 0 0-.01M15 7.5a1 1 0 1 0 0-.01",
  dorsal: "M5 7h14M8 7v12M16 7v12M5 7l-2 4M19 7l2 4M10 11h4M10 15h4",
  logos: "M12 3 4 6v6c0 4.5 3.2 7.7 8 9 4.8-1.3 8-4.5 8-9V6l-8-3Z",
  patron: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  pipette: "m14 4 6 6M15 6 5 16l-1 4 4-1L18 9M13 8l3 3",
  undo: "M8 5 4 9l4 4M4 9h9a5 5 0 0 1 0 10h-2",
  redo: "m16 5 4 4-4 4M20 9h-9a5 5 0 0 0 0 10h2",
  back: "M15 5l-7 7 7 7",
  spin: "M20 12a8 8 0 1 1-2.5-5.8M20 4v4h-4",
  shorts: "M5 4h14l1 16h-5l-3-8-3 8H4L5 4Z",
  layers: "m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  save: "M5 4h11l3 3v13H5V4ZM8 4v5h7V4M8 20v-6h8v6",
  zoom: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-5-5M8 11h6",
} as const;

export type IconName = keyof typeof PATHS;

export function Ico({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
