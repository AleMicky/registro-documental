import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_formatos_archivo' })
export class CatFormatoArchivo extends AuditableEntity {
  @Column({ type: 'varchar', length: 80 })
  categoria: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  extension: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 150, nullable: true })
  mimeType: string | null;

  @Column({ name: 'visualizable_web', type: 'boolean', default: false })
  visualizableWeb: boolean;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
