import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import pg from 'pg';
import { AppModule, ObserveInstrument } from './app.module.js';

// Las columnas TIMESTAMP (sin zona) se guardan en UTC en PostgreSQL; node-pg las leería
// como hora local del servidor (UTC-5 en Ecuador) y desplazaría la fecha 5 horas.
pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, (valor: string) => new Date(`${valor.replace(' ', 'T')}Z`));

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // Valida los DTO antes de que los datos lleguen al servicio y a la BD
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // elimina propiedades no declaradas en el DTO
      forbidNonWhitelisted: true, // responde 400 si llegan propiedades no permitidas
      transform: true, // convierte el body en una instancia del DTO
    }),
  );

  // Aplica @Exclude() de las entidades (oculta password_hash en las respuestas)
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
