# Pruebas REST del CRUD UsuarioRol (NestJS ejecutándose: cd backend; npm run start:dev)
$B = "http://localhost:3000"
function Probar-Error($bloque) {
   try { & $bloque } catch {
      Write-Host "Código HTTP:" ([int]$_.Exception.Response.StatusCode)
      Write-Host "Detalle:" $_.ErrorDetails.Message
   }
}
function Json($o) { $o | ConvertTo-Json }

# Preparación: persona, usuario y roles Operador / Cliente (se crean si no existen)
$idPersona = ((Invoke-RestMethod "$B/persona") | Where-Object { $_.identificacion -eq "1720856433" }).id_persona
if (-not $idPersona) {
   $idPersona = (Invoke-RestMethod "$B/persona" -Method Post -ContentType "application/json" -Body (Json @{ nombres = "Ana"; apellidos = "Perez"; identificacion = "1720856433"; correo = "ana.prueba@example.com" })).id_persona
}
$idUsuario = ((Invoke-RestMethod "$B/usuario") | Where-Object { $_.username -eq "aperez" }).id_usuario
if (-not $idUsuario) {
   $idUsuario = (Invoke-RestMethod "$B/usuario" -Method Post -ContentType "application/json" -Body (Json @{ id_persona = $idPersona; username = "aperez"; password = "Admin12345" })).id_usuario
}
$roles = Invoke-RestMethod "$B/rol"
foreach ($n in "Operador", "Cliente") {
   if (-not ($roles | Where-Object { $_.nombre -eq $n })) { Invoke-RestMethod "$B/rol" -Method Post -ContentType "application/json" -Body (Json @{ nombre = $n }) | Out-Null }
}
$roles = Invoke-RestMethod "$B/rol"
$idOperador = ($roles | Where-Object { $_.nombre -eq "Operador" }).id_rol
$idCliente = ($roles | Where-Object { $_.nombre -eq "Cliente" }).id_rol
"Usuario: $idUsuario  Operador: $idOperador  Cliente: $idCliente"

# POST: asignar los roles Operador y Cliente al usuario
Invoke-RestMethod -Uri "$B/usuario-rol" -Method Post -ContentType "application/json" -Body (Json @{ id_usuario = $idUsuario; id_rol = $idOperador })
Invoke-RestMethod -Uri "$B/usuario-rol" -Method Post -ContentType "application/json" -Body (Json @{ id_usuario = $idUsuario; id_rol = $idCliente })

# GET: listar los roles del usuario
Invoke-RestMethod -Uri "$B/usuario-rol?id_usuario=$idUsuario" -Method Get

# GET: obtener la asignación del rol Cliente y consultarla
$id = ((Invoke-RestMethod "$B/usuario-rol?id_usuario=$idUsuario") | Where-Object { $_.id_rol -eq $idCliente }).id_usuario_rol
$id
Invoke-RestMethod -Uri "$B/usuario-rol/$id" -Method Get

# PATCH: desactivar la asignación
Invoke-RestMethod -Uri "$B/usuario-rol/$id" -Method Patch -ContentType "application/json" -Body (Json @{ estado = $false })

# Duplicado: el usuario ya tiene el rol Operador -> HTTP 409
Probar-Error { Invoke-RestMethod -Uri "$B/usuario-rol" -Method Post -ContentType "application/json" -Body (Json @{ id_usuario = $idUsuario; id_rol = $idOperador }) }

# Rol inexistente -> HTTP 404
Probar-Error { Invoke-RestMethod -Uri "$B/usuario-rol" -Method Post -ContentType "application/json" -Body (Json @{ id_usuario = $idUsuario; id_rol = "550e8400-e29b-41d4-a716-446655440000" }) }

# Validación: id_rol que no es UUID -> HTTP 400
Probar-Error { Invoke-RestMethod -Uri "$B/usuario-rol" -Method Post -ContentType "application/json" -Body (Json @{ id_usuario = $idUsuario; id_rol = "abc" }) }

# Integridad: no se puede eliminar un usuario con roles asignados -> HTTP 409
Probar-Error { Invoke-RestMethod -Uri "$B/usuario/$idUsuario" -Method Delete }

# DELETE: eliminar la asignación y comprobar HTTP 404
Invoke-RestMethod -Uri "$B/usuario-rol/$id" -Method Delete
Probar-Error { Invoke-RestMethod -Uri "$B/usuario-rol/$id" -Method Get }

# Limpieza: quitar la asignación restante y el usuario de prueba
(Invoke-RestMethod "$B/usuario-rol?id_usuario=$idUsuario") | ForEach-Object { Invoke-RestMethod "$B/usuario-rol/$($_.id_usuario_rol)" -Method Delete | Out-Null }
Invoke-RestMethod -Uri "$B/usuario/$idUsuario" -Method Delete
