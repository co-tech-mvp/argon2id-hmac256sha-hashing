import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { PinHashError } from "../errors.js";

@Catch()
export class PinExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{
      status: (code: number) => { json: (body: unknown) => void };
    }>();

    if (exception instanceof PinHashError) {
      response.status(400).json({ error: exception.code });
      return;
    }

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json({ error: "INVALID_REQUEST" });
      return;
    }

    response.status(500).json({ error: "HASH_FAILED" });
  }
}
