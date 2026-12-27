import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';

/** Asociaciones entre nodos (peer associations) de Alfresco. */
@Injectable()
export class AlfrescoAsociacionesService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  /** Idempotente: una asociación que ya existe no es un error. */
  async crear(
    sourceId: string,
    targetId: string,
    assocType: string,
  ): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(sourceId)}/targets`,
    );
    try {
      await this.http.requestVoid(url, {
        method: 'POST',
        body: JSON.stringify({ targetId, assocType }),
      });
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
    }
  }

  /** Idempotente: si el nodo o la asociación ya no existen, no hay error. */
  async eliminar(
    sourceId: string,
    targetId: string,
    assocType: string,
  ): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(sourceId)}/targets/${encodeURIComponent(targetId)}`,
      { assocType },
    );
    try {
      await this.http.requestVoid(url, { method: 'DELETE' });
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
    }
  }
}
