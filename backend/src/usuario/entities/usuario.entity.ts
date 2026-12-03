import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { Exclude } from 'class-transformer';

// Mapea la tabla usuario creada en PostgreSQL
@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id_usuario!: string;

  // FK a persona (UNIQUE: una persona tiene como máximo un usuario)
  @Column({ type: 'uuid', unique: true })
  id_persona!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username!: string;

  // @Exclude: nunca se devuelve en las respuestas HTTP (ClassSerializerInterceptor)
  @Exclude()
  @Column({ type: 'varchar', length: 255 })
  password_hash!: string;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion!: Date;
}
