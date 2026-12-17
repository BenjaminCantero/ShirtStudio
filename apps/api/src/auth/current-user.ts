import {
  createParamDecorator,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import { ENV, type Env } from "../config/env";

/**
 * Aislamiento de la identidad: toda la API obtiene al usuario SOLO a través de `@CurrentUser()`
 * y `UserGuard`. Hoy no hay autenticación: `DevUserGuard` inyecta el usuario fijo de pruebas
 * (DEV_USER_ID). Para auth real, reemplazar `DevUserGuard` por un guard que valide la sesión/JWT
 * y rellene `request.user`; ni los controladores ni el servicio cambian.
 */
export interface AuthUser {
  id: string;
}

export type AuthedRequest = Request & { user?: AuthUser };

@Injectable()
export class DevUserGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    // Sin DEV_FIXED_USER=1 no hay identidad: toda ruta protegida responde 401.
    if (!this.env.devFixedUser) throw new UnauthorizedException("No autenticado");
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    request.user = { id: this.env.devUser.id };
    return true;
  }
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const user = ctx.switchToHttp().getRequest<AuthedRequest>().user;
  if (!user) throw new UnauthorizedException("No autenticado");
  return user;
});
