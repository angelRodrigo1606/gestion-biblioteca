import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import dotenv from 'dotenv';

dotenv.config();

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL || 'file:./dev.db'
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...');

  // Limpiar datos existentes
  await prisma.prestamo.deleteMany();
  await prisma.libro.deleteMany();
  await prisma.usuario.deleteMany();

  // Crear usuarios
  const usuarios = await Promise.all([
    prisma.usuario.create({
      data: {
        nombre: 'Juan Pérez',
        email: 'juan.perez@example.com',
        telefono: '555-0001',
        activo: true
      }
    }),
    prisma.usuario.create({
      data: {
        nombre: 'María García',
        email: 'maria.garcia@example.com',
        telefono: '555-0002',
        activo: true
      }
    }),
    prisma.usuario.create({
      data: {
        nombre: 'Carlos López',
        email: 'carlos.lopez@example.com',
        telefono: '555-0003',
        activo: true
      }
    })
  ]);

  console.log('✅ Usuarios creados:', usuarios.length);

  // Crear libros
  const libros = await Promise.all([
    prisma.libro.create({
      data: {
        titulo: 'Cien años de soledad',
        autor: 'Gabriel García Márquez',
        isbn: '978-0307474728',
        editorial: 'Editorial Sudamericana',
        anioPublicacion: 1967,
        categoria: 'Ficción',
        stock: 5,
        disponibles: 5
      }
    }),
    prisma.libro.create({
      data: {
        titulo: 'Don Quijote de la Mancha',
        autor: 'Miguel de Cervantes',
        isbn: '978-8424936464',
        editorial: 'Francisco de Robles',
        anioPublicacion: 1605,
        categoria: 'Clásico',
        stock: 3,
        disponibles: 3
      }
    }),
    prisma.libro.create({
      data: {
        titulo: '1984',
        autor: 'George Orwell',
        isbn: '978-0451524935',
        editorial: 'Secker & Warburg',
        anioPublicacion: 1949,
        categoria: 'Distopía',
        stock: 4,
        disponibles: 4
      }
    }),
    prisma.libro.create({
      data: {
        titulo: 'El principito',
        autor: 'Antoine de Saint-Exupéry',
        isbn: '978-0156012195',
        editorial: 'Reynal & Hitchcock',
        anioPublicacion: 1943,
        categoria: 'Infantil',
        stock: 6,
        disponibles: 6
      }
    }),
    prisma.libro.create({
      data: {
        titulo: 'Clean Code',
        autor: 'Robert C. Martin',
        isbn: '978-0132350884',
        editorial: 'Prentice Hall',
        anioPublicacion: 2008,
        categoria: 'Programación',
        stock: 2,
        disponibles: 2
      }
    })
  ]);

  console.log('✅ Libros creados:', libros.length);

  // Crear algunos préstamos de ejemplo
  const fechaLimite = new Date();
  fechaLimite.setDate(fechaLimite.getDate() + 14); // 14 días desde hoy

  const prestamos = await Promise.all([
    prisma.prestamo.create({
      data: {
        usuarioId: usuarios[0].id,
        libroId: libros[0].id,
        fechaLimite,
        estado: 'activo',
        observaciones: 'Préstamo de prueba'
      }
    }),
    prisma.prestamo.create({
      data: {
        usuarioId: usuarios[1].id,
        libroId: libros[2].id,
        fechaLimite,
        estado: 'activo'
      }
    })
  ]);

  // Actualizar disponibilidad de libros prestados
  await prisma.libro.update({
    where: { id: libros[0].id },
    data: { disponibles: 4 }
  });

  await prisma.libro.update({
    where: { id: libros[2].id },
    data: { disponibles: 3 }
  });

  console.log('✅ Préstamos creados:', prestamos.length);

  console.log('🎉 Seed completado exitosamente!');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
