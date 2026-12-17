import { z } from "zod";

/** Miniatura opcional: solo data URL de imagen raster, acotada para no inflar la tabla. */
export const MINIATURA_MAX_CHARS = 150_000;
const miniatura = z
  .string()
  .max(MINIATURA_MAX_CHARS, "La miniatura es demasiado grande")
  .regex(
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
    "La miniatura debe ser una data URL PNG, JPEG o WebP en base64",
  );

const nombre = z
  .string()
  .trim()
  .min(1, "El nombre es obligatorio")
  .max(120, "Máximo 120 caracteres");

export const CreateDesignSchema = z.strictObject({
  /** Id generado por el cliente: hace idempotente el guardado (un reintento no duplica). */
  id: z.uuid().optional(),
  nombre,
  datos: z.unknown().refine((v) => v !== undefined, "datos es obligatorio"),
  miniatura: miniatura.nullable().optional(),
});

export const UpdateDesignSchema = z
  .strictObject({
    nombre: nombre.optional(),
    datos: z.unknown().optional(),
    miniatura: miniatura.nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Indica al menos un campo");

export const ListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateDesignInput = z.infer<typeof CreateDesignSchema>;
export type UpdateDesignInput = z.infer<typeof UpdateDesignSchema>;
export type ListQuery = z.infer<typeof ListQuerySchema>;

export type { DesignDto, DesignPage } from "@shirtstudio/shared";
