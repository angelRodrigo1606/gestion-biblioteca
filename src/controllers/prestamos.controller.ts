import { Request, Response } from 'express';
import prisma from '../prisma';

export class PrestamosController {
  /**
   * POST /api/prestamos
   * Crear un préstamo con validación de disponibilidad
   */
  async crearPrestamo(req: Request, res: Response) {
    try {
      const { usuarioId, libroId, fechaLimite, observaciones } = req.body;

      // Validar datos requeridos
      if (!usuarioId || !libroId || !fechaLimite) {
        return res.status(400).json({
          error: 'Los campos usuarioId, libroId y fechaLimite son requeridos'
        });
      }

      // Verificar que el usuario existe y está activo
      const usuario = await prisma.usuario.findUnique({
        where: { id: parseInt(usuarioId) }
      });

      if (!usuario) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      if (!usuario.activo) {
        return res.status(400).json({ error: 'Usuario inactivo' });
      }

      // Verificar que el libro existe
      const libro = await prisma.libro.findUnique({
        where: { id: parseInt(libroId) }
      });

      if (!libro) {
        return res.status(404).json({ error: 'Libro no encontrado' });
      }

      // Validar disponibilidad del libro
      if (libro.disponibles <= 0) {
        return res.status(400).json({
          error: 'No hay copias disponibles de este libro',
          libro: {
            titulo: libro.titulo,
            stock: libro.stock,
            disponibles: libro.disponibles
          }
        });
      }

      // Verificar que el usuario no tenga préstamos activos del mismo libro
      const prestamoActivo = await prisma.prestamo.findFirst({
        where: {
          usuarioId: parseInt(usuarioId),
          libroId: parseInt(libroId),
          estado: 'activo'
        }
      });

      if (prestamoActivo) {
        return res.status(400).json({
          error: 'El usuario ya tiene un préstamo activo de este libro'
        });
      }

      // Crear el préstamo y actualizar disponibilidad en una transacción
      const prestamo = await prisma.$transaction(async (tx) => {
        // Crear el préstamo
        const nuevoPrestamo = await tx.prestamo.create({
          data: {
            usuarioId: parseInt(usuarioId),
            libroId: parseInt(libroId),
            fechaLimite: new Date(fechaLimite),
            observaciones: observaciones || null
          },
          include: {
            usuario: {
              select: {
                id: true,
                nombre: true,
                email: true
              }
            },
            libro: {
              select: {
                id: true,
                titulo: true,
                autor: true,
                isbn: true
              }
            }
          }
        });

        // Actualizar disponibilidad del libro
        await tx.libro.update({
          where: { id: parseInt(libroId) },
          data: {
            disponibles: {
              decrement: 1
            }
          }
        });

        return nuevoPrestamo;
      });

      return res.status(201).json({
        message: 'Préstamo creado exitosamente',
        prestamo
      });

    } catch (error) {
      console.error('Error al crear préstamo:', error);
      return res.status(500).json({
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Error desconocido'
      });
    }
  }

