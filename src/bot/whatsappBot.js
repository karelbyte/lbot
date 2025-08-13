const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const MessageHandler = require('../handlers/messageHandler');
const path = require('path');
const fs = require('fs');

class WhatsAppBot {
  constructor() {
    this.messageHandler = new MessageHandler();
    this.sock = null;
    this.authFolder = path.join(__dirname, '../../auth');
    this.ensureAuthFolder();
  }

  ensureAuthFolder() {
    if (!fs.existsSync(this.authFolder)) {
      fs.mkdirSync(this.authFolder, { recursive: true });
    }
  }

  async start() {
    try {
      const { state, saveCreds } = await useMultiFileAuthState(this.authFolder);
      
      this.sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: console
      });

      this.sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if (qr) {
          qrcode.generate(qr, { small: true });
          console.log('Escanea el código QR con WhatsApp para conectar el bot');
        }
        
        if (connection === 'close') {
          const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
          
          if (shouldReconnect) {
            console.log('Conexión cerrada, reconectando...');
            await this.start();
          } else {
            console.log('Conexión cerrada por logout del usuario');
          }
        } else if (connection === 'open') {
          console.log('Bot conectado exitosamente a WhatsApp');
        }
      });

      this.sock.ev.on('creds.update', saveCreds);

      this.sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        
        if (!msg.message) return;
        if (msg.key && msg.key.fromMe) return;

        const messageType = Object.keys(msg.message)[0];
        if (messageType !== 'conversation' && messageType !== 'extendedTextMessage') return;

        const messageContent = msg.message[messageType]?.text || msg.message.extendedTextMessage?.text;
        if (!messageContent) return;

        const sender = msg.key.remoteJid;
        if (!sender || sender.includes('@g.us')) return;

        try {
          const response = await this.messageHandler.handleMessage(messageContent, sender);
          
          if (response) {
            await this.sock.sendMessage(sender, { text: response });
          }
        } catch (error) {
          console.error('Error processing message:', error);
          await this.sock.sendMessage(sender, { 
            text: 'Lo siento, ocurrió un error procesando tu mensaje. Por favor, intenta de nuevo.' 
          });
        }
      });

      console.log('Bot de WhatsApp iniciado. Esperando conexión...');
      
    } catch (error) {
      console.error('Error starting WhatsApp bot:', error);
      process.exit(1);
    }
  }

  async stop() {
    if (this.sock) {
      await this.sock.logout();
      this.sock = null;
    }
    console.log('Bot de WhatsApp detenido');
  }

  isConnected() {
    return this.sock && this.sock.user;
  }

  async sendMessage(to, message) {
    if (!this.isConnected()) {
      throw new Error('Bot no está conectado');
    }
    
    try {
      await this.sock.sendMessage(to, { text: message });
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  }
}

module.exports = WhatsAppBot;
