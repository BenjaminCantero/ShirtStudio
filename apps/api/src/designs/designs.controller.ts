import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import type { ZodType } from "zod";
import { CurrentUser, DevUserGuard, type AuthUser } from "../auth/current-user";
import {
  CreateDesignSchema,
  ListQuerySchema,
  UpdateDesignSchema,
  type CreateDesignInput,
  type DesignDto,
  type DesignPage,
  type UpdateDesignInput,
} from "./designs.schemas";
import { DesignsService } from "./designs.service";

function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException({
      statusCode: 400,
      message: "Solicitud inválida",
      errors: result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  return result.data;
}

@Controller("api/v1/designs")
@UseGuards(DevUserGuard)
export class DesignsController {
  constructor(private readonly designs: DesignsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: unknown): Promise<DesignPage> {
    const { page, limit } = parse(ListQuerySchema, query);
    return this.designs.list(user.id, page, limit);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string): Promise<DesignDto> {
    return this.designs.get(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<DesignDto> {
    const input: CreateDesignInput = parse(CreateDesignSchema, body);
    return this.designs.create(user.id, input);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ): Promise<DesignDto> {
    const input: UpdateDesignInput = parse(UpdateDesignSchema, body);
    return this.designs.update(user.id, id, input);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.designs.remove(user.id, id);
  }
}
