const WhatsAppBot = require('./bot/whatsappBot');
const express = require('express');
const cors = require('cors');
const QRCode = require('qrcode');
const { getConnection } = require('./config/database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const bot = new WhatsAppBot();

app.get('/health', async (req, res) => {
  try {
    // Probar conexión a la base de datos
    const pool = await getConnection();
    const dbTest = await pool.request().query('SELECT 1 as test');
    
    res.json({ 
      status: 'OK', 
      botConnected: bot.isConnected(),
      database: {
        connected: true,
        test: dbTest.recordset[0].test
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.json({ 
      status: 'WARNING', 
      botConnected: bot.isConnected(),
      database: {
        connected: false,
        error: error.message
      },
      timestamp: new Date().toISOString()
    });
  }
});

app.get('/bot/status', (req, res) => {
  res.json({ 
    connected: bot.isConnected(),
    status: bot.isConnected() ? 'Conectado' : 'Desconectado'
  });
});

app.get('/qr', async (req, res) => {
  const qrCode = bot.getQRCode();
  
  if (!qrCode) {
    if (bot.isConnected()) {
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>LBot - Estado</title>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .success { color: #28a745; font-size: 24px; }
            .info { color: #17a2b8; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="success">✅ Bot Conectado</div>
          <div class="info">El bot ya está conectado a WhatsApp</div>
          <div class="info">
            <a href="/bot/status">Ver estado del bot</a> | 
            <a href="/health">Estado del sistema</a>
          </div>
        </body>
        </html>
      `);
    } else {
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>LBot - Esperando QR</title>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .waiting { color: #ffc107; font-size: 24px; }
            .info { color: #17a2b8; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="waiting">⏳ Esperando Código QR</div>
          <div class="info">El bot está iniciando, espera unos segundos y recarga la página</div>
          <div class="info">
            <a href="/qr">Recargar</a> | 
            <a href="/bot/status">Estado del bot</a>
          </div>
        </body>
        </html>
      `);
    }
  }

  try {
    // Generar el código QR como imagen base64
    const qrImageDataUrl = await QRCode.toDataURL(qrCode, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Generar HTML con el código QR como imagen
    const qrHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>LBot - Código QR</title>
        <meta charset="utf-8">
        <style>
          body { 
            font-family: Arial, sans-serif; 
            text-align: center; 
            padding: 50px; 
            background-color: #f8f9fa;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          h1 { color: #007bff; margin-bottom: 30px; }
          .qr-container {
            margin: 30px 0;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 8px;
            text-align: center;
          }
          .qr-image {
            max-width: 100%;
            height: auto;
            border: 2px solid #dee2e6;
            border-radius: 8px;
          }
          .instructions {
            text-align: left;
            margin: 20px 0;
            padding: 20px;
            background: #e9ecef;
            border-radius: 8px;
          }
          .instructions ol {
            margin: 0;
            padding-left: 20px;
          }
          .instructions li {
            margin: 10px 0;
          }
          .status {
            margin: 20px 0;
            padding: 15px;
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 5px;
            color: #155724;
          }
          .links {
            margin-top: 30px;
          }
          .links a {
            margin: 0 10px;
            padding: 10px 20px;
            background: #007bff;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            display: inline-block;
          }
          .links a:hover {
            background: #0056b3;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🔐 Conectar LBot a WhatsApp</h1>
          
          <div class="status">
            <strong>Estado:</strong> Código QR generado - Listo para escanear
          </div>

          <div class="qr-container">
            <img src="${qrImageDataUrl}" alt="Código QR para WhatsApp" class="qr-image">
          </div>

          <div class="instructions">
            <h3>📱 Instrucciones:</h3>
            <ol>
              <li>Abre WhatsApp en tu teléfono</li>
              <li>Ve a <strong>Configuración</strong> → <strong>Dispositivos vinculados</strong></li>
              <li>Selecciona <strong>Vincular un dispositivo</strong></li>
              <li>Escanea el código QR que aparece arriba</li>
              <li>Espera a que se complete la vinculación</li>
            </ol>
          </div>

          <div class="links">
            <a href="/qr">🔄 Recargar QR</a>
            <a href="/bot/status">📊 Estado del Bot</a>
            <a href="/health">🏥 Salud del Sistema</a>
          </div>
        </div>
      </body>
      </html>
    `;

    res.send(qrHtml);
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>LBot - Error</title>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
          .error { color: #dc3545; font-size: 24px; }
        </style>
      </head>
      <body>
        <div class="error">❌ Error generando código QR</div>
        <p>Error: ${error.message}</p>
        <a href="/qr">Intentar de nuevo</a>
      </body>
      </html>
    `);
  }
});

app.post('/bot/send', async (req, res) => {
  try {
    const { to, message } = req.body;
    
    if (!to || !message) {
      return res.status(400).json({ error: 'Se requieren los campos "to" y "message"' });
    }
    
    const success = await bot.sendMessage(to, message);
    
    if (success) {
      res.json({ success: true, message: 'Mensaje enviado exitosamente' });
    } else {
      res.status(500).json({ error: 'Error al enviar el mensaje' });
    }
  } catch (error) {
    console.error('Error sending message via API:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/bot/restart', async (req, res) => {
  try {
    await bot.stop();
    await new Promise(resolve => setTimeout(resolve, 2000));
    await bot.start();
    res.json({ success: true, message: 'Bot reiniciado exitosamente' });
  } catch (error) {
    console.error('Error restarting bot:', error);
    res.status(500).json({ error: 'Error al reiniciar el bot' });
  }
});

// Importar el servicio de clientes
const clientService = require('./services/clientService');
const saleService = require('./services/saleService'); // Import sale service

// Endpoints para probar la creación de clientes
app.post('/api/clients', async (req, res) => {
  try {
    const clientData = req.body;
    
    // Validar datos mínimos requeridos
    if (!clientData.nombre) {
      return res.status(400).json({ 
        error: 'El campo "nombre" es obligatorio',
        required: ['nombre'],
        available: ['telefono', 'correo'],
        optional: ['calle', 'numero', 'colonia', 'ciudad', 'estado', 'pais', 'rfc', 'tipo', 'contacto', 'cobrador', 'vend', 'cp', 'zona', 'url', 'usuario', 'proveedor', 'curb', 'cobro', 'concepto', 'claveweb', 'emailcobranza', 'embarcar', 'foto', 'recomendado', 'nuevo', 'localidad', 'numerointerior', 'numeroexterior', 'uso', 'guid', 'tiendaAsignada', 'genero', 'vigenciaInicial', 'fechaVencimiento', 'limitedia', 'limitemensual', 'horario', 'diasServicio', 'folio', 'diaEnviar', 'unidaddenegocio'],
        note: 'Los campos ciudad, estado, calle, etc. son opcionales y se pueden llenar después. El campo telefono simula que viene del bot de WhatsApp.'
      });
    }
    
    console.log('📝 Creando cliente con datos:', clientData);
    console.log('📱 Teléfono simulado del bot:', clientData.telefono);
    
    const result = await clientService.createClient(clientData);
    
    res.status(201).json({
      success: true,
      message: 'Cliente creado exitosamente',
      data: result,
      note: 'Este endpoint simula la creación desde el bot de WhatsApp'
    });
    
  } catch (error) {
    console.error('❌ Error creando cliente:', error);
    res.status(500).json({ 
      error: 'Error al crear el cliente',
      details: error.message 
    });
  }
});

app.get('/api/clients/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const client = await clientService.getClientById(clientId);
    
    if (!client) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado',
        clientId: clientId
      });
    }
    
    res.json({
      success: true,
      data: client
    });
    
  } catch (error) {
    console.error('❌ Error obteniendo cliente:', error);
    res.status(500).json({ 
      error: 'Error al obtener el cliente',
      details: error.message 
    });
  }
});

app.get('/api/clients/search/:term', async (req, res) => {
  try {
    const { term } = req.params;
    
    const clients = await clientService.searchClients(term);
    
    res.json({
      success: true,
      count: clients.length,
      data: clients
    });
    
  } catch (error) {
    console.error('❌ Error buscando clientes:', error);
    res.status(500).json({ 
      error: 'Error al buscar clientes',
      details: error.message 
    });
  }
});

app.get('/api/clients/search/phone/:phone', async (req, res) => {
  try {
    const { phone } = req.params;
    
    const client = await clientService.searchClientsByPhone(phone);
    
    if (!client) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado',
        phone: phone
      });
    }
    
    res.json({
      success: true,
      data: client
    });
    
  } catch (error) {
    console.error('❌ Error buscando cliente por teléfono:', error);
    res.status(500).json({ 
      error: 'Error al buscar cliente por teléfono',
      details: error.message 
    });
  }
});

app.get('/api/clients/search/email/:email', async (req, res) => {
  try {
    const { email } = req.params;
    
    const client = await clientService.searchClientsByEmail(email);
    
    if (!client) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado',
        email: email
      });
    }
    
    res.json({
      success: true,
      data: client
    });
    
  } catch (error) {
    console.error('❌ Error buscando cliente por email:', error);
    res.status(500).json({ 
      error: 'Error al buscar cliente por email',
      details: error.message 
    });
  }
});

