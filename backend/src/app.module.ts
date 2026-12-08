import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PersonaModule } from './persona/persona.module.js';
import { RolModule } from './rol/rol.module.js';
import { UsuarioModule } from './usuario/usuario.module.js';
import { UsuarioRolModule } from './usuario-rol/usuario-rol.module.js';
import { AuthModule } from './auth/auth.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Lee variables de entorno: primero backend/.env y luego el .env de la raíz del proyecto
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),

    // Conexión a PostgreSQL (contenedor biblioteca-postgres publicado en el puerto 5434)
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5434')),
        username: config.get<string>('DB_USER', 'biblioteca'),
        password: config.get<string>('POSTGRES_PASSWORD'),
        database: config.get<string>('DB_NAME', 'biblioteca_db'),
        autoLoadEntities: true,
        // La sesión trabaja en UTC: CURRENT_TIMESTAMP se guarda en UTC sin importar la zona del servidor
        extra: { options: '-c timezone=UTC' },
        // Las tablas ya se crearon con SQL (database/01_schema.sql): TypeORM no las modifica
        synchronize: false,
      }),
    }),

    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    PersonaModule,
    RolModule,
    UsuarioModule,
    UsuarioRolModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
