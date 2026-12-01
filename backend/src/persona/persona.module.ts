import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PersonaService } from './persona.service.js';
import { PersonaController } from './persona.controller.js';
import { Persona } from './entities/persona.entity.js';

@Module({
  // Registra el repositorio de Persona para poder inyectarlo en el servicio
  imports: [TypeOrmModule.forFeature([Persona])],
  controllers: [PersonaController],
  providers: [PersonaService],
})
export class PersonaModule {}
