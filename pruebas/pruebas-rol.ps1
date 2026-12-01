# Pruebas REST del CRUD Rol (NestJS debe estar ejecutándose: cd backend; npm run start:dev)
$U = "http://localhost:3000/rol"

# POST: crear roles base del sistema (Operador y Cliente)
$rol = @{ nombre = "Operador"; descripcion = "Gestiona catalogo, prestamos y devoluciones" } | ConvertTo-Json
Invoke-RestMethod -Uri $U -Method Post -ContentType "application/json" -Body $rol
$rol = @{ nombre = "Cliente"; descripcion = "Consulta catalogo y realiza reservas" } | ConvertTo-Json
Invoke-RestMethod -Uri $U -Method Post -ContentType "application/json" -Body $rol

# POST: crear un rol temporal para probar PATCH y DELETE
$rol = @{ nombre = "Temporal"; descripcion = "Rol de prueba" } | ConvertTo-Json
Invoke-RestMethod -Uri $U -Method Post -ContentType "application/json" -Body $rol

# GET: listar roles
Invoke-RestMethod -Uri $U -Method Get

# GET: obtener UUID mediante el nombre y consultar el rol
$roles = Invoke-RestMethod -Uri $U -Method Get
$id = ($roles | Where-Object { $_.nombre -eq "Temporal" }).id_rol
$id
Invoke-RestMethod -Uri "$U/$id" -Method Get

# PATCH: actualizar descripción y comprobar
$datos = @{ descripcion = "Descripcion actualizada" } | ConvertTo-Json
Invoke-RestMethod -Uri "$U/$id" -Method Patch -ContentType "application/json" -Body $datos
Invoke-RestMethod -Uri "$U/$id" -Method Get

# DELETE: eliminar el rol temporal y comprobar HTTP 404
Invoke-RestMethod -Uri "$U/$id" -Method Delete
try {
   Invoke-RestMethod -Uri "$U/$id" -Method Get
} catch {
   Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
   Write-Host "Detalle:" $_.ErrorDetails.Message
}

# Validación: nombre vacío y comprobar HTTP 400
$datos = @{ nombre = ""; descripcion = "Sin nombre" } | ConvertTo-Json
try {
   Invoke-RestMethod -Uri $U -Method Post -ContentType "application/json" -Body $datos
} catch {
   Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
   Write-Host "Detalle:" $_.ErrorDetails.Message
}

# Duplicado: nombre repetido y comprobar HTTP 409
$datos = @{ nombre = "Operador" } | ConvertTo-Json
try {
   Invoke-RestMethod -Uri $U -Method Post -ContentType "application/json" -Body $datos
} catch {
   Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
   Write-Host "Detalle:" $_.ErrorDetails.Message
}
