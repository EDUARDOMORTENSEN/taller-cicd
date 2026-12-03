import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Persona } from './entities/persona.entity.js';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { PersonaService } from './persona.service.js';

// b) Repositorio simulado: sustituye a Repository<Persona> de TypeORM.
//    Incluye los métodos que usa PersonaService: create, save, find, findOneBy, remove y merge.
type RepoFns = {
  create: (dto: Partial<Persona>) => Persona;
  save: (p: Persona) => Promise<Persona>;
  find: (opts?: unknown) => Promise<Persona[]>;
  findOneBy: (where: unknown) => Promise<Persona | null>;
  remove: (p: Persona) => Promise<Persona>;
  merge: (p: Persona, dto: Partial<Persona>) => Persona;
};
type RepoMock = { [K in keyof RepoFns]: jest.Mock<RepoFns[K]> };

// Error que PostgreSQL devuelve cuando se viola una restricción UNIQUE (código 23505)
const errorBD = (code: string) =>
  new QueryFailedError('INSERT INTO persona ...', [], Object.assign(new Error('error de PostgreSQL'), { code }));
const errorUnico = () => errorBD('23505');

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: RepoMock;

  // c) Ejemplo de persona
  const ID = '550e8400-e29b-41d4-a716-446655440000';
  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
  };
  // Devuelve una copia nueva en cada uso para que ningún caso altere los datos de otro
  const nuevaPersona = (): Persona => ({ id_persona: ID, ...dto, telefono: '0991234567', estado: true });

  // d) beforeEach: funciones simuladas nuevas + módulo de prueba con el repositorio simulado
  beforeEach(async () => {
    repo = {
      create: jest.fn<RepoFns['create']>(),
      save: jest.fn<RepoFns['save']>(),
      find: jest.fn<RepoFns['find']>(),
      findOneBy: jest.fn<RepoFns['findOneBy']>(),
      remove: jest.fn<RepoFns['remove']>(),
      // merge copia los campos del DTO sobre la entidad, igual que TypeORM
      merge: jest.fn<RepoFns['merge']>((p, d) => Object.assign(p, d)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [PersonaService, { provide: getRepositoryToken(Persona), useValue: repo }],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  // ---------------- create ----------------
  it('C01: crea y guarda una persona', async () => {
    // ARRANGE
    // (revisión Codex) create y save devuelven objetos distintos para comprobar
    // que el servicio retorna lo que devuelve save y no la entidad previa
    const entidad = { ...dto } as Persona;
    const guardada = nuevaPersona();
    repo.create.mockReturnValue(entidad);
    repo.save.mockResolvedValue(guardada);
    // ACT
    const resultado = await service.create(dto);
    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(entidad);
    expect(resultado).toBe(guardada);
  });

  it('C02: rechaza una identificación duplicada con ConflictException', async () => {
    // ARRANGE
    repo.create.mockReturnValue(nuevaPersona());
    repo.save.mockRejectedValue(errorUnico());
    // ACT (una sola llamada, revisión Codex)
    const resultado = service.create(dto);
    // ASSERT
    await expect(resultado).rejects.toBeInstanceOf(ConflictException);
    await expect(resultado).rejects.toThrow('Ya existe una persona con esa identificación');
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('C03: propaga un error de base de datos que no es de duplicado', async () => {
    // ARRANGE (revisión Codex: QueryFailedError con otro código, p. ej. 23503 = clave foránea)
    const fallo = errorBD('23503');
    repo.create.mockReturnValue(nuevaPersona());
    repo.save.mockRejectedValue(fallo);
    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toBe(fallo);
  });

  // ---------------- findAll ----------------
  it('C04: lista personas ordenadas por apellidos y nombres', async () => {
    // ARRANGE
    const lista = [nuevaPersona()];
    repo.find.mockResolvedValue(lista);
    // ACT
    const resultado = await service.findAll();
    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ order: { apellidos: 'ASC', nombres: 'ASC' } });
    expect(resultado).toEqual(lista);
    expect(resultado).toHaveLength(1);
  });

  // ---------------- findOne ----------------
  it('C05: devuelve la persona cuando el ID existe', async () => {
    // ARRANGE
    const persona = nuevaPersona();
    repo.findOneBy.mockResolvedValue(persona);
    // ACT
    const resultado = await service.findOne(ID);
    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
    expect(resultado).toEqual(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(service.findOne(ID)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
  });

  // ---------------- update ----------------
  it('C07: actualiza el teléfono de una persona existente', async () => {
    // ARRANGE
    const cambios: UpdatePersonaDto = { telefono: '0989898980' };
    const existente = nuevaPersona();
    const guardada = { ...nuevaPersona(), telefono: '0989898980' };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockResolvedValue(guardada);
    // ACT
    const resultado = await service.update(ID, cambios);
    // ASSERT (revisión Codex: se verifica la entidad enviada a save y el retorno de save)
    expect(repo.merge).toHaveBeenCalledWith(existente, cambios);
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ id_persona: ID, telefono: '0989898980' }));
    expect(resultado).toBe(guardada);
  });

  it('C08: rechaza la actualización con una identificación duplicada', async () => {
    // ARRANGE (caso propuesto por Codex: cubre el catch de update)
    const existente = nuevaPersona();
    const cambios: UpdatePersonaDto = { identificacion: '1720856434' };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockRejectedValue(errorUnico());
    // ACT
    const resultado = service.update(ID, cambios);
    // ASSERT
    await expect(resultado).rejects.toThrow(ConflictException);
    expect(repo.merge).toHaveBeenCalledWith(existente, cambios);
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ identificacion: '1720856434' }));
  });

  // ---------------- remove ----------------
  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    const persona = nuevaPersona();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);
    // ACT
    const resultado = await service.remove(ID);
    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ mensaje: 'Persona borrada', id_persona: ID } /* ASERCION INCORRECTA TEMPORAL */);
  });

  it('C10: no elimina si el ID no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(service.remove(ID)).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
