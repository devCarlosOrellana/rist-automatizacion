import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap, catchError, throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, body, headers } = req;
    const userAgent = headers['user-agent'] || '';
    const userId = req.user?.sub || 'anon';

    const now = Date.now();

    // Log incoming request
    this.logger.log(
      `→ ${method} ${url} [user: ${userId}] ${body && Object.keys(body).length
        ? `body: ${JSON.stringify(body)}`
        : ''
      }`,
    );

    return next.handle().pipe(
      tap((data) => {
        const res = context.switchToHttp().getResponse();
        const ms = Date.now() - now;
        this.logger.log(
          `← ${method} ${url} ${res.statusCode} (${ms}ms)`,
        );
      }),
      catchError((err) => {
        const ms = Date.now() - now;
        const status = err.status || err.getStatus?.() || 500;
        const message =
          err.response?.message || err.message || 'Internal error';
        this.logger.error(
          `← ${method} ${url} ${status} (${ms}ms) — ${Array.isArray(message) ? message.join('; ') : message
          }`,
        );
        return throwError(() => err);
      }),
    );
  }
}
