import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    if (status === Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      this.logger.error(
        `[${request.method}] ${request.url} - ${
          exception instanceof Error ? exception.message : 'Unknown error'
        }`,
        exception instanceof Error ? exception.stack : '',
      );
    }

    // Preserve the original payload if it's a known NestJS HTTP exception (e.g., class-validator)
    if (exceptionResponse && typeof exceptionResponse === 'object') {
      response.status(status).json({
        ...exceptionResponse,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    } else {
      // Default structure for unknown or generic errors
      response.status(status).json({
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        message:
          status === Number(HttpStatus.INTERNAL_SERVER_ERROR)
            ? 'Internal server error'
            : (exception as Error).message || 'An error occurred',
      });
    }
  }
}