  /**
   * POST /api/devoluciones
   * Registrar la devolución y actualizar inventario
   */
  async registrarDevolucion(req: Request, res: Response) {
    try {
      const { prestamoId, observaciones } = req.body;

      if (!prestamoId) {
        return res.status(400).json({
          error: 'El campo prestamoId es requerido'
        });
      }

      // Buscar el préstamo
      const prestamo = await prisma.prestamo.findUnique({
        where: { id: parseInt(prestamoId) },
        include: {
          libro: true,
          usuario: true
        }
      });

      if (!prestamo) {
        return res.status(404).json({ error: 'Préstamo no encontrado' });
      }

      // Validar que el préstamo esté activo
      if (prestamo.estado !== 'activo') {
        return res.status(400).json({
          error: `El préstamo ya fue ${prestamo.estado}`,
          prestamo: {
            id: prestamo.id,
            estado: prestamo.estado,
            fechaDevolucion: prestamo.fechaDevolucion
          }
        });
      }

      // Registrar devolución y actualizar inventario en una transacción
      const prestamoActualizado = await prisma.$transaction(async (tx) => {
        // Actualizar el préstamo
        const fechaDevolucion = new Date();
        const prestamoDevuelto = await tx.prestamo.update({
          where: { id: parseInt(prestamoId) },
          data: {
            fechaDevolucion,
            estado: 'devuelto',
            observaciones: observaciones
              ? `${prestamo.observaciones || ''}\nDevolución: ${observaciones}`.trim()
              : prestamo.observaciones
          },
          include: {
            usuario: {
              select: {
                id: true,
                nombre: true,
                email: true
              }
            },
            libro: {
              select: {
                id: true,
                titulo: true,
                autor: true
              }
            }
          }
        });

        // Incrementar disponibilidad del libro
        await tx.libro.update({
          where: { id: prestamo.libroId },
          data: {
            disponibles: {
              increment: 1
            }
          }
        });

        return prestamoDevuelto;
      });

      // Calcular si hubo atraso
      const diasAtraso = Math.max(
        0,
        Math.floor(
          (prestamoActualizado.fechaDevolucion!.getTime() - prestamo.fechaLimite.getTime()) /
          (1000 * 60 * 60 * 24)
        )
      );

      return res.status(200).json({
        message: 'Devolución registrada exitosamente',
        devolucion: {
          ...prestamoActualizado,
          diasAtraso
        }
      });

    } catch (error) {
      console.error('Error al registrar devolución:', error);
      return res.status(500).json({
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Error desconocido'
      });
    }
  }

  /**
   * GET /api/prestamos
   * Listar todos los préstamos activos o históricos
   */
  async listarPrestamos(req: Request, res: Response) {
    try {
      const { estado, page = '1', limit = '10' } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Construir filtros
      const where: any = {};
      if (estado) {
        where.estado = estado;
      }

      // Obtener préstamos con paginación
      const [prestamos, total] = await Promise.all([
        prisma.prestamo.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: {
            createdAt: 'desc'
          },
          include: {
            usuario: {
              select: {
                id: true,
                nombre: true,
                email: true,
                telefono: true
              }
            },
            libro: {
              select: {
                id: true,
                titulo: true,
                autor: true,
                isbn: true,
                editorial: true
              }
            }
          }
        }),
        prisma.prestamo.count({ where })
      ]);

      return res.status(200).json({
        prestamos,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum)
        }
      });

    } catch (error) {
      console.error('Error al listar préstamos:', error);
      return res.status(500).json({
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Error desconocido'
      });
    }
  }

  /**
   * GET /api/prestamos/usuario/:id
   * Consultar historial de un lector
   */
  async obtenerHistorialUsuario(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { incluirActivos = 'true' } = req.query;

      // Verificar que el usuario existe
      const usuarioId = parseInt(id as string);
      const usuario = await prisma.usuario.findUnique({
        where: { id: usuarioId }
      });

      if (!usuario) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Construir filtro
      const where: any = { usuarioId };
      if (incluirActivos === 'false') {
        where.estado = 'devuelto';
      }

      // Obtener préstamos del usuario
      const prestamos = await prisma.prestamo.findMany({
        where,
        orderBy: {
          fechaPrestamo: 'desc'
        },
        include: {
          libro: {
            select: {
              id: true,
              titulo: true,
              autor: true,
              isbn: true
            }
          }
        }
      });

      // Calcular estadísticas
      const estadisticas = {
        totalPrestamos: prestamos.length,
        prestamosActivos: prestamos.filter(p => p.estado === 'activo').length,
        prestamosDevueltos: prestamos.filter(p => p.estado === 'devuelto').length,
        prestamosAtrasados: prestamos.filter(p =>
          p.estado === 'activo' && new Date() > p.fechaLimite
        ).length
      };

      return res.status(200).json({
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          email: usuario.email,
          telefono: usuario.telefono
        },
        estadisticas,
        prestamos
      });

    } catch (error) {
      console.error('Error al obtener historial de usuario:', error);
      return res.status(500).json({
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Error desconocido'
      });
    }
  }
}
