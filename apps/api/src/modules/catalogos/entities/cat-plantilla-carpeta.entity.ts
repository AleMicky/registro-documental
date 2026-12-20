import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface PlantillaCarpetaPermission {
  authorityId: string;
  name: string;
  accessStatus: 'ALLOWED' | 'DENIED';
}

export interface PlantillaCarpetaNodo {
  name: string;
  title?: string;
  description?: string;
  breakInheritance?: boolean;
  permissions?: PlantillaCarpetaPermission[];
  children?: PlantillaCarpetaNodo[];
}

@Entity({ name: 'cat_plantillas_carpetas' })
export class CatPlantillaCarpeta {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  estructura: PlantillaCarpetaNodo[];

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
