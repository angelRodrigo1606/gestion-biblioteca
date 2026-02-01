import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv';
import prestamosRoutes from './routes/prestamos.routes';

// Cargar variables de entorno
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api', prestamosRoutes);

// Ruta raíz
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'API de Gestión de Biblioteca',
    version: '1.0.0',
    endpoints: {
      prestamos: {
        crearPrestamo: 'POST /api/prestamos',
        registrarDevolucion: 'POST /api/devoluciones',
        listarPrestamos: 'GET /api/prestamos',
        historialUsuario: 'GET /api/prestamos/usuario/:id'
      }
    }
  });
});

// Manejo de rutas no encontradas
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Ruta no encontrada'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📚 API de Gestión de Biblioteca`);
});

export default app;
