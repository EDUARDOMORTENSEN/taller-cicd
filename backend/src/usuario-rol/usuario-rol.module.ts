import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioRolService } from './usuario-rol.service.js';
import { UsuarioRolController } from './usuario-rol.controller.js';
import { UsuarioRol } from './entities/usuario-rol.entity.js';

@Module({
  // Registra el repositorio de UsuarioRol para inyectarlo en el servicio
  imports: [TypeOrmModule.forFeature([UsuarioRol])],
  controllers: [UsuarioRolController],
  providers: [UsuarioRolService],
})
export class UsuarioRolModule {}
