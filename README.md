# Sistema Bibliotecario

Laboratorio 01 – Construcción y Evolución del Software: modelo de datos y primer CRUD REST (Persona).

## Estructura

```
taller-cicd/
├── backend/               # API NestJS + TypeORM (CRUD /persona)
├── database/01_schema.sql # esquema exportado con pg_dump (persona, usuario, rol, usuario_rol)
├── pruebas/pruebas-persona.ps1  # pruebas HTTP con Invoke-RestMethod
├── docker-compose.yml     # PostgreSQL 17 (puerto 5434)
├── .env.example           # copiar a .env y poner la contraseña
└── .gitignore
```

Ramas: `master`, `pruebas`, `desarrollo` (trabajo actual en `desarrollo`).

## Puesta en marcha (Windows / PowerShell)

```powershell
# 1. Variables de entorno (no se sube a Git)
Copy-Item .env.example .env   # y edita POSTGRES_PASSWORD

# 2. Base de datos
docker version
docker compose up -d
docker compose ps
# Crear las tablas a partir del esquema versionado (solo la primera vez):
Get-Content database/01_schema.sql | docker compose exec -T postgres psql -U biblioteca -d biblioteca_db

# 3. Backend
cd backend
npm install
npm run start:dev

# 4. Pruebas (en otra terminal, desde la raíz)
./pruebas/pruebas-persona.ps1
./pruebas/pruebas-rol.ps1
./pruebas/pruebas-usuario.ps1
./pruebas/pruebas-usuario-rol.ps1

# 5. Pruebas unitarias (no requieren PostgreSQL)
cd backend
npm test
npm run test:cov
```

## Endpoints

| Método | Ruta            | Descripción                       | Respuestas      |
|--------|-----------------|-----------------------------------|-----------------|
| POST   | /persona        | Crea una persona                  | 201, 400, 409   |
| GET    | /persona        | Lista personas                    | 200             |
| GET    | /persona/:id    | Consulta por UUID                 | 200, 400, 404   |
| PATCH  | /persona/:id    | Actualiza campos parciales        | 200, 400, 404   |
| DELETE | /persona/:id    | Elimina la persona                | 200, 400, 404   |
| POST   | /rol            | Crea un rol                       | 201, 400, 409   |
| GET    | /rol            | Lista roles                       | 200             |
| GET    | /rol/:id        | Consulta por UUID                 | 200, 400, 404   |
| PATCH  | /rol/:id        | Actualiza campos parciales        | 200, 400, 404, 409 |
| DELETE | /rol/:id        | Elimina el rol                    | 200, 400, 404   |
| POST   | /usuario        | Crea un usuario (contraseña cifrada con scrypt) | 201, 400, 404, 409 |
| GET    | /usuario        | Lista usuarios (sin password_hash) | 200            |
| GET    | /usuario/:id    | Consulta por UUID                 | 200, 400, 404   |
| PATCH  | /usuario/:id    | Actualiza datos o contraseña      | 200, 400, 404, 409 |
| DELETE | /usuario/:id    | Elimina (409 si tiene roles)      | 200, 400, 404, 409 |
| POST   | /usuario-rol    | Asigna un rol a un usuario        | 201, 400, 404, 409 |
| GET    | /usuario-rol?id_usuario= | Lista asignaciones (filtro opcional) | 200   |
| GET    | /usuario-rol/:id | Consulta por UUID                | 200, 400, 404   |
| PATCH  | /usuario-rol/:id | Activa / desactiva la asignación | 200, 400, 404   |
| DELETE | /usuario-rol/:id | Elimina la asignación            | 200, 400, 404   |

## Credenciales provisionales

| Rol      | Email               | Contraseña |
|----------|---------------------|------------|
| Operador | admin@example.com   | Admin12345 |
| Cliente  | cliente@example.com | Cliente123 |

## Siguiente incremento

Interfaz de usuario y flujo CI/CD.
