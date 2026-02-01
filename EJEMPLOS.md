# Ejemplos de Uso de la API

## Iniciar el Servidor

```bash
npm run dev
```

El servidor estará disponible en `http://localhost:3000`

## Poblar la Base de Datos

```bash
npx ts-node prisma/seed.ts
```

## Ejemplos de Peticiones

### 1. Listar todos los préstamos

```bash
curl http://localhost:3000/api/prestamos
```

### 2. Filtrar préstamos activos

```bash
curl "http://localhost:3000/api/prestamos?estado=activo"
```

### 3. Filtrar préstamos devueltos

```bash
curl "http://localhost:3000/api/prestamos?estado=devuelto"
```

### 4. Paginación

```bash
# Primera página con 5 resultados
curl "http://localhost:3000/api/prestamos?page=1&limit=5"

# Segunda página con 5 resultados
curl "http://localhost:3000/api/prestamos?page=2&limit=5"
```

### 5. Consultar historial de un usuario

```bash
# Usuario con ID 1
curl http://localhost:3000/api/prestamos/usuario/1

# Solo préstamos devueltos
curl "http://localhost:3000/api/prestamos/usuario/1?incluirActivos=false"
```

### 6. Crear un nuevo préstamo

```bash
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 1,
    "libroId": 2,
    "fechaLimite": "2026-03-15",
    "observaciones": "Préstamo regular"
  }'
```

### 7. Crear préstamo sin observaciones

```bash
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 2,
    "libroId": 3,
    "fechaLimite": "2026-03-20"
  }'
```

### 8. Registrar una devolución

```bash
curl -X POST http://localhost:3000/api/devoluciones \
  -H "Content-Type: application/json" \
  -d '{
    "prestamoId": 1,
    "observaciones": "Libro devuelto en buen estado"
  }'
```

### 9. Registrar devolución sin observaciones

```bash
curl -X POST http://localhost:3000/api/devoluciones \
  -H "Content-Type: application/json" \
  -d '{
    "prestamoId": 2
  }'
```

## Casos de Validación

### Intentar préstamo de libro sin disponibilidad

```bash
# Primero, crear múltiples préstamos del mismo libro hasta agotar el stock
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 1,
    "libroId": 5,
    "fechaLimite": "2026-03-15"
  }'

# Respuesta esperada cuando no hay disponibilidad:
# {
#   "error": "No hay copias disponibles de este libro",
#   "libro": {
#     "titulo": "Clean Code",
#     "stock": 2,
#     "disponibles": 0
#   }
# }
```

### Intentar préstamo duplicado

```bash
# Crear un préstamo
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 1,
    "libroId": 1,
    "fechaLimite": "2026-03-15"
  }'

# Intentar crear otro préstamo del mismo libro al mismo usuario
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 1,
    "libroId": 1,
    "fechaLimite": "2026-03-20"
  }'

# Respuesta esperada:
# {
#   "error": "El usuario ya tiene un préstamo activo de este libro"
# }
```

### Intentar devolver un préstamo ya devuelto

```bash
# Registrar devolución
curl -X POST http://localhost:3000/api/devoluciones \
  -H "Content-Type: application/json" \
  -d '{"prestamoId": 1}'

# Intentar devolver nuevamente
curl -X POST http://localhost:3000/api/devoluciones \
  -H "Content-Type: application/json" \
  -d '{"prestamoId": 1}'

# Respuesta esperada:
# {
#   "error": "El préstamo ya fue devuelto",
#   "prestamo": {
#     "id": 1,
#     "estado": "devuelto",
#     "fechaDevolucion": "2026-02-01T..."
#   }
# }
```

### Usuario inexistente

```bash
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 999,
    "libroId": 1,
    "fechaLimite": "2026-03-15"
  }'

# Respuesta esperada:
# {
#   "error": "Usuario no encontrado"
# }
```

### Libro inexistente

```bash
curl -X POST http://localhost:3000/api/prestamos \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 1,
    "libroId": 999,
    "fechaLimite": "2026-03-15"
  }'

# Respuesta esperada:
# {
#   "error": "Libro no encontrado"
# }
```

## Script de Pruebas Automatizadas

Para ejecutar todas las pruebas automáticamente:

```bash
./test-api.sh
```

## Formatear Respuestas JSON

Para ver las respuestas formateadas, puedes agregar `| python3 -m json.tool` o `| jq` al final:

```bash
curl http://localhost:3000/api/prestamos | python3 -m json.tool

# o si tienes jq instalado
curl http://localhost:3000/api/prestamos | jq
```

## Datos de Prueba

Después de ejecutar el seed, tendrás:

**Usuarios:**
- ID 1: Juan Pérez (juan.perez@example.com)
- ID 2: María García (maria.garcia@example.com)
- ID 3: Carlos López (carlos.lopez@example.com)

**Libros:**
- ID 1: Cien años de soledad (5 copias)
- ID 2: Don Quijote de la Mancha (3 copias)
- ID 3: 1984 (4 copias)
- ID 4: El principito (6 copias)
- ID 5: Clean Code (2 copias)

**Préstamos iniciales:**
- Usuario 1 tiene "Cien años de soledad"
- Usuario 2 tiene "1984"
