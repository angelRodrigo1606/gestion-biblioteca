import { Router } from 'express';
import { PrestamosController } from '../controllers/prestamos.controller';

const router = Router();
const controller = new PrestamosController();

// Crear un préstamo (con validación de disponibilidad)
router.post('/prestamos', (req, res) => controller.crearPrestamo(req, res));

// Registrar la devolución y actualizar inventario
router.post('/devoluciones', (req, res) => controller.registrarDevolucion(req, res));

// Listar todos los préstamos activos o históricos
router.get('/prestamos', (req, res) => controller.listarPrestamos(req, res));

// Consultar historial de un lector
router.get('/prestamos/usuario/:id', (req, res) => controller.obtenerHistorialUsuario(req, res));

export default router;
