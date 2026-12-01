// Hereda los campos y las reglas del DTO de registro; todos pasan a ser opcionales
import { PartialType } from '@nestjs/mapped-types';
import { CreatePersonaDto } from './create-persona.dto.js';

export class UpdatePersonaDto extends PartialType(CreatePersonaDto) {}
