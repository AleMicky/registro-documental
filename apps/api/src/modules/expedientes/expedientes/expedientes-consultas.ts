import { NotFoundException } from '@nestjs/common';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
} from '../../../common';
import type { AuthenticatedUser } from '../../auth';
import type { ListExpedientesQueryDto } from '../dto/expediente.dto';
import { Expediente } from '../entities/expediente.entity';
import { ExpedientesBase } from './expedientes.base';

export class ExpedientesConsultas extends ExpedientesBase {
  async findAll(
    query: ListExpedientesQueryDto,
    user?: AuthenticatedUser,
  ): Promise<PaginatedResponse<Expediente>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.expedienteRepo
      .createQueryBuilder('expediente')
      .orderBy('expediente.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (user && !this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService
        .listUserSites(user.username)
        .catch(() => []);
      const sitePathClauses = userSites.map(
        (_, index) => `expediente.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );

      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(expediente.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          {
            currentUsername: user.username,
            ...sitePathParams,
          },
        );
      } else {
        qb.andWhere('expediente.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }
    }

    if (query.estado) {
      qb.andWhere('expediente.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(expediente.codigo ILIKE :term OR expediente.titulo ILIKE :term)',
        { term },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  async findOne(id: string, user?: AuthenticatedUser): Promise<Expediente> {
    const expediente = await this.expedienteRepo.findOne({
      where: { id },
      relations: { documentos: true },
    });

    if (!expediente) {
      throw new NotFoundException(
        `No se encontró el expediente con ID "${id}".`,
      );
    }

    if (user && expediente.alfrescoFolderId) {
      await this.alfrescoService.assertUserNodePermission(
        expediente.alfrescoFolderId,
        user,
        'read',
        { ownerUsername: expediente.creadoPor },
      );
    }

    return expediente;
  }
}
