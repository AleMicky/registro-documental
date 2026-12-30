import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import { CarpetaMetadatosService } from '../../repositorio/services/carpeta-metadatos.service';
import { Documento } from '../entities/documento.entity';
import { resolverAlcance } from '../utils/busqueda-alcance';
import type { SitioBusqueda } from '../types/documentos.types';
import { aplicarAlcance } from '../utils/busqueda-filtros';
import { listarSitiosVisibles } from '../utils/busqueda-sitios';
import { parseStringArrayInput } from '../utils/metadatos-transform.util';
import { DocumentosAccessService } from './documentos-access.service';

/** La ficha los pide aunque el sitio no los configure. */
const CAMPOS_SIEMPRE_PEDIDOS = ['titulo', 'fechaDocumento'];

@Injectable()
export class DocumentosValoresService {
  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    private readonly camposService: CamposDocumentoService,
    private readonly carpetaMetadatos: CarpetaMetadatosService,
  ) {}

  /**
   * Sitios donde busca el usuario, con los metadatos que pide su formulario:
   * los configurados en el sitio más los que la ficha pide siempre.
   */
  async listarSitios(user: AuthenticatedUser): Promise<SitioBusqueda[]> {
    const alcance = await resolverAlcance(
      {
        alfrescoService: this.alfrescoService,
        accessService: this.accessService,
      },
      user,
    );
    const [sitios, visibles, campos] = await Promise.all([
      listarSitiosVisibles(this.alfrescoService, alcance),
      this.carpetaMetadatos.listCamposVisiblesPorSitio(),
      this.camposService.list(true, 'DOCUMENTO'),
    ]);
    return sitios.map(({ id, title }) => {
      const pedidos = new Set([
        ...CAMPOS_SIEMPRE_PEDIDOS,
        ...(visibles[id] ?? []),
      ]);
      return {
        id,
        titulo: title || id,
        campos: campos.map((c) => c.clave).filter((c) => pedidos.has(c)),
      };
    });
  }

  /**
   * Valores en uso de un metadato de tipo lista (no tiene opciones en el
   * catálogo), solo de los documentos que el usuario puede ver.
   */
  async listar(clave: string, user: AuthenticatedUser): Promise<string[]> {
    const campos = await this.camposService.list(false, 'DOCUMENTO');
    const campo = campos.find((c) => c.clave === clave);
    const esColumna = this.documentoRepo.metadata.columns.some(
      (c) => c.propertyName === clave,
    );
    if (campo?.tipoControl !== 'LISTA' || (campo.esSistema && !esColumna)) {
      throw new BadRequestException(`"${clave}" no es un metadato de lista.`);
    }

    const alcance = await resolverAlcance(
      {
        alfrescoService: this.alfrescoService,
        accessService: this.accessService,
      },
      user,
    );
    const qb = this.documentoRepo.createQueryBuilder('documento');
    if (campo.esSistema) {
      qb.select(`DISTINCT CAST(documento.${clave} AS text)`, 'valor');
    } else {
      qb.select('DISTINCT documento.metadatosExtra ->> :clave', 'valor');
      qb.setParameter('clave', clave);
    }
    aplicarAlcance(qb, alcance);
    const filas = await qb.getRawMany<{ valor: string | null }>();

    // El filtro no distingue mayúsculas: "Pry-1" y "PRY-1" son el mismo valor.
    const unicos = new Map<string, string>();
    for (const valor of filas.flatMap(
      (f) => parseStringArrayInput(f.valor) ?? [],
    )) {
      const llave = valor.toUpperCase();
      if (!unicos.has(llave)) unicos.set(llave, valor);
    }
    return [...unicos.values()].sort((a, b) => a.localeCompare(b, 'es'));
  }
}
