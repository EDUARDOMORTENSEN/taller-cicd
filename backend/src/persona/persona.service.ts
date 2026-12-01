import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';

@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  async create(createPersonaDto: CreatePersonaDto): Promise<Persona> {
    const persona = this.personaRepository.create(createPersonaDto);
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      this.manejarDuplicado(error);
      throw error;
    }
  }

  async findAll(): Promise<Persona[]> {
    return this.personaRepository.find({ order: { apellidos: 'ASC', nombres: 'ASC' } });
  }

  async findOne(id: string): Promise<Persona> {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) {
      throw new NotFoundException(`No existe la persona con id ${id}`);
    }
    return persona;
  }

  async update(id: string, updatePersonaDto: UpdatePersonaDto): Promise<Persona> {
    const persona = await this.findOne(id);
    this.personaRepository.merge(persona, updatePersonaDto);
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      this.manejarDuplicado(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ mensaje: string; id_persona: string }> {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
    return { mensaje: 'Persona eliminada correctamente', id_persona: id };
  }

  // Código 23505 de PostgreSQL = violación de restricción UNIQUE (identificación repetida)
  private manejarDuplicado(error: unknown): void {
    if (
      error instanceof QueryFailedError &&
      (error as QueryFailedError & { code?: string }).code === '23505'
    ) {
      throw new ConflictException('Ya existe una persona con esa identificación');
    }
  }
}