app.get('/api/clients', async (req, res) => {
  try {
    const { limit = 10, offset = 0 } = req.query;
    
    const clients = await clientService.getAllClients(parseInt(limit), parseInt(offset));
    
    res.json({
      success: true,
      count: clients.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      data: clients
    });
    
  } catch (error) {
    console.error('❌ Error obteniendo lista de clientes:', error);
    res.status(500).json({ 
      error: 'Error al obtener la lista de clientes',
      details: error.message 
    });
  }
});

app.put('/api/clients/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const updateData = req.body;
    
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ 
        error: 'Se requieren datos para actualizar',
        example: {
          nombre: 'Nuevo Nombre',
          telefono: '5551234567',
          correo: 'nuevo@email.com'
        }
      });
    }
    
    const result = await clientService.updateClient(clientId, updateData);
    
    res.json({
      success: true,
      message: 'Cliente actualizado exitosamente',
      data: result
    });
    
  } catch (error) {
    console.error('❌ Error actualizando cliente:', error);
    res.status(500).json({ 
      error: 'Error al actualizar el cliente',
      details: error.message 
    });
  }
});

app.delete('/api/clients/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await clientService.deleteClient(clientId);
    
    res.json({
      success: true,
      message: 'Cliente eliminado exitosamente',
      data: result
    });
    
  } catch (error) {
    console.error('❌ Error eliminando cliente:', error);
    res.status(500).json({ 
      error: 'Error al eliminar el cliente',
      details: error.message 
    });
  }
});

