import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_matriz_codificacion' })
export class CatMatrizCodificacion extends AuditableEntity {
  @Column({ type: 'varchar', length: 60 })
  segmento: string;

  @Column({ type: 'varchar', length: 40 })
  codigo: string;

  @Column({ type: 'varchar', length: 255 })
  descripcion: string;

  @Column({ name: 'regla_aplicacion', type: 'text' })
  reglaAplicacion: string;

  @Column({ type: 'varchar', length: 120 })
  responsable: string;

  @Column({ type: 'boolean', default: true })
  vigente: boolean;

  @Column({ name: 'fecha_aprobacion', type: 'date', nullable: true })
  fechaAprobacion: string | null;
}
