import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  applyDecorators,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor, MulterModule } from '@nestjs/platform-express';
import { finalize, type Observable } from 'rxjs';

const MAXIMO_MB_POR_DEFECTO = 250;

/** Multer en disco y con tamaño máximo (`UPLOAD_MAX_MB`). */
export const SubidasModule = MulterModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const maximoMb =
      Number(config.get<string>('UPLOAD_MAX_MB')) || MAXIMO_MB_POR_DEFECTO;
    return {
      dest: tmpdir(),
      limits: { fileSize: maximoMb * 1024 * 1024, files: 1 },
    };
  },
});

@Injectable()
export class BorrarArchivoTemporalInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<{ file?: { path?: string } }>();

    return next.handle().pipe(
      finalize(() => {
        const path = request.file?.path;
        if (path) void rm(path, { force: true });
      }),
    );
  }
}

/** Recibe el campo `file` en un temporal que se borra al responder. */
export function ArchivoSubido() {
  return applyDecorators(
    UseInterceptors(FileInterceptor('file'), BorrarArchivoTemporalInterceptor),
  );
}
