// Hereda los campos y las reglas del DTO de registro; todos pasan a ser opcionales
import { PartialType } from '@nestjs/mapped-types';
import { CreateRolDto } from './create-rol.dto.js';

export class UpdateRolDto extends PartialType(CreateRolDto) {}
