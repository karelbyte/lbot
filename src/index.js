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
    });
  } catch (error) {
    console.error('Error starting web server:', error);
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
