import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CatArea } from './cat-area.entity';
import { CatTipoDocumental } from './cat-tipo-documental.entity';

export enum CorrelativoEntidad {
  DOCUMENTO = 'DOCUMENTO',
  EXPEDIENTE = 'EXPEDIENTE',
}

export enum CorrelativoReinicio {
  ANUAL = 'ANUAL',
  CONTINUO = 'CONTINUO',
}

@Entity({ name: 'cat_correlativos_series' })
export class CatCorrelativoSerie {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: CorrelativoEntidad.DOCUMENTO,
  })
  entidad: CorrelativoEntidad;

  @Column({ name: 'tipo_documental_id', type: 'uuid', nullable: true })
  tipoDocumentalId: string | null;

  @ManyToOne(() => CatTipoDocumental, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tipo_documental_id' })
  tipoDocumental?: CatTipoDocumental | null;

  @Column({ name: 'area_id', type: 'uuid', nullable: true })
  areaId: string | null;

  @ManyToOne(() => CatArea, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area?: CatArea | null;

  @Column({ type: 'varchar', length: 20 })
  prefijo: string;

  @Column({
    type: 'varchar',
    length: 120,
    default: '{PREFIJO}-{ANIO}-{SEQ:4}',
  })
  formato: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: CorrelativoReinicio.ANUAL,
  })
  reinicio: CorrelativoReinicio;

  @Column({ name: 'numero_inicial', type: 'int', default: 1 })
  numeroInicial: number;

  @Column({ name: 'auto_asignar', type: 'boolean', default: true })
  autoAsignar: boolean;

  @Column({ name: 'permitir_manual', type: 'boolean', default: true })
  permitirManual: boolean;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
