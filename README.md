# API de Gestión de Biblioteca

API REST para gestionar préstamos y devoluciones de libros en una biblioteca.

## Tecnologías

- Node.js
- TypeScript
- Express.js
- Prisma ORM
- SQLite

## Instalación

Las dependencias ya están instaladas. Si necesitas reinstalarlas:

```bash
npm install
```

## Configuración

La base de datos SQLite ya está configurada en `dev.db`.

## Scripts Disponibles

```bash
# Modo desarrollo (con hot-reload)
npm run dev

# Ejecutar en producción
npm start

# Compilar TypeScript
npm run build

# Generar cliente de Prisma
npm run prisma:generate

# Crear migración
npm run prisma:migrate

# Abrir Prisma Studio (interfaz visual)
npm run prisma:studio
```

## Poblar la Base de Datos

Para agregar datos de prueba:

```bash
npx ts-node prisma/seed.ts
```

## Endpoints de la API

### 1. Crear un Préstamo

**POST** `/api/prestamos`

Crea un nuevo préstamo validando la disponibilidad del libro.

**Body:**
```json
{
  "usuarioId": 1,
  "libroId": 1,
  "fechaLimite": "2024-12-31",
  "observaciones": "Préstamo regular"
}
```

**Validaciones:**
- Verifica que el usuario exista y esté activo
- Verifica que el libro exista
- Valida disponibilidad del libro (disponibles > 0)
- Evita préstamos duplicados del mismo libro al mismo usuario
- Actualiza automáticamente el inventario

**Respuesta exitosa (201):**
```json
{
  "message": "Préstamo creado exitosamente",
  "prestamo": {
    "id": 1,
    "usuarioId": 1,
    "libroId": 1,
    "fechaPrestamo": "2024-01-31T...",
    "fechaLimite": "2024-12-31T...",
    "estado": "activo",
    "usuario": {
      "id": 1,
      "nombre": "Juan Pérez",
      "email": "juan@example.com"
    },
    "libro": {
      "id": 1,
      "titulo": "Cien años de soledad",
      "autor": "Gabriel García Márquez"
    }
  }
}
```

### 2. Registrar Devolución

**POST** `/api/devoluciones`

Registra la devolución de un libro y actualiza el inventario.

**Body:**
```json
{
  "prestamoId": 1,
  "observaciones": "Libro en buen estado"
}
```

**Validaciones:**
- Verifica que el préstamo exista
- Valida que el préstamo esté activo
- Calcula días de atraso automáticamente
- Actualiza inventario en transacción

**Respuesta exitosa (200):**
```json
{
  "message": "Devolución registrada exitosamente",
  "devolucion": {
    "id": 1,
    "fechaDevolucion": "2024-02-01T...",
    "estado": "devuelto",
    "diasAtraso": 0,
    "usuario": {
      "nombre": "Juan Pérez"
    },
    "libro": {
      "titulo": "Cien años de soledad"
    }
  }
}
```

### 3. Listar Préstamos

**GET** `/api/prestamos`

Lista todos los préstamos con paginación y filtros opcionales.

**Query Parameters:**
- `estado` (opcional): Filtrar por estado (activo, devuelto)
- `page` (opcional, default: 1): Número de página
- `limit` (opcional, default: 10): Elementos por página

**Ejemplos:**
```
GET /api/prestamos
GET /api/prestamos?estado=activo
GET /api/prestamos?page=2&limit=20
```

**Respuesta exitosa (200):**
```json
{
  "prestamos": [
    {
      "id": 1,
      "fechaPrestamo": "2024-01-31T...",
      "fechaLimite": "2024-12-31T...",
      "estado": "activo",
      "usuario": {
        "id": 1,
        "nombre": "Juan Pérez",
        "email": "juan@example.com"
      },
      "libro": {
        "id": 1,
        "titulo": "Cien años de soledad",
        "autor": "Gabriel García Márquez"
      }
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

### 4. Historial de Usuario

**GET** `/api/prestamos/usuario/:id`

Obtiene el historial completo de préstamos de un usuario con estadísticas.

**Query Parameters:**
- `incluirActivos` (opcional, default: true): Incluir préstamos activos

**Ejemplos:**
```
GET /api/prestamos/usuario/1
GET /api/prestamos/usuario/1?incluirActivos=false
```

**Respuesta exitosa (200):**
```json
{
  "usuario": {
    "id": 1,
    "nombre": "Juan Pérez",
    "email": "juan@example.com",
    "telefono": "555-0001"
  },
  "estadisticas": {
    "totalPrestamos": 15,
    "prestamosActivos": 2,
    "prestamosDevueltos": 13,
    "prestamosAtrasados": 1
  },
  "prestamos": [
    {
      "id": 1,
      "fechaPrestamo": "2024-01-31T...",
      "fechaLimite": "2024-12-31T...",
      "estado": "activo",
      "libro": {
        "id": 1,
        "titulo": "Cien años de soledad",
        "autor": "Gabriel García Márquez"
      }
    }
  ]
}
```

## Modelo de Datos

### Usuario
- `id`: Identificador único
- `nombre`: Nombre completo
- `email`: Email único
- `telefono`: Teléfono (opcional)
- `activo`: Estado del usuario

### Libro
- `id`: Identificador único
- `titulo`: Título del libro
- `autor`: Autor
- `isbn`: ISBN (único, opcional)
- `editorial`: Editorial (opcional)
- `anioPublicacion`: Año de publicación (opcional)
- `categoria`: Categoría (opcional)
- `stock`: Cantidad total de copias
- `disponibles`: Copias disponibles para préstamo

### Préstamo
- `id`: Identificador único
- `usuarioId`: Referencia al usuario
- `libroId`: Referencia al libro
- `fechaPrestamo`: Fecha de creación del préstamo
- `fechaDevolucion`: Fecha de devolución (null si activo)
- `fechaLimite`: Fecha límite de devolución
- `estado`: Estado (activo, devuelto)
- `observaciones`: Notas adicionales

## Manejo de Errores

Todos los endpoints retornan errores en formato JSON:

```json
{
  "error": "Descripción del error",
  "details": "Detalles técnicos (en desarrollo)"
}
```

Códigos de estado HTTP:
- `200`: Operación exitosa
- `201`: Recurso creado
- `400`: Error de validación
- `404`: Recurso no encontrado
- `500`: Error del servidor

## Características Principales

- ✅ Validación de disponibilidad antes de crear préstamos
- ✅ Prevención de préstamos duplicados
- ✅ Transacciones atómicas para garantizar consistencia
- ✅ Cálculo automático de días de atraso
- ✅ Paginación en listados
- ✅ Filtros por estado
- ✅ Estadísticas de usuario
- ✅ Gestión automática de inventario

## Iniciar el Servidor

```bash
npm run dev
```

El servidor estará disponible en `http://localhost:3000`
