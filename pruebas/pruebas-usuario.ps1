# Pruebas REST del CRUD Usuario (NestJS ejecutándose: cd backend; npm run start:dev)
$B = "http://localhost:3000"
function Probar-Error($bloque) {
   try { & $bloque } catch {
      Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
      Write-Host "Detalle:" $_.ErrorDetails.Message
   }
}

# Preparación: la persona dueña del usuario (se crea si no existe)
$idPersona = ((Invoke-RestMethod -Uri "$B/persona") | Where-Object { $_.identificacion -eq "1720856433" }).id_persona
if (-not $idPersona) {
   $persona = @{ nombres = "Ana"; apellidos = "Perez"; identificacion = "1720856433"; correo = "ana.prueba@example.com"; telefono = "0991234567" } | ConvertTo-Json
   $idPersona = (Invoke-RestMethod -Uri "$B/persona" -Method Post -ContentType "application/json" -Body $persona).id_persona
}
$idPersona

# POST: crear usuario (la contraseña viaja en texto plano y se guarda cifrada)
$usuario = @{ id_persona = $idPersona; username = "aperez"; password = "Admin12345" } | ConvertTo-Json
Invoke-RestMethod -Uri "$B/usuario" -Method Post -ContentType "application/json" -Body $usuario

# GET: listar usuarios (no debe aparecer password_hash)
Invoke-RestMethod -Uri "$B/usuario" -Method Get

# GET: obtener UUID mediante el username y consultar el usuario
$id = ((Invoke-RestMethod -Uri "$B/usuario") | Where-Object { $_.username -eq "aperez" }).id_usuario
$id
Invoke-RestMethod -Uri "$B/usuario/$id" -Method Get

# PATCH: cambiar contraseña y desactivar el usuario
$datos = @{ password = "NuevaClave2026"; estado = $false } | ConvertTo-Json
Invoke-RestMethod -Uri "$B/usuario/$id" -Method Patch -ContentType "application/json" -Body $datos

# Validación: contraseña corta y username inválido -> HTTP 400
$datos = @{ id_persona = $idPersona; username = "a b"; password = "123" } | ConvertTo-Json
Probar-Error { Invoke-RestMethod -Uri "$B/usuario" -Method Post -ContentType "application/json" -Body $datos }

# Duplicado: la misma persona no puede tener dos usuarios -> HTTP 409
$datos = @{ id_persona = $idPersona; username = "aperez2"; password = "Admin12345" } | ConvertTo-Json
Probar-Error { Invoke-RestMethod -Uri "$B/usuario" -Method Post -ContentType "application/json" -Body $datos }

# Persona inexistente -> HTTP 404
$datos = @{ id_persona = "550e8400-e29b-41d4-a716-446655440000"; username = "fantasma"; password = "Admin12345" } | ConvertTo-Json
Probar-Error { Invoke-RestMethod -Uri "$B/usuario" -Method Post -ContentType "application/json" -Body $datos }

# DELETE: eliminar usuario y comprobar HTTP 404
Invoke-RestMethod -Uri "$B/usuario/$id" -Method Delete
Probar-Error { Invoke-RestMethod -Uri "$B/usuario/$id" -Method Get }
