import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { UsuarioRol } from './entities/usuario-rol.entity.js';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto.js';
import { UsuarioRolService } from './usuario-rol.service.js';

// Repositorio simulado: sustituye a Repository<UsuarioRol> de TypeORM
type RepoFns = {
  create: (d: Partial<UsuarioRol>) => UsuarioRol;
  save: (a: UsuarioRol) => Promise<UsuarioRol>;
  find: (o?: unknown) => Promise<UsuarioRol[]>;
  findOneBy: (w: unknown) => Promise<UsuarioRol | null>;
  remove: (a: UsuarioRol) => Promise<UsuarioRol>;
  merge: (a: UsuarioRol, d: Partial<UsuarioRol>) => UsuarioRol;
};
type RepoMock = { [K in keyof RepoFns]: jest.Mock<RepoFns[K]> };

const errorBD = (code: string) =>
  new QueryFailedError('SQL', [], Object.assign(new Error('error de PostgreSQL'), { code }));

describe('UsuarioRolService', () => {
  let service: UsuarioRolService;
  let repo: RepoMock;

  const ID = '633f92af-f292-4e77-86c2-9f4331cbc68d';
  const ID_USUARIO = '7171adbd-29f2-42b4-98d2-e58e1a59485f';
  const ID_ROL = 'ab59896b-98c9-47f1-8f39-30f06d6be698';
  const dto: CreateUsuarioRolDto = { id_usuario: ID_USUARIO, id_rol: ID_ROL };
  const nuevaAsignacion = (): UsuarioRol => ({
    id_usuario_rol: ID,
    id_usuario: ID_USUARIO,
    id_rol: ID_ROL,
    fecha_asignacion: new Date('2026-12-02T10:00:00Z'),
    estado: true,
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn<RepoFns['create']>(),
      save: jest.fn<RepoFns['save']>(),
      find: jest.fn<RepoFns['find']>(),
      findOneBy: jest.fn<RepoFns['findOneBy']>(),
      remove: jest.fn<RepoFns['remove']>(),
      merge: jest.fn<RepoFns['merge']>((a, d) => Object.assign(a, d)),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsuarioRolService, { provide: getRepositoryToken(UsuarioRol), useValue: repo }],
    }).compile();
    service = module.get<UsuarioRolService>(UsuarioRolService);
  });

  // ---------------- create ----------------
  it('UR01: asigna un rol a un usuario', async () => {
    // ARRANGE: create y save devuelven objetos distintos
    const entidad = { ...dto } as UsuarioRol;
    const guardada = nuevaAsignacion();
    repo.create.mockReturnValue(entidad);
    repo.save.mockResolvedValue(guardada);
    // ACT
    const resultado = await service.create(dto);
    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(entidad);
    expect(resultado).toBe(guardada);
  });

  it('UR02: rechaza asignar dos veces el mismo rol (ConflictException)', async () => {
    // ARRANGE
    repo.create.mockReturnValue({ ...dto } as UsuarioRol);
    repo.save.mockRejectedValue(errorBD('23505'));
    // ACT
    const resultado = service.create(dto);
    // ASSERT
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    await expect(resultado).rejects.toThrow('El usuario ya tiene asignado ese rol');
  });

  it('UR03: responde NotFound si el usuario o el rol no existen', async () => {
    // ARRANGE
    repo.create.mockReturnValue({ ...dto } as UsuarioRol);
    repo.save.mockRejectedValue(errorBD('23503'));
    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toThrow(NotFoundException);
  });

  // ---------------- findAll ----------------
  it('UR04: lista todas las asignaciones si no se filtra', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([nuevaAsignacion()]);
    // ACT
    const resultado = await service.findAll();
    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ where: {}, order: { fecha_asignacion: 'ASC' } });
    expect(resultado).toHaveLength(1);
  });

  it('UR05: filtra las asignaciones por usuario', async () => {
    // ARRANGE
    const lista = [nuevaAsignacion()];
    repo.find.mockResolvedValue(lista);
    // ACT
    const resultado = await service.findAll(ID_USUARIO);
    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ where: { id_usuario: ID_USUARIO }, order: { fecha_asignacion: 'ASC' } });
    expect(resultado).toBe(lista);
  });

  // ---------------- errores no traducidos ----------------
  it('UR06: propaga sin cambios un error que no es de PostgreSQL', async () => {
    // ARRANGE (revisión Codex: rama instanceof QueryFailedError en falso)
    const fallo = new Error('Conexión perdida');
    repo.create.mockReturnValue({ ...dto } as UsuarioRol);
    repo.save.mockRejectedValue(fallo);
    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toBe(fallo);
  });

  // ---------------- findOne ----------------
  it('UR07: rechaza un ID de asignación que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(service.findOne(ID)).rejects.toThrow(NotFoundException);
  });

  // ---------------- update ----------------
  it('UR08: desactiva una asignación existente', async () => {
    // ARRANGE
    const existente = nuevaAsignacion();
    const guardada = { ...nuevaAsignacion(), estado: false };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockResolvedValue(guardada);
    // ACT
    const resultado = await service.update(ID, { estado: false });
    // ASSERT
    expect(repo.merge).toHaveBeenCalledWith(existente, { estado: false });
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ id_usuario_rol: ID, id_usuario: ID_USUARIO, id_rol: ID_ROL, estado: false }),
    );
    expect(resultado).toBe(guardada);
  });

  it('UR09: rechaza cambiar la asignación a un rol que el usuario ya tiene', async () => {
    // ARRANGE (caso propuesto por Codex: cubre el catch de update)
    const existente = nuevaAsignacion();
    const otroRol = 'b2bd4db0-c8f5-4d3d-88d2-9ea3a051ff03';
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockRejectedValue(errorBD('23505'));
    // ACT
    const resultado = service.update(ID, { id_rol: otroRol });
    // ASSERT
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    expect(repo.merge).toHaveBeenCalledWith(existente, { id_rol: otroRol });
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ id_rol: otroRol }));
  });

  // ---------------- remove ----------------
  it('UR10: elimina una asignación existente', async () => {
    // ARRANGE
    const asignacion = nuevaAsignacion();
    repo.findOneBy.mockResolvedValue(asignacion);
    repo.remove.mockResolvedValue(asignacion);
    // ACT
    const resultado = await service.remove(ID);
    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(asignacion);
    expect(resultado).toEqual({ mensaje: 'Asignación eliminada correctamente', id_usuario_rol: ID });
  });
});
