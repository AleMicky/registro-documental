import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CatCampoAtributo } from '../entities/cat-campo-atributo.entity';
import { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CatCampoOpcionAtributo } from '../entities/cat-campo-opcion-atributo.entity';
import { CatCampoOpcion } from '../entities/cat-campo-opcion.entity';

export interface TerminoConSinonimos {
  termino: string;
  sinonimos: string[];
}

@Injectable()
export class CampoSinonimosService {
  constructor(
    @InjectRepository(CatCampoDocumento)
    private readonly campos: Repository<CatCampoDocumento>,
    @InjectRepository(CatCampoOpcion)
    private readonly opciones: Repository<CatCampoOpcion>,
    @InjectRepository(CatCampoAtributo)
    private readonly atributos: Repository<CatCampoAtributo>,
    @InjectRepository(CatCampoOpcionAtributo)
    private readonly valores: Repository<CatCampoOpcionAtributo>,
  ) {}

  /** Opciones de un campo con los valores de su atributo "Sinónimos". */
  async listar(clave: string): Promise<TerminoConSinonimos[]> {
    const campo = await this.campos.findOne({ where: { clave } });
    if (!campo) return [];
    const [opciones, atributo] = await Promise.all([
      this.opciones.find({ where: { campoId: campo.id } }),
      this.atributos.findOne({
        where: { campoId: campo.id, etiqueta: 'Sinónimos' },
      }),
    ]);
    const valores =
      atributo && opciones.length
        ? await this.valores.find({
            where: {
              atributoId: atributo.id,
              opcionId: In(opciones.map((o) => o.id)),
            },
          })
        : [];
    const porOpcion = new Map(valores.map((v) => [v.opcionId, v.valor]));

    return opciones.map((o) => ({
      termino: o.codigo,
      sinonimos: (porOpcion.get(o.id) ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }));
  }
}
