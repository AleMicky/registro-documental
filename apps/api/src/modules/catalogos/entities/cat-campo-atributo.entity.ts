import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_campo_atributos' })
export class CatCampoAtributo extends AuditableEntity {
  @Column({ name: 'campo_id', type: 'uuid' })
  campoId: string;

  @Column({ name: 'etiqueta', type: 'varchar', length: 120 })
  etiqueta: string;

  @Column({ name: 'tipo', type: 'varchar', length: 20 })
  tipo: 'TEXTO' | 'NUMERO';
}
