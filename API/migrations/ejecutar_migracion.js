const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

async function ejecutarMigracion() {
  let connection;

  try {
    console.log('📦 Conectando a la base de datos...');

    // Crear conexión
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'attendance_user',
      password: process.env.DB_PASSWORD || 'attendancepassword',
      database: process.env.db || 'attendance_system',
      multipleStatements: true
    });

    console.log('✅ Conexión establecida');

    // Leer el archivo SQL
    const sqlPath = path.join(__dirname, 'normalizacion_3fn_empleados.sql');
    const sqlContent = await fs.readFile(sqlPath, 'utf8');

    console.log('📄 Ejecutando migración SQL...\n');
    console.log(sqlContent);
    console.log('\n');

    // Ejecutar el SQL
    await connection.query(sqlContent);

    console.log('✅ Migración ejecutada exitosamente!');
    console.log('\n🎉 Base de datos normalizada a 3FN');
    console.log('   - Columna departamento_id eliminada de empleados');
    console.log('   - Columna pais_id eliminada de empleados');
    console.log('   - Acceso a departamento ahora via cargo.departamento_id');
    console.log('   - Acceso a pais ahora via lugar_trabajo.pais_id');

  } catch (error) {
    console.error('❌ Error ejecutando migración:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n📦 Conexión cerrada');
    }
  }
}

// Ejecutar migración
ejecutarMigracion();
