import { describe, beforeAll, beforeEach, afterAll, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

// Pruebas de INTEGRACIÓN: PersonaService + TypeORM + PostgreSQL real (base exclusiva de pruebas).
// Local: contenedor biblioteca-postgres-test (127.0.0.1:5435). CI: servicio postgres del job.
const password = process.env.DB_TEST_PASSWORD;
if (!password) {
  throw new Error('Falta la variable DB_TEST_PASSWORD (contraseña de la base biblioteca_test_db)');
}

describe('PersonaService + PostgreSQL (integración)', () => {
  let module: TestingModule;
  let service: PersonaService;
  let repo: Repository<Persona>;

  const ana = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
  };

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_TEST_HOST ?? '127.0.0.1',
          port: Number(process.env.DB_TEST_PORT ?? 5435),
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Persona],
          uuidExtension: 'pgcrypto',
          // Base desechable: se recrea la tabla en cada ejecución
          dropSchema: true,
          synchronize: true,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();
    service = module.get(PersonaService);
    repo = module.get<Repository<Persona>>(getRepositoryToken(Persona));
  });

  // Cada caso parte de una tabla vacía
  beforeEach(async () => {
    await repo.clear();
  });

  afterAll(async () => {
    await module?.close();
  });

  it('I01: guarda la persona en PostgreSQL con UUID y estado por defecto', async () => {
    const creada = await service.create(ana);
    const enBD = await repo.findOneBy({ id_persona: creada.id_persona });
    expect(creada.id_persona).toMatch(/^[0-9a-f-]{36}$/);
    expect(enBD).toMatchObject({ ...ana, estado: true });
  });

  it('I02: la restricción UNIQUE real produce ConflictException', async () => {
    await service.create(ana);
    await expect(service.create({ ...ana, correo: 'otra@example.com' })).rejects.toBeInstanceOf(ConflictException);
    expect(await repo.count()).toBe(1);
  });

  it('I03: findAll devuelve las personas ordenadas por apellidos y nombres', async () => {
    await service.create({ ...ana, nombres: 'Zoe', apellidos: 'Lopez', identificacion: '0102030405' });
    await service.create(ana);
    await service.create({ ...ana, nombres: 'Bruno', apellidos: 'Lopez', identificacion: '0911223344' });
    const lista = await service.findAll();
    expect(lista.map((p) => `${p.apellidos} ${p.nombres}`)).toEqual(['Lopez Bruno', 'Lopez Zoe', 'Perez Ana']);
  });

  it('I04: update persiste el cambio de teléfono', async () => {
    const creada = await service.create(ana);
    await service.update(creada.id_persona, { telefono: '0989898980' });
    const enBD = await repo.findOneBy({ id_persona: creada.id_persona });
    expect(enBD?.telefono).toBe('0999999999'); /* ASERCION INCORRECTA TEMPORAL */
  });

  it('I05: remove borra la fila y luego findOne responde NotFound', async () => {
    const creada = await service.create(ana);
    await service.remove(creada.id_persona);
    expect(await repo.count()).toBe(0);
    await expect(service.findOne(creada.id_persona)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('I06: findOne con un UUID inexistente responde NotFound', async () => {
    await expect(service.findOne('550e8400-e29b-41d4-a716-446655440000')).rejects.toBeInstanceOf(NotFoundException);
  });
});
