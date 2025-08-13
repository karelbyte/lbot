const sql = require('mssql');
require('dotenv').config();

const config = {
  server: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 1433,
  database: process.env.DB_NAME || 'lbot',
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || 'password',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'false' ? false : true,
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
    enableArithAbort: true,
    requestTimeout: parseInt(process.env.DB_REQUEST_TIMEOUT) || 30000,
    connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 30000
  }
};

let pool;

const getConnection = async () => {
  try {
    if (!pool) {
      console.log('🔄 Conectando a SQL Server...');
      console.log(`   Host: ${config.server}`);
      console.log(`   Puerto: ${config.port}`);
      console.log(`   Base de datos: ${config.database}`);
      console.log(`   Usuario: ${config.user}`);
      
      pool = await sql.connect(config);
      console.log('✅ Conectado exitosamente a SQL Server');
      console.log(`   Conexión establecida en: ${new Date().toLocaleTimeString()}`);
    }
    return pool;
  } catch (err) {
    console.error('❌ Error conectando a SQL Server:', err);
    console.error('   Verifica que:');
    console.error('   - SQL Server esté ejecutándose');
    console.error('   - Las credenciales sean correctas');
    console.error('   - La base de datos exista');
    console.error('   - El puerto esté abierto');
    throw err;
  }
};

const closeConnection = async () => {
  try {
    if (pool) {
      await pool.close();
      pool = null;
      console.log('Conexión a SQL Server cerrada');
    }
  } catch (err) {
    console.error('Error cerrando conexión a SQL Server:', err);
  }
};

module.exports = {
  getConnection,
  closeConnection,
  sql
};
