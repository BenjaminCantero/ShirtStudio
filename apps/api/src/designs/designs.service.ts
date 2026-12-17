import { randomUUID } from "node:crypto";
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import {
  findSeedTemplate,
  migrateKitDesign,
  SEED_FONT_IDS,
  type KitDesign,
} from "@shirtstudio/shared";
import { z, ZodError } from "zod";
import type { Design } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type {
  CreateDesignInput,
  DesignDto,
  DesignPage,
  UpdateDesignInput,
} from "./designs.schemas";

const CURRENT_VERSION = 2;
/** Solo la cabecera necesaria para resolver la plantilla; el resto lo valida el contrato. */
const HeadSchema = z.object({ template_id: z.uuid(), template_version: z.int().positive() });
/** Nombres históricos de fuente v1 → IDs autorizados (identidad para los IDs de seed). */
const FONT_IDS = Object.fromEntries(SEED_FONT_IDS.map((id) => [id, id]));

function zodMessage(error: ZodError): string {
  return error.issues.map((i) => `${i.path.join(".") || "datos"}: ${i.message}`).join("; ");
}

@Injectable()
export class DesignsService {
  private readonly logger = new Logger(DesignsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Valida `datos` con el contrato compartido contra la plantilla que declaran. Acepta v1 o v2 y
   * devuelve siempre v2 normalizado (colores en mayúsculas, texto NFC).
   */
  normalize(datos: unknown): KitDesign {
    const head = HeadSchema.safeParse(datos);
    if (!head.success)
      throw new UnprocessableEntityException(`Diseño inválido: ${zodMessage(head.error)}`);
    const template = findSeedTemplate(head.data.template_id, head.data.template_version);
    if (!template) throw new UnprocessableEntityException("Plantilla desconocida o sin soporte");
    try {
      return migrateKitDesign(datos, template, { base_layer_id: randomUUID(), font_ids: FONT_IDS });
    } catch (error) {
      if (error instanceof ZodError)
        throw new UnprocessableEntityException(`Diseño inválido: ${zodMessage(error)}`);
      if (error instanceof Error)
        throw new UnprocessableEntityException(`Diseño inválido: ${error.message}`);
      throw error;
    }
  }

  /** Aplica la migración de versión al leer; los datos guardados nunca se reescriben aquí. */
  private toDto(row: Design): DesignDto {
    let datos: KitDesign;
    try {
      datos = this.normalize(row.datos);
    } catch (error) {
      this.logger.error(`Diseño ${row.id} ilegible: ${String(error)}`);
      throw new InternalServerErrorException("El diseño guardado no se puede leer");
    }
    return {
      id: row.id,
      nombre: row.nombre,
      schemaVersion: datos.schema_version,
      datos,
      miniatura: row.miniatura,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async list(userId: string, page: number, limit: number): Promise<DesignPage> {
    const where = { userId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.design.count({ where }),
      this.prisma.design.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items: rows.map((r) => this.toDto(r)), page, limit, total };
  }

  /** Siempre filtra por dueño: un diseño ajeno es indistinguible de uno inexistente (404). */
  private async findOwned(userId: string, id: string): Promise<Design> {
    const row = await this.prisma.design.findFirst({ where: { id, userId } });
    if (!row) throw new NotFoundException("Diseño no encontrado");
    return row;
  }

  async get(userId: string, id: string): Promise<DesignDto> {
    return this.toDto(await this.findOwned(userId, id));
  }

  async create(userId: string, input: CreateDesignInput): Promise<DesignDto> {
    const datos = this.normalize(input.datos);
    const row = await this.prisma.design
      .create({
        data: {
          ...(input.id && { id: input.id }),
          userId,
          nombre: input.nombre,
          schemaVersion: CURRENT_VERSION,
          datos,
          miniatura: input.miniatura ?? null,
        },
      })
      .catch((error: unknown) => {
        // Id ya usado (reintento o doble envío): 409, el cliente pasa a actualizar.
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "P2002"
        )
          throw new ConflictException("El diseño ya existe");
        throw error;
      });
    return this.toDto(row);
  }

  async update(userId: string, id: string, input: UpdateDesignInput): Promise<DesignDto> {
    await this.findOwned(userId, id);
    const datos = input.datos === undefined ? undefined : this.normalize(input.datos);
    // updateMany con userId: el chequeo de propiedad también protege la escritura (carreras).
    const { count } = await this.prisma.design.updateMany({
      where: { id, userId },
      data: {
        ...(input.nombre !== undefined && { nombre: input.nombre }),
        ...(datos !== undefined && { datos, schemaVersion: CURRENT_VERSION }),
        ...(input.miniatura !== undefined && { miniatura: input.miniatura }),
      },
    });
    if (count === 0) throw new NotFoundException("Diseño no encontrado");
    return this.get(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.design.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException("Diseño no encontrado");
  }
}
