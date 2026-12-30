import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaLog } from './entities/auditoria-log.entity';

interface NodoModificado {
  id: string;
  modifiedAt?: string;
  modifiedByUser?: { id: string; displayName: string };
}

interface UltimoCambio {
  nodo: string;
  usuario: string;
  fecha: Date;
}

/** Diferencia admitida entre el reloj de Alfresco y el de PostgreSQL. */
const TOLERANCIA_MS = 5_000;
const VIGENCIA_NOMBRE_MS = 10 * 60_000;

/**
 * La aplicación usa una sola cuenta en Alfresco, que figura como autora de todo.
 * Aquí se sustituye por la persona que hizo el cambio según la auditoría.
 */
@Injectable()
export class AutoriaNodosService {
  private readonly logger = new Logger(AutoriaNodosService.name);
  private readonly nombres = new Map<
    string,
    { nombre: string; vence: number }
  >();

  constructor(
    @InjectRepository(AuditoriaLog)
    private readonly auditoriaRepo: Repository<AuditoriaLog>,
    private readonly alfrescoService: AlfrescoService,
  ) {}

  async conPersonaReal<T extends NodoModificado>(nodos: T[]): Promise<T[]> {
    if (nodos.length === 0) return nodos;
    try {
      const cambios = await this.ultimosCambios(nodos.map((n) => n.id));
      return await Promise.all(
        nodos.map(async (nodo) => {
          const cambio = cambios.get(nodo.id);
          // Un cambio posterior se hizo directamente en Alfresco.
          if (
            !cambio ||
            !nodo.modifiedAt ||
            Date.parse(nodo.modifiedAt) >
              new Date(cambio.fecha).getTime() + TOLERANCIA_MS
          ) {
            return nodo;
          }
          return {
            ...nodo,
            modifiedByUser: {
              id: cambio.usuario,
              displayName: await this.nombreDe(cambio.usuario),
            },
          };
        }),
      );
    } catch (error) {
      this.logger.warn(
        `No se pudo obtener la autoría de los nodos: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return nodos;
    }
  }

  private async ultimosCambios(
    ids: string[],
  ): Promise<Map<string, UltimoCambio>> {
    const filas = await this.auditoriaRepo.query<UltimoCambio[]>(
      `SELECT DISTINCT ON (n.nodo) n.nodo, l.usuario, l.created_at AS fecha
         FROM auditoria_logs l
        CROSS JOIN LATERAL
              jsonb_array_elements_text(l.detalle -> 'nodosModificados') AS n(nodo)
        WHERE l.detalle -> 'nodosModificados' ?| $1::text[]
          AND n.nodo = ANY($1::text[])
        ORDER BY n.nodo, l.created_at DESC`,
      [ids],
    );
    return new Map(filas.map((fila) => [fila.nodo, fila]));
  }

  private async nombreDe(usuario: string): Promise<string> {
    const guardado = this.nombres.get(usuario);
    if (guardado && guardado.vence > Date.now()) return guardado.nombre;

    const nombre = await this.alfrescoService
      .getPerson(usuario)
      .then((p) => [p.firstName, p.lastName].filter(Boolean).join(' ').trim())
      .catch(() => '');
    const visible = nombre || usuario;
    this.nombres.set(usuario, {
      nombre: visible,
      vence: Date.now() + VIGENCIA_NOMBRE_MS,
    });
    return visible;
  }
}
