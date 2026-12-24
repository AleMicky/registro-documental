import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_campo_opcion_atributos' })
export class CatCampoOpcionAtributo extends AuditableEntity {
  @Column({ name: 'opcion_id', type: 'uuid' })
  opcionId: string;

  @Column({ name: 'atributo_id', type: 'uuid' })
  atributoId: string;

  @Column({ name: 'valor', type: 'varchar', length: 255 })
  valor: string;
}
