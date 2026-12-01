# Pruebas REST del CRUD Persona (NestJS debe estar ejecutándose: cd backend; npm run start:dev)

# POST: crear persona
$persona = @{
   nombres = "Ana"
   apellidos = "Perez"
   identificacion = "1720856433"
   correo = "ana.prueba@example.com"
   telefono = "0991234567"
} | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/persona" -Method Post -ContentType "application/json" -Body $persona

# GET: listar personas
Invoke-RestMethod -Uri "http://localhost:3000/persona" -Method Get

# GET: obtener UUID mediante identificación y consultar persona
$persona = Invoke-RestMethod -Uri "http://localhost:3000/persona" -Method Get
$id = ($persona | Where-Object { $_.identificacion -eq "1720856433" }).id_persona
$id
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Get

# PATCH: actualizar teléfono y comprobar
$datos = @{ telefono = "0989898980" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Patch -ContentType "application/json" -Body $datos
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Get

# DELETE: eliminar persona y comprobar HTTP 404
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Delete
try {
   Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Get
} catch {
   Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
   Write-Host "Detalle:" $_.ErrorDetails.Message
}

# Validación: crear con correo inválido y comprobar HTTP 400
$datos = @{
  nombres = "Carlos"
  apellidos = "Lopez"
  identificacion = "PRUEBA-002"
  correo = "correo-invalido"
} | ConvertTo-Json
try {
   Invoke-RestMethod -Uri "http://localhost:3000/persona" -Method Post -ContentType "application/json" -Body $datos
} catch {
   Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
   Write-Host "Detalle:" $_.ErrorDetails.Message
}
