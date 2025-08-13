const WhatsAppBot = require('./bot/whatsappBot');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const bot = new WhatsAppBot();

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    botConnected: bot.isConnected(),
    timestamp: new Date().toISOString()
  });
});

app.get('/bot/status', (req, res) => {
  res.json({ 
    connected: bot.isConnected(),
    status: bot.isConnected() ? 'Conectado' : 'Desconectado'
  });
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

async function startServer() {
  try {
    app.listen(PORT, () => {
      console.log(`Servidor web iniciado en puerto ${PORT}`);
      console.log(`Endpoint de salud: http://localhost:${PORT}/health`);
      console.log(`Estado del bot: http://localhost:${PORT}/bot/status`);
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
startBot();
