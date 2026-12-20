import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'auditoria_logs' })
export class AuditoriaLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  usuario: string;

  @Column({ type: 'varchar', length: 80 })
  accion: string;

  @Column({ name: 'recurso_tipo', type: 'varchar', length: 60 })
  recursoTipo: string;

  @Column({ name: 'recurso_id', type: 'varchar', length: 128, nullable: true })
  recursoId: string | null;

  @Column({
    name: 'recurso_nombre',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  recursoNombre: string | null;

  @Column({ type: 'jsonb', nullable: true })
  detalle: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ip: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
