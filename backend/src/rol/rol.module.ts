import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolService } from './rol.service.js';
import { RolController } from './rol.controller.js';
import { Rol } from './entities/rol.entity.js';

@Module({
  // Registra el repositorio de Rol para inyectarlo en el servicio
  imports: [TypeOrmModule.forFeature([Rol])],
  controllers: [RolController],
  providers: [RolService],
})
export class RolModule {}
