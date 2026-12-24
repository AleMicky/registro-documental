import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_campo_opcion_condiciones' })
export class CatCampoOpcionCondicion extends AuditableEntity {
  @Column({ name: 'opcion_id', type: 'uuid' })
  opcionId: string;

  /** Padre: una opción de otro campo o un tipo documental del catálogo. */
  @Column({ name: 'opcion_padre_id', type: 'uuid', nullable: true })
  opcionPadreId: string | null;

  @Column({ name: 'tipo_documental_id', type: 'uuid', nullable: true })
  tipoDocumentalId: string | null;
}
