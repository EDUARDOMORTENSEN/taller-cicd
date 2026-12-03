// Hereda los campos y las reglas del DTO de registro; todos pasan a ser opcionales
import { PartialType } from '@nestjs/mapped-types';
import { CreateUsuarioRolDto } from './create-usuario-rol.dto.js';

export class UpdateUsuarioRolDto extends PartialType(CreateUsuarioRolDto) {}
