import { Column, Entity, OneToMany } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Documento } from '../../documentos/entities/documento.entity';

export enum ExpedienteEstado {
  BORRADOR = 'BORRADOR',
  EN_TRAMITE = 'EN_TRAMITE',
  ARCHIVADO = 'ARCHIVADO',
  CERRADO = 'CERRADO',
}

@Entity({ name: 'expedientes' })
export class Expediente extends AuditableEntity {
  @Column({ type: 'varchar', length: 80, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 255 })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({
    type: 'varchar',
    length: 30,
    default: ExpedienteEstado.BORRADOR,
  })
  estado: ExpedienteEstado;

  @Column({
    name: 'alfresco_folder_id',
    type: 'varchar',
    length: 128,
    unique: true,
    nullable: true,
  })
  alfrescoFolderId: string | null;

  @Column({
    name: 'alfresco_path',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  alfrescoPath: string | null;

  @Column({
    name: 'tipo_proyecto',
    type: 'varchar',
    length: 80,
    nullable: true,
  })
  tipoProyecto: string | null;

  @Column({
    name: 'responsable_unidad',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  responsableUnidad: string | null;

  @Column({
    name: 'plantilla_carpeta_id',
    type: 'uuid',
    nullable: true,
  })
  plantillaCarpetaId: string | null;

  @OneToMany(() => Documento, (documento) => documento.expediente)
  documentos: Documento[];
}
