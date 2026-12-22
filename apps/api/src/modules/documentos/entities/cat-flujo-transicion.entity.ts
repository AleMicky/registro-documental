import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_flujo_transiciones' })
export class CatFlujoTransicion extends AuditableEntity {
  @Column({ name: 'estado_origen', type: 'varchar', length: 40 })
  estadoOrigen: string;

  @Column({ name: 'estado_destino', type: 'varchar', length: 40 })
  estadoDestino: string;

  @Column({ type: 'varchar', length: 80 })
  accion: string;

  @Column({ type: 'varchar', length: 120 })
  etiqueta: string;

  @Column({ name: 'requiere_comentario', type: 'boolean', default: false })
  requiereComentario: boolean;

  @Column({ name: 'requiere_evidencia', type: 'boolean', default: false })
  requiereEvidencia: boolean;

  @Column({ name: 'marca_aprobado', type: 'boolean', default: false })
  marcaAprobado: boolean;

  @Column({ name: 'marca_vigente', type: 'boolean', default: false })
  marcaVigente: boolean;

  @Column({
    name: 'permiso_requerido',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  permisoRequerido: string | null;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
