import { Controller, Get, Post, Body, Patch, Param, Delete, ParseUUIDPipe } from '@nestjs/common';
import { RolService } from './rol.service.js';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';

@Controller('rol')
export class RolController {
  constructor(private readonly rolService: RolService) {}

  // POST /rol
  @Post()
  create(@Body() createRolDto: CreateRolDto) {
    return this.rolService.create(createRolDto);
  }

  // GET /rol
  @Get()
  findAll() {
    return this.rolService.findAll();
  }

  // GET /rol/:id  (ParseUUIDPipe responde 400 si el id no es un UUID)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolService.findOne(id);
  }

  // PATCH /rol/:id
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateRolDto: UpdateRolDto) {
    return this.rolService.update(id, updateRolDto);
  }

  // DELETE /rol/:id
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolService.remove(id);
  }
}
