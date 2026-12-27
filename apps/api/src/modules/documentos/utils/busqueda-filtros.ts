import type { SelectQueryBuilder } from 'typeorm';
import type { AlfrescoUserSite } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import type { Documento } from '../entities/documento.entity';

export function aplicarAlcance(
  qb: SelectQueryBuilder<Documento>,
  {
    isAdmin,
    userSites,
    restringidos,
    user,
  }: {
    isAdmin: boolean;
    userSites: AlfrescoUserSite[];
    restringidos: string[];
    user: AuthenticatedUser;
  },
): void {
  if (!isAdmin) {
    const sitePathClauses = userSites.map(
      (_, index) => `documento.alfrescoPath LIKE :sitePath${index}`,
    );
    const sitePathParams = Object.fromEntries(
      userSites.map((site, index) => [
        `sitePath${index}`,
        `%/Sites/${site.id}/%`,
      ]),
    );
    if (sitePathClauses.length > 0) {
      qb.andWhere(
        `(documento.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
        { currentUsername: user.username, ...sitePathParams },
      );
    } else {
      qb.andWhere('documento.creadoPor = :currentUsername', {
        currentUsername: user.username,
      });
    }

    if (restringidos.length > 0) {
      qb.andWhere(
        '(documento.confidencialidad IS NULL OR documento.confidencialidad NOT IN (:...restringidos) OR documento.creadoPor = :currentUsername)',
        {
          restringidos,
          currentUsername: user.username,
        },
      );
    }
  }
}

export function aplicarFiltros(
  qb: SelectQueryBuilder<Documento>,
  query: BuscarDocumentosQueryDto,
  estadosVigentes: string[] = [],
): void {
  if (query.tipoDocumental?.trim()) {
    qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
      tipoDocumental: query.tipoDocumental.trim().toUpperCase(),
    });
  }
  if (query.especialidadCodigo?.trim()) {
    qb.andWhere('documento.especialidadCodigo = :especialidadCodigo', {
      especialidadCodigo: query.especialidadCodigo.trim().toUpperCase(),
    });
  }
  if (query.etapaCodigo?.trim()) {
    qb.andWhere('documento.etapaCodigo = :etapaCodigo', {
      etapaCodigo: query.etapaCodigo.trim().toUpperCase(),
    });
  }
  if (query.confidencialidad?.trim()) {
    qb.andWhere('documento.confidencialidad = :confidencialidad', {
      confidencialidad: query.confidencialidad.trim().toUpperCase(),
    });
  }
  if (query.estado?.trim()) {
    qb.andWhere('documento.estado = :estado', {
      estado: query.estado.trim().toUpperCase(),
    });
  }
  if (query.soloVigentes) {
    if (estadosVigentes.length === 0) {
      qb.andWhere('1 = 0');
    } else {
      qb.andWhere('documento.estado IN (:...estadosVigentes)', {
        estadosVigentes,
      });
    }
  }
  if (query.revision?.trim()) {
    qb.andWhere('documento.revision = :revision', {
      revision: query.revision.trim().toUpperCase(),
    });
  }
  if (query.fechaDesde) {
    qb.andWhere('documento.fechaDocumento >= :fechaDesde', {
      fechaDesde: query.fechaDesde,
    });
  }
  if (query.fechaHasta) {
    qb.andWhere('documento.fechaDocumento <= :fechaHasta', {
      fechaHasta: query.fechaHasta,
    });
  }
  if (query.proyectoRelacionado?.trim()) {
    qb.andWhere('documento.proyectosRelacionados @> :pryRel::jsonb', {
      pryRel: JSON.stringify([query.proyectoRelacionado.trim().toUpperCase()]),
    });
  }
}

export function aplicarPalabrasClave(
  qb: SelectQueryBuilder<Documento>,
  terminos: string[],
): void {
  if (terminos.length === 0) return;
  const clausulas = terminos.map(
    (_, idx) => `documento.palabrasClave::text ILIKE :kwTerm${idx}`,
  );
  qb.andWhere(
    `(${clausulas.join(' OR ')})`,
    Object.fromEntries(
      terminos.map((termino, idx) => [`kwTerm${idx}`, `%${termino}%`]),
    ),
  );
}

export function tieneFiltrosDeMetadatos(
  query: BuscarDocumentosQueryDto,
): boolean {
  return Boolean(
    query.tipoDocumental?.trim() ||
    query.especialidadCodigo?.trim() ||
    query.etapaCodigo?.trim() ||
    query.confidencialidad?.trim() ||
    query.estado?.trim() ||
    query.soloVigentes ||
    query.revision?.trim() ||
    query.fechaDesde ||
    query.fechaHasta ||
    query.palabraClave?.trim() ||
    query.proyectoRelacionado?.trim() ||
    query.expedienteId,
  );
}
