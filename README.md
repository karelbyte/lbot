# LBot - Bot de WhatsApp con Gemini AI y SQL Server

Un bot inteligente de WhatsApp que utiliza Google Gemini AI para responder consultas y se conecta a una base de datos SQL Server para manejar productos y cotizaciones.

## 🚀 Características

- **Bot de WhatsApp**: Conecta usando la librería Baileys
- **Inteligencia Artificial**: Integración con Google Gemini AI
- **Base de Datos**: SQL Server para productos y cotizaciones
- **Sistema de Cotizaciones**: Proceso completo de creación de cotizaciones
- **API REST**: Endpoints para monitoreo y control del bot
- **Manejo de Sesiones**: Sistema de estados para guiar al usuario

## 📋 Requisitos Previos

- Node.js 16+ 
- SQL Server 2016+
- Cuenta de Google Cloud con API de Gemini habilitada
- Número de WhatsApp para el bot

## 🛠️ Instalación

### 1. Clonar el repositorio
```bash
git clone <tu-repositorio>
cd lbot
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Copia el archivo `env.example` a `.env` y configura:

```bash
cp env.example .env
```

Edita `.env` con tus credenciales:
```env
# Configuración de Gemini AI
GEMINI_API_KEY=tu_api_key_de_gemini_aqui

# Configuración de SQL Server
DB_HOST=localhost
DB_PORT=53100
DB_NAME=MyBusiness20
DB_USER=sa
DB_PASSWORD=12345678
DB_ENCRYPT=false
DB_TRUST_CERT=true

# Configuración del Bot
BOT_NAME=LBot
BOT_DESCRIPTION=Bot de cotizaciones con Gemini AI

# Puerto del servidor web
PORT=3000
```

### 4. Configurar base de datos
```bash
# Conectar a tu instancia MYBUSINESSPOS
sqlcmd -S localhost,53100 -U sa -P 12345678 -d MyBusiness20

# Para SQL Server Express
sqlcmd -S localhost\\SQLEXPRESS -U sa -P tu_contraseña -d tu_base_de_datos

# Para SQL Server Developer/Enterprise
sqlcmd -S localhost -U sa -P tu_contraseña -d tu_base_de_datos

# La tabla prods debe existir con la estructura especificada
# [dbo].[prods] con campos: ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1-10, EXISTENCIA, etc.
```

### 5. Iniciar el bot
```bash
npm start
```

## 🔧 Uso

### Comandos del Bot

- **`hola`** - Saludo inicial y menú principal
- **`productos`** - Ver catálogo completo de productos
- **`cotizar`** - Iniciar proceso de cotización
- **`ayuda`** - Mostrar comandos disponibles

### Proceso de Cotización

1. Escribe `cotizar`
2. Proporciona tu nombre completo
3. Ingresa tu correo electrónico
4. Busca productos escribiendo su nombre
5. Selecciona productos por número
6. Especifica cantidades
7. Finaliza la cotización

### API Endpoints

- `GET /health` - Estado general del sistema
- `GET /bot/status` - Estado del bot de WhatsApp
- `GET /qr` - Código QR para conectar WhatsApp
- `POST /bot/send` - Enviar mensaje manual
- `POST /bot/restart` - Reiniciar el bot

## 📁 Estructura del Proyecto

```
lbot/
├── src/
│   ├── config/
│   │   ├── database.js      # Configuración SQL Server
│   │   └── gemini.js        # Configuración Gemini AI
│   ├── services/
│   │   ├── productService.js # Servicios de productos
│   │   └── quoteService.js   # Servicios de cotizaciones
│   ├── handlers/
│   │   └── messageHandler.js # Manejador de mensajes
│   ├── bot/
│   │   └── whatsappBot.js   # Bot principal de WhatsApp
│   └── index.js             # Punto de entrada
├── database/
│   └── prods_structure.sql  # Estructura de la tabla prods
├── auth/                    # Archivos de autenticación (se crea automáticamente)
├── package.json
├── env.example
└── README.md
```

## 🔐 Configuración de Gemini AI

1. Ve a [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Crea una nueva API key
3. Copia la key en tu archivo `.env`

## 🗄️ Configuración de SQL Server

### SQL Server MYBUSINESSPOS (Tu instancia actual)
1. Tu instancia MYBUSINESSPOS ya está ejecutándose
2. La base de datos MyBusiness20 ya existe
3. Asegúrate de que la tabla `[dbo].[prods]` exista con la estructura correcta
4. Configura las credenciales en `.env`:
   ```env
   DB_HOST=localhost
   DB_PORT=53100
   DB_NAME=MyBusiness20
   DB_USER=sa
   DB_PASSWORD=12345678
   ```

### SQL Server Developer/Enterprise
1. Instala SQL Server en tu sistema
2. Crea una nueva base de datos
3. Asegúrate de que la tabla `[dbo].[prods]` exista con la estructura correcta
4. Configura las credenciales en `.env`:
   ```env
   DB_HOST=localhost
   DB_PORT=1433
   DB_NAME=tu_base_de_datos
   DB_USER=sa
   DB_PASSWORD=tu_contraseña
   ```

## 📱 Conectar WhatsApp

1. Ejecuta `npm start`
2. Abre tu navegador y ve a `http://localhost:3000/qr`
3. Escanea el código QR que aparece en la página web
4. El bot se conectará automáticamente

## 🚨 Solución de Problemas

### Bot no se conecta
- Verifica que las credenciales de Gemini sean correctas
- Asegúrate de que SQL Server esté funcionando
- Revisa los logs de error en la consola

### Error de base de datos
- Verifica la conexión a SQL Server
- Asegúrate de que la tabla `prods` exista y tenga la estructura correcta
- Revisa las credenciales en `.env`

### Mensajes no se envían
- Verifica que el bot esté conectado a WhatsApp
- Revisa el estado en `/bot/status`
- Intenta reiniciar con `/bot/restart`

## 📝 Logs

El bot genera logs detallados en la consola:
- Conexión a WhatsApp
- Mensajes recibidos y enviados
- Errores de base de datos
- Estado de la aplicación

## 🔄 Mantenimiento

- **Reiniciar bot**: `POST /bot/restart`
- **Ver estado**: `GET /bot/status`
- **Monitoreo**: `GET /health`

## 📞 Soporte

Para soporte técnico o preguntas:
- Revisa los logs de error
- Verifica la configuración
- Consulta la documentación de las librerías utilizadas

## 📄 Licencia

MIT License - Ver archivo LICENSE para más detalles.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

---

**Nota**: Este bot está diseñado para uso comercial y personal. Asegúrate de cumplir con los términos de servicio de WhatsApp y Google Gemini AI.
