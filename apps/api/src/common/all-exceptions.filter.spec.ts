import { BadRequestException, type ArgumentsHost } from "@nestjs/common";
import { AllExceptionsFilter } from "./all-exceptions.filter";

function run(error: unknown) {
  const json = jest.fn<void, [unknown]>();
  const status = jest.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  new AllExceptionsFilter().catch(error, host);
  return { status, body: json.mock.calls[0]?.[0] };
}

describe("AllExceptionsFilter", () => {
  it("no filtra mensajes de Prisma ni stack en errores inesperados", () => {
    const err = new Error('Invalid `prisma.design.create()` invocation: relation "designs" ...');
    const { status, body } = run(err);
    expect(status).toHaveBeenCalledWith(500);
    expect(body).toEqual({ statusCode: 500, message: "Error interno del servidor" });
    expect(JSON.stringify(body)).not.toMatch(/prisma|designs|at /i);
  });

  it("deja pasar las excepciones HTTP", () => {
    const { status, body } = run(new BadRequestException("mal"));
    expect(status).toHaveBeenCalledWith(400);
    expect(body).toMatchObject({ statusCode: 400 });
  });
});
