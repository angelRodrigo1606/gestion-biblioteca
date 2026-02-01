#!/bin/bash

# Script de prueba para la API de Gestión de Biblioteca
BASE_URL="http://localhost:3000"

echo "🧪 Pruebas de la API de Gestión de Biblioteca"
echo "=============================================="
echo ""

# Función para imprimir resultados
print_test() {
    echo "📍 $1"
    echo "---"
}

# 1. Verificar que el servidor está corriendo
print_test "Verificando servidor..."
curl -s "$BASE_URL" | python3 -m json.tool
echo ""
echo ""

# 2. Listar todos los préstamos
print_test "GET /api/prestamos - Listar todos los préstamos"
curl -s "$BASE_URL/api/prestamos" | python3 -m json.tool
echo ""
echo ""

# 3. Filtrar préstamos activos
print_test "GET /api/prestamos?estado=activo - Filtrar préstamos activos"
curl -s "$BASE_URL/api/prestamos?estado=activo" | python3 -m json.tool
echo ""
echo ""

# 4. Consultar historial de un usuario
print_test "GET /api/prestamos/usuario/1 - Historial del usuario 1"
curl -s "$BASE_URL/api/prestamos/usuario/1" | python3 -m json.tool
echo ""
echo ""

# 5. Crear un nuevo préstamo
print_test "POST /api/prestamos - Crear nuevo préstamo"
curl -s -X POST "$BASE_URL/api/prestamos" \
  -H "Content-Type: application/json" \
  -d '{
    "usuarioId": 3,
    "libroId": 4,
    "fechaLimite": "2026-03-15",
    "observaciones": "Préstamo de prueba desde script"
  }' | python3 -m json.tool
echo ""
echo ""

# 6. Intentar préstamo de libro sin disponibilidad (crear varios préstamos del mismo libro)
print_test "POST /api/prestamos - Validación de disponibilidad"
for i in {1..3}; do
    echo "Intento $i:"
    curl -s -X POST "$BASE_URL/api/prestamos" \
      -H "Content-Type: application/json" \
      -d "{
        \"usuarioId\": 1,
        \"libroId\": 5,
        \"fechaLimite\": \"2026-03-15\"
      }" | python3 -m json.tool
    echo ""
done
echo ""

# 7. Registrar una devolución
print_test "POST /api/devoluciones - Registrar devolución"
curl -s -X POST "$BASE_URL/api/devoluciones" \
  -H "Content-Type: application/json" \
  -d '{
    "prestamoId": 2,
    "observaciones": "Libro devuelto en buen estado"
  }' | python3 -m json.tool
echo ""
echo ""

# 8. Intentar devolver un préstamo ya devuelto
print_test "POST /api/devoluciones - Validación (préstamo ya devuelto)"
curl -s -X POST "$BASE_URL/api/devoluciones" \
  -H "Content-Type: application/json" \
  -d '{
    "prestamoId": 2
  }' | python3 -m json.tool
echo ""
echo ""

# 9. Verificar historial actualizado
print_test "GET /api/prestamos/usuario/2 - Historial actualizado después de devolución"
curl -s "$BASE_URL/api/prestamos/usuario/2" | python3 -m json.tool
echo ""
echo ""

# 10. Paginación
print_test "GET /api/prestamos?page=1&limit=2 - Prueba de paginación"
curl -s "$BASE_URL/api/prestamos?page=1&limit=2" | python3 -m json.tool
echo ""
echo ""

echo "✅ Pruebas completadas!"
