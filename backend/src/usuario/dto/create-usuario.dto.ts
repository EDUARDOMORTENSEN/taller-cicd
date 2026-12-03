import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

// Reglas para registrar un usuario. Se recibe la contraseña en texto plano y el servicio la cifra.
export class CreateUsuarioDto {
  @IsUUID()
  id_persona!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9._-]+$/, { message: 'username solo admite letras, números, punto, guion y guion bajo' })
  username!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
