import { Entity, PrimaryGeneratedColumn, Column, Unique } from 'typeorm';

// Mapea la tabla usuario_rol: asignación de un rol a un usuario (par único)
@Entity('usuario_rol')
@Unique('uq_usuario_rol', ['id_usuario', 'id_rol'])
export class UsuarioRol {
  @PrimaryGeneratedColumn('uuid')
  id_usuario_rol!: string;

  @Column({ type: 'uuid' })
  id_usuario!: string;

  @Column({ type: 'uuid' })
  id_rol!: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_asignacion!: Date;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;
}
