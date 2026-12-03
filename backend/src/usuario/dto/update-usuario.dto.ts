// Hereda los campos y las reglas del DTO de registro; todos pasan a ser opcionales
import { PartialType } from '@nestjs/mapped-types';
import { CreateUsuarioDto } from './create-usuario.dto.js';

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}