// Endpoint para probar la generación de ID consecutivo
app.get('/api/clients/next-id', async (req, res) => {
  try {
    const nextId = await clientService.getNextClientId();
    
    res.json({
      success: true,
      nextClientId: nextId,
      message: 'ID consecutivo generado exitosamente'
    });
    
  } catch (error) {
    console.error('❌ Error generando ID consecutivo:', error);
    res.status(500).json({ 
      error: 'Error al generar ID consecutivo',
      details: error.message 
    });
  }
});

// ===== ENDPOINTS DE VENTAS =====

app.post('/api/sales', async (req, res) => {
  try {
    const saleData = req.body;
    if (!saleData.clienteId) {
      return res.status(400).json({
        error: 'El campo "clienteId" es obligatorio',
        required: ['clienteId'],
        available: ['nombreCliente', 'telefonoCliente', 'importe', 'descuento', 'impuesto', 'costo', 'observaciones', 'productos'],
        note: 'Este endpoint crea una venta pendiente (TIPO_DOC: PE, ESTADO: PE). El clienteId debe ser el ID del cliente existente. Los campos nombreCliente y telefonoCliente se guardarán en el campo DATOS de la tabla. El campo productos es un array opcional para crear el detalle de la venta en la tabla partvta.',
        productos: {
          description: 'Array de productos para el detalle de la venta',
          structure: [
            {
              articulo: 'Código del artículo',
              cantidad: 1,
              precio: 100.00,
              costo: 80.00,
              descuento: 0,
              impuesto: 0,
              observaciones: 'Observaciones del producto',
              clave: 'Clave adicional',
              peso: 0.5
            }
          ]
        }
      });
    }
    
    console.log('📝 Creando venta pendiente con datos:', saleData);
    if (saleData.productos) {
      console.log('🛍️ Productos en la venta:', saleData.productos.length);
    }
    
    const result = await saleService.createSalePending(saleData);
    
    res.status(201).json({
      success: true,
      message: 'Venta pendiente creada exitosamente',
      data: result
    });
  } catch (error) {
    console.error('Error creating sale:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

app.get('/api/sales/:saleId', async (req, res) => {
  try {
    const saleId = parseInt(req.params.saleId);
    const sale = await saleService.getSaleById(saleId);
    
    if (!sale) {
      return res.status(404).json({
        error: 'Venta no encontrada',
        saleId: saleId
      });
    }
    
    res.json({
      success: true,
      data: sale
    });
  } catch (error) {
    console.error('Error getting sale:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

app.get('/api/sales/cliente/:clienteId', async (req, res) => {
  try {
    const clienteId = req.params.clienteId;
    const sales = await saleService.getSalesByCliente(clienteId);
    
    res.json({
      success: true,
      count: sales.length,
      data: sales
    });
  } catch (error) {
    console.error('Error getting sales by cliente:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

app.get('/api/sales/pendientes', async (req, res) => {
  try {
    const sales = await saleService.getPendingSales();
    
    res.json({
      success: true,
      count: sales.length,
      data: sales
    });
  } catch (error) {
    console.error('Error getting pending sales:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

app.put('/api/sales/:saleId/estado', async (req, res) => {
  try {
    const saleId = parseInt(req.params.saleId);
    const { nuevoEstado } = req.body;
    
    if (!nuevoEstado) {
      return res.status(400).json({
        error: 'El campo "nuevoEstado" es obligatorio'
      });
    }
    
    const result = await saleService.updateSaleEstado(saleId, nuevoEstado);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error updating sale estado:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

app.delete('/api/sales/:saleId', async (req, res) => {
  try {
    const saleId = parseInt(req.params.saleId);
    const result = await saleService.deleteSale(saleId);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error deleting sale:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

async function testDatabaseConnection() {
  try {
    console.log('\n🗄️  Probando conexión a la base de datos...');
    const pool = await getConnection();
    
    // Probar una consulta simple
    const result = await pool.request().query('SELECT 1 as test');
    console.log('✅ Conexión a la base de datos exitosa');
    console.log('   Test query ejecutada correctamente');
    
    // Probar si la tabla prods existe
    try {
      const tableResult = await pool.request().query('SELECT TOP 1 ARTICULO FROM [dbo].[prods]');
      console.log('✅ Tabla [dbo].[prods] encontrada y accesible');
      console.log(`   Primer artículo: ${tableResult.recordset[0]?.ARTICULO || 'No hay datos'}`);
    } catch (tableError) {
      console.log('⚠️  Tabla [dbo].[prods] no encontrada o no accesible');
      console.log('   Asegúrate de que la tabla exista con la estructura correcta');
    }
    
  } catch (error) {
    console.error('❌ Error en la conexión a la base de datos:');
    console.error('   La aplicación puede no funcionar correctamente');
    console.error('   Verifica la configuración en tu archivo .env');
  }
}

async function startServer() {
  try {
    app.listen(PORT, () => {
      console.log(`\n🌐 Servidor web iniciado en puerto ${PORT}`);
      console.log(`   Endpoint de salud: http://localhost:${PORT}/health`);
      console.log(`   Estado del bot: http://localhost:${PORT}/bot/status`);
      console.log(`   Código QR: http://localhost:${PORT}/qr`);
      console.log(`\n📋 *Endpoints de Clientes:*`);
      console.log(`   POST   /api/clients - Crear cliente`);
      console.log(`   GET    /api/clients - Listar clientes`);
      console.log(`   GET    /api/clients/:id - Obtener cliente`);
      console.log(`   PUT    /api/clients/:id - Actualizar cliente`);
      console.log(`   DELETE /api/clients/:id - Eliminar cliente`);
      console.log(`   GET    /api/clients/search/:term - Buscar por nombre`);
      console.log(`   GET    /api/clients/search/phone/:phone - Buscar por teléfono`);
      console.log(`   GET    /api/clients/search/email/:email - Buscar por email`);
      console.log(`   GET    /api/clients/next-id - Obtener siguiente ID`);
      console.log(`\n💰 *Endpoints de Ventas:*`);
      console.log(`   POST   /api/sales - Crear venta pendiente`);
      console.log(`   GET    /api/sales/:id - Obtener venta`);
      console.log(`   GET    /api/sales/cliente/:clienteId - Ventas por cliente ID`);
      console.log(`   GET    /api/sales/pendientes - Listar ventas pendientes`);
      console.log(`   PUT    /api/sales/:id/estado - Actualizar estado`);
      console.log(`   DELETE /api/sales/:id - Eliminar venta`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
  }
}

async function startBot() {
  try {
    await bot.start();
  } catch (error) {
    console.error('Error starting bot:', error);
  }
}

process.on('SIGINT', async () => {
  console.log('\nCerrando aplicación...');
  await bot.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nCerrando aplicación...');
  await bot.stop();
  process.exit(0);
});

startServer();
testDatabaseConnection();
startBot();
