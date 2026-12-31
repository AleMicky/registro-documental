import {
  buildPaginatedResponse,
  type PaginatedResponse,
} from '../../../../common';
import type { AuthenticatedUser } from '../../../auth';
import type { ListDocumentosQueryDto } from '../../dto/list-documentos.dto';
import { Documento } from '../../entities/documento.entity';
import { DocumentosBase } from './documentos.base';

export class DocumentosConsultas extends DocumentosBase {
  async findAll(
    query: ListDocumentosQueryDto,
    user?: AuthenticatedUser,
  ): Promise<PaginatedResponse<Documento>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.ordenarPor) {
      qb.orderBy(
        `documento.${query.ordenarPor}`,
        query.direccion === 'desc' ? 'DESC' : 'ASC',
        'NULLS LAST',
      );
    }
    if (query.ordenarPor !== 'createdAt') {
      qb.addOrderBy('documento.createdAt', 'DESC');
    }
    // Desempate estable: sin él un registro podría repetirse entre páginas.
    qb.addOrderBy('documento.id', 'ASC');

    if (user && !this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService
        .listUserSites(user.username)
        .catch(() => []);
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
          {
            currentUsername: user.username,
            ...sitePathParams,
          },
        );
      } else {
        qb.andWhere('documento.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }

      const restringidos = this.accessService.canReadReservada(user)
        ? []
        : await this.accessService.getNivelesRestringidos();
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

    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    if (query.tipoDocumental) {
      qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
        tipoDocumental: query.tipoDocumental,
      });
    }

    if (query.estado) {
      qb.andWhere('documento.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.nombreArchivo ILIKE :term)',
        { term },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    return this.accessService.findOne(id, user);
  }
}
