import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';
import { Usuario } from './entities/usuario.entity.js';
import { hashPassword } from './password.util.js';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const { password, ...datos } = createUsuarioDto;
    const usuario = this.usuarioRepository.create({
      ...datos,
      password_hash: await hashPassword(password),
    });
    try {
      return await this.usuarioRepository.save(usuario);
    } catch (error) {
      this.manejarErrorBD(error);
      throw error;
    }
  }

  async findAll(): Promise<Usuario[]> {
    return this.usuarioRepository.find({ order: { username: 'ASC' } });
  }

  async findOne(id: string): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
    if (!usuario) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    return usuario;
  }

  async update(id: string, updateUsuarioDto: UpdateUsuarioDto): Promise<Usuario> {
    const usuario = await this.findOne(id);
    const { password, ...datos } = updateUsuarioDto;
    this.usuarioRepository.merge(usuario, datos);
    // Solo se vuelve a cifrar si llega una contraseña nueva
    if (password) {
      usuario.password_hash = await hashPassword(password);
    }
    try {
      return await this.usuarioRepository.save(usuario);
    } catch (error) {
      this.manejarErrorBD(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ mensaje: string; id_usuario: string }> {
    const usuario = await this.findOne(id);
    try {
      await this.usuarioRepository.remove(usuario);
    } catch (error) {
      this.manejarErrorBD(error);
      throw error;
    }
    return { mensaje: 'Usuario eliminado correctamente', id_usuario: id };
  }

  // Traduce los errores de PostgreSQL a respuestas HTTP claras
  //  23505 = UNIQUE (username o id_persona repetidos)  -> 409
  //  23503 = clave foránea (persona inexistente o usuario con roles asignados)
  private manejarErrorBD(error: unknown): void {
    if (!(error instanceof QueryFailedError)) return;
    const { code, constraint } = error as QueryFailedError & { code?: string; constraint?: string };
    if (code === '23505') {
      throw new ConflictException(
        constraint?.includes('username')
          ? 'Ya existe un usuario con ese username'
          : 'La persona indicada ya tiene un usuario',
      );
    }
    if (code === '23503') {
      if (constraint === 'fk_usuario_rol_usuario') {
        throw new ConflictException('El usuario tiene roles asignados; elimine primero sus asignaciones');
      }
      throw new NotFoundException('La persona indicada no existe');
    }
  }
}
