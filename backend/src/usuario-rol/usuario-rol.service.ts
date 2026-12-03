import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto.js';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto.js';
import { UsuarioRol } from './entities/usuario-rol.entity.js';

@Injectable()
export class UsuarioRolService {
  constructor(
    @InjectRepository(UsuarioRol)
    private readonly usuarioRolRepository: Repository<UsuarioRol>,
  ) {}

  async create(createUsuarioRolDto: CreateUsuarioRolDto): Promise<UsuarioRol> {
    const asignacion = this.usuarioRolRepository.create(createUsuarioRolDto);
    try {
      return await this.usuarioRolRepository.save(asignacion);
    } catch (error) {
      this.manejarErrorBD(error);
      throw error;
    }
  }

  // Si se indica idUsuario, devuelve solo los roles de ese usuario
  async findAll(idUsuario?: string): Promise<UsuarioRol[]> {
    return this.usuarioRolRepository.find({
      where: idUsuario ? { id_usuario: idUsuario } : {},
      order: { fecha_asignacion: 'ASC' },
    });
  }

  async findOne(id: string): Promise<UsuarioRol> {
    const asignacion = await this.usuarioRolRepository.findOneBy({ id_usuario_rol: id });
    if (!asignacion) {
      throw new NotFoundException(`No existe la asignación con id ${id}`);
    }
    return asignacion;
  }

  async update(id: string, updateUsuarioRolDto: UpdateUsuarioRolDto): Promise<UsuarioRol> {
    const asignacion = await this.findOne(id);
    this.usuarioRolRepository.merge(asignacion, updateUsuarioRolDto);
    try {
      return await this.usuarioRolRepository.save(asignacion);
    } catch (error) {
      this.manejarErrorBD(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ mensaje: string; id_usuario_rol: string }> {
    const asignacion = await this.findOne(id);
    await this.usuarioRolRepository.remove(asignacion);
    return { mensaje: 'Asignación eliminada correctamente', id_usuario_rol: id };
  }

  //  23505 = el usuario ya tiene ese rol (uq_usuario_rol) -> 409
  //  23503 = el usuario o el rol no existen (claves foráneas) -> 404
  private manejarErrorBD(error: unknown): void {
    if (!(error instanceof QueryFailedError)) return;
    const { code } = error as QueryFailedError & { code?: string };
    if (code === '23505') {
      throw new ConflictException('El usuario ya tiene asignado ese rol');
    }
    if (code === '23503') {
      throw new NotFoundException('El usuario o el rol indicado no existe');
    }
  }
}
