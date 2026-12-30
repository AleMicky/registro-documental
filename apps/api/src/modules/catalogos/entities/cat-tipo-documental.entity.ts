import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum DisposicionFinal {
  CONSERVAR = 'CONSERVAR',
  ARCHIVAR = 'ARCHIVAR',
  ELIMINAR = 'ELIMINAR',
}

@Entity({ name: 'cat_tipos_documentales' })
export class CatTipoDocumental {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'site_id', type: 'varchar', length: 120, nullable: true })
  siteId: string | null;

  @Column({ type: 'varchar', length: 40 })
  codigo: string;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ name: 'prefijo_codigo', type: 'varchar', length: 20, nullable: true })
  prefijoCodigo: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  /** Otros nombres separados por comas; el buscador los reconoce. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  sinonimos: string | null;

  @Column({ name: 'plazo_retencion_anios', type: 'int', nullable: true })
  plazoRetencionAnios: number | null;

  @Column({
    name: 'disposicion_final',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  disposicionFinal: DisposicionFinal | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
