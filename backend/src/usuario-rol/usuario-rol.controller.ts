import { Controller, Get, Post, Body, Patch, Param, Delete, ParseUUIDPipe, Query } from '@nestjs/common';
import { UsuarioRolService } from './usuario-rol.service.js';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto.js';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto.js';

@Controller('usuario-rol')
export class UsuarioRolController {
  constructor(private readonly usuarioRolService: UsuarioRolService) {}

  // POST /usuario-rol
  @Post()
  create(@Body() createUsuarioRolDto: CreateUsuarioRolDto) {
    return this.usuarioRolService.create(createUsuarioRolDto);
  }

  // GET /usuario-rol  o  GET /usuario-rol?id_usuario=<uuid>
  @Get()
  findAll(@Query('id_usuario', new ParseUUIDPipe({ optional: true })) idUsuario?: string) {
    return this.usuarioRolService.findAll(idUsuario);
  }

  // GET /usuario-rol/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarioRolService.findOne(id);
  }

  // PATCH /usuario-rol/:id
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateUsuarioRolDto: UpdateUsuarioRolDto) {
    return this.usuarioRolService.update(id, updateUsuarioRolDto);
  }

  // DELETE /usuario-rol/:id
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarioRolService.remove(id);
  }
}
