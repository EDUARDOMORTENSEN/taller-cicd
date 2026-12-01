import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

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

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
