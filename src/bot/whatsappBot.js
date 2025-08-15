const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const MessageHandler = require('../handlers/messageHandler');
const path = require('path');
const fs = require('fs');

class WhatsAppBot {
  constructor() {
    this.messageHandler = new MessageHandler();
    this.sock = null;
    this.authFolder = path.join(__dirname, '../../auth');
    this.qrCode = null;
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
        auth: state
      });

      this.sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if (qr) {
          this.qrCode = qr;
          console.log('Código QR generado. Visita /qr para escanearlo');
        }
        
        if (connection === 'close') {
          console.log('🔌 Conexión cerrada. Razón:', lastDisconnect?.error?.output?.statusCode);
          
          const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
          
          if (shouldReconnect) {
            console.log('🔄 Reconectando en 5 segundos...');
            setTimeout(async () => {
              try {
                await this.start();
              } catch (error) {
                console.error('❌ Error en reconexión:', error);
              }
            }, 5000);
          } else {
            console.log('🚪 Conexión cerrada por logout del usuario');
          }
        } else if (connection === 'open') {
          console.log('✅ Bot conectado exitosamente a WhatsApp');
          console.log('🔗 Conexión establecida, escuchando mensajes...');
          console.log('👤 Usuario:', this.sock.user?.name || 'No disponible');
        }
      });

      this.sock.ev.on('creds.update', saveCreds);

      console.log('📝 Registrando evento messages.upsert...');
      this.sock.ev.on('messages.upsert', async (m) => {
        console.log('🔔 Evento messages.upsert disparado');
        console.log('📦 Datos del mensaje:', JSON.stringify(m, null, 2));
        
        const msg = m.messages[0];
        
        console.log('📨 Mensaje recibido:', {
          from: msg.key?.remoteJid,
          messageType: Object.keys(msg.message || {})[0],
          hasMessage: !!msg.message,
          fromMe: msg.key?.fromMe
        });
        
        if (!msg.message) {
          console.log('❌ No hay mensaje en el objeto');
          return;
        }
        
        if (msg.key && msg.key.fromMe) {
          console.log('❌ Mensaje del propio bot, ignorando');
          return;
        }

        const messageTypes = Object.keys(msg.message);
        console.log('🔍 Tipos de mensaje detectados:', messageTypes);
        
        let messageContent = null;
        
        // Buscar el contenido del mensaje en diferentes ubicaciones
        if (msg.message.conversation) {
          messageContent = msg.message.conversation;
        } else if (msg.message.extendedTextMessage?.text) {
          messageContent = msg.message.extendedTextMessage.text;
        } else if (msg.message.ephemeralMessage?.message?.extendedTextMessage?.text) {
          messageContent = msg.message.ephemeralMessage.message.extendedTextMessage.text;
        } else if (msg.message.messageContextInfo && msg.message.ephemeralMessage?.message?.extendedTextMessage?.text) {
          // Caso especial: messageContextInfo + ephemeralMessage
          messageContent = msg.message.ephemeralMessage.message.extendedTextMessage.text;
        }
        
        if (!messageContent) {
          console.log('❌ No se pudo extraer el contenido del mensaje');
          console.log('🔍 Estructura del mensaje:', JSON.stringify(msg.message, null, 2));
          return;
        }

        const sender = msg.key.remoteJid;
        if (!sender || sender.includes('@g.us')) {
          console.log('❌ Remitente no válido:', sender);
          return;
        }

        console.log('✅ Procesando mensaje:', {
          sender: sender,
          content: messageContent
        });

        try {
          const response = await this.messageHandler.handleMessage(messageContent, sender);
          
          if (response) {
            // Verificar si la respuesta incluye un archivo PDF
            if (response.pdfFile) {
              console.log('📤 Enviando mensaje de texto...');
              await this.sock.sendMessage(sender, { text: response.message });
              
              console.log('📎 Enviando PDF como archivo adjunto...');
              await this.sendFile(sender, response.pdfFile.path, response.pdfFile.filename);
              
              // Limpiar archivo temporal después de un tiempo
              setTimeout(() => {
                this.cleanupTempFile(response.pdfFile.path);
              }, 60000); // 1 minuto
              
              console.log('✅ Respuesta con PDF enviada exitosamente');
            } else if (typeof response === 'object' && response.message) {
              // Si es un objeto con mensaje pero sin PDF
              console.log('📤 Enviando respuesta de texto...');
              await this.sock.sendMessage(sender, { text: response.message });
              console.log('✅ Respuesta enviada exitosamente');
            } else {
              // Si es un string simple
              console.log('📤 Enviando respuesta de texto...');
              await this.sock.sendMessage(sender, { text: response });
              console.log('✅ Respuesta enviada exitosamente');
            }
          } else {
            console.log('❌ No se generó respuesta del messageHandler');
          }
        } catch (error) {
          console.error('❌ Error procesando mensaje:', error);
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

  getQRCode() {
    return this.qrCode;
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

  async sendFile(to, filePath, filename) {
    if (!this.isConnected()) {
      throw new Error('Bot no está conectado');
    }
    
    try {
      // Leer el archivo
      const fileBuffer = fs.readFileSync(filePath);
      
      // Determinar el tipo MIME basado en la extensión
      const mimeType = this.getMimeType(filename);
      
      // Enviar el archivo
      await this.sock.sendMessage(to, {
        document: fileBuffer,
        mimetype: mimeType,
        fileName: filename
      });
      
      return true;
    } catch (error) {
      console.error('Error sending file:', error);
      return false;
    }
  }

  getMimeType(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const mimeTypes = {
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'txt': 'text/plain',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }

  cleanupTempFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('🗑️ Archivo temporal eliminado:', filePath);
      }
    } catch (error) {
      console.error('Error limpiando archivo temporal:', error);
    }
  }
}

module.exports = WhatsAppBot;
