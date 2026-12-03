import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UsuarioService } from './usuario.service.js';
import { hashPassword, verifyPassword } from './password.util.js';

// Repositorio simulado: sustituye a Repository<Usuario> de TypeORM
type RepoFns = {
  create: (d: Partial<Usuario>) => Usuario;
  save: (u: Usuario) => Promise<Usuario>;
  find: (o?: unknown) => Promise<Usuario[]>;
  findOneBy: (w: unknown) => Promise<Usuario | null>;
  remove: (u: Usuario) => Promise<Usuario>;
  merge: (u: Usuario, d: Partial<Usuario>) => Usuario;
};
type RepoMock = { [K in keyof RepoFns]: jest.Mock<RepoFns[K]> };

// Errores que devuelve PostgreSQL (código + nombre de la restricción violada)
const errorBD = (code: string, constraint: string) =>
  new QueryFailedError('SQL', [], Object.assign(new Error('error de PostgreSQL'), { code, constraint }));

describe('UsuarioService', () => {
  let service: UsuarioService;
  let repo: RepoMock;

  const ID = '7171adbd-29f2-42b4-98d2-e58e1a59485f';
  const ID_PERSONA = 'a46457c2-d85f-45d2-b2dd-1af849392844';
  const dto: CreateUsuarioDto = { id_persona: ID_PERSONA, username: 'aperez', password: 'Admin12345' };
  const nuevoUsuario = (hash = 'scrypt$sal$hash'): Usuario => ({
    id_usuario: ID,
    id_persona: ID_PERSONA,
    username: 'aperez',
    password_hash: hash,
    estado: true,
    fecha_creacion: new Date('2026-12-02T10:00:00Z'),
  });

  beforeEach(async () => {
    repo = {
      // create y save reproducen a TypeORM: devuelven la entidad recibida
      create: jest.fn<RepoFns['create']>((d) => ({ ...d }) as Usuario),
      save: jest.fn<RepoFns['save']>(async (u) => u),
      find: jest.fn<RepoFns['find']>(),
      findOneBy: jest.fn<RepoFns['findOneBy']>(),
      remove: jest.fn<RepoFns['remove']>(),
      merge: jest.fn<RepoFns['merge']>((u, d) => Object.assign(u, d)),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsuarioService, { provide: getRepositoryToken(Usuario), useValue: repo }],
    }).compile();
    service = module.get<UsuarioService>(UsuarioService);
  });

  // ---------------- create ----------------
  it('U01: crea el usuario guardando la contraseña cifrada, nunca en texto plano', async () => {
    // ARRANGE: los mocks por defecto devuelven la entidad que reciben
    // ACT
    const resultado = await service.create(dto);
    // ASSERT
    const guardado = repo.save.mock.calls[0][0];
    expect(guardado).not.toHaveProperty('password');
    expect(guardado.password_hash).not.toBe('Admin12345');
    expect(guardado.password_hash.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('Admin12345', guardado.password_hash)).toBe(true);
    expect(resultado).toMatchObject({ id_persona: ID_PERSONA, username: 'aperez' });
  });

  it('U02: rechaza un username repetido con ConflictException', async () => {
    // ARRANGE
    repo.save.mockRejectedValue(errorBD('23505', 'usuario_username_key'));
    // ACT
    const resultado = service.create(dto);
    // ASSERT
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    await expect(resultado).rejects.toThrow('Ya existe un usuario con ese username');
  });

  it('U03: rechaza un segundo usuario para la misma persona', async () => {
    // ARRANGE
    repo.save.mockRejectedValue(errorBD('23505', 'usuario_id_persona_key'));
    // ACT
    const resultado = service.create(dto);
    // ASSERT (revisión Codex: también se verifica el tipo de excepción)
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    await expect(resultado).rejects.toThrow('La persona indicada ya tiene un usuario');
  });

  it('U04: responde NotFound si la persona no existe (clave foránea)', async () => {
    // ARRANGE
    repo.save.mockRejectedValue(errorBD('23503', 'fk_usuario_persona'));
    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toThrow(NotFoundException);
  });

  // ---------------- findAll / findOne ----------------
  it('U05: lista los usuarios ordenados por username', async () => {
    // ARRANGE
    const lista = [nuevoUsuario()];
    repo.find.mockResolvedValue(lista);
    // ACT
    const resultado = await service.findAll();
    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ order: { username: 'ASC' } });
    expect(resultado).toBe(lista);
  });

  it('U06: rechaza un ID de usuario que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(service.findOne(ID)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_usuario: ID });
  });

  // ---------------- update ----------------
  it('U07: al cambiar la contraseña la vuelve a cifrar', async () => {
    // ARRANGE
    const anterior = await hashPassword('Admin12345');
    repo.findOneBy.mockResolvedValue(nuevoUsuario(anterior));
    // ACT
    const resultado = await service.update(ID, { password: 'NuevaClave2026', estado: false });
    // ASSERT
    expect(repo.merge).toHaveBeenCalledWith(expect.anything(), { estado: false });
    // (revisión Codex) se comprueba lo que realmente llega a save
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save.mock.calls[0][0].password_hash).toBe(resultado.password_hash);
    expect(resultado.password_hash).not.toBe(anterior);
    expect(await verifyPassword('NuevaClave2026', resultado.password_hash)).toBe(true);
    // (matriz Codex) la contraseña anterior deja de ser válida
    expect(await verifyPassword('Admin12345', resultado.password_hash)).toBe(false);
    expect(resultado.estado).toBe(false);
  });

  it('U08: si no llega contraseña conserva el hash actual', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(nuevoUsuario('scrypt$sal$hash'));
    // ACT
    const resultado = await service.update(ID, { username: 'aperez2' });
    // ASSERT
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'aperez2', password_hash: 'scrypt$sal$hash' }),
    );
    expect(resultado.username).toBe('aperez2');
    expect(resultado.password_hash).toBe('scrypt$sal$hash');
  });

  // ---------------- remove ----------------
  it('U09: elimina un usuario existente', async () => {
    // ARRANGE
    const usuario = nuevoUsuario();
    repo.findOneBy.mockResolvedValue(usuario);
    repo.remove.mockResolvedValue(usuario);
    // ACT
    const resultado = await service.remove(ID);
    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(usuario);
    expect(resultado).toEqual({ mensaje: 'Usuario eliminado correctamente', id_usuario: ID });
  });

  it('U10: no elimina un usuario que tiene roles asignados', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(nuevoUsuario());
    repo.remove.mockRejectedValue(errorBD('23503', 'fk_usuario_rol_usuario'));
    // ACT
    const resultado = service.remove(ID);
    // ASSERT
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    await expect(resultado).rejects.toThrow('El usuario tiene roles asignados');
  });
});
