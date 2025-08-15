# 📄 Funcionalidad de PDF para Cotizaciones

## 🎯 **Descripción**
LBot ahora puede generar y enviar PDFs de cotizaciones como archivos adjuntos en WhatsApp.

## 🛠️ **Componentes Implementados**

### **1. PDFService (`src/services/pdfService.js`)**
- ✅ Genera PDFs profesionales de cotizaciones
- ✅ Incluye datos del cliente, productos y totales
- ✅ Diseño limpio y organizado
- ✅ Manejo de archivos temporales

### **2. MessageHandler Modificado**
- ✅ Integra el servicio de PDF
- ✅ Genera PDF automáticamente al finalizar cotización
- ✅ Retorna respuesta con archivo PDF adjunto

### **3. WhatsApp Bot Modificado**
- ✅ Envía mensaje de texto + archivo PDF
- ✅ Maneja diferentes tipos MIME
- ✅ Limpieza automática de archivos temporales

## 📋 **Estructura del PDF**

```
┌─────────────────────────────────────┐
│           COTIZACIÓN                │
│                                     │
│ Fecha: 14/08/2025                  │
│                                     │
│ DATOS DEL CLIENTE                   │
│ • Nombre: Juan Pérez               │
│ • Email: juan@email.com            │
│ • Teléfono: 5551234567             │
│                                     │
│ PRODUCTOS COTIZADOS                 │
│ ┌─────┬─────────────┬─────┬───────┐ │
│ │ #   │ Producto    │ Cant│ Precio│ │
│ ├─────┼─────────────┼─────┼───────┤ │
│ │ 1   │ Laptop HP   │ 1   │ $15,999│ │
│ │ 2   │ Mouse Logi  │ 2   │ $299   │ │
│ └─────┴─────────────┴─────┴───────┘ │
│                                     │
│                    TOTAL: $16,597   │
│                                     │
│ Esta cotización es válida por      │
│ 30 días.                           │
└─────────────────────────────────────┘
```

## 🔄 **Flujo de Funcionamiento**

1. **Usuario finaliza cotización** → `finalizeQuote()`
2. **Se crea cotización en BD** → `quoteService.createQuote()`
3. **Se genera PDF** → `pdfService.generateQuotePDF()`
4. **Se envía mensaje + PDF** → `whatsappBot.sendFile()`
5. **Se limpia archivo temporal** → `cleanupTempFile()`

## 📁 **Archivos y Directorios**

```
src/
├── services/
│   ├── pdfService.js          # Servicio de generación de PDFs
│   ├── quoteService.js        # Servicio de cotizaciones
│   └── ...
├── bot/
│   └── whatsappBot.js         # Bot modificado para PDFs
├── handlers/
│   └── messageHandler.js       # Handler modificado para PDFs
└── temp/                       # Directorio temporal para PDFs
    └── .gitignore             # No se suben archivos temporales
```

## 🚀 **Uso**

### **Para el Usuario:**
1. Crear cotización normalmente
2. Al finalizar, recibirá:
   - ✅ Mensaje de confirmación
   - 📎 PDF adjunto con la cotización

### **Para el Desarrollador:**
```javascript
// Generar PDF
const pdfInfo = await pdfService.generateQuotePDF(quoteData);

// Enviar mensaje + PDF
await this.sendMessage(sender, response.message);
await this.sendFile(sender, pdfInfo.filepath, pdfInfo.filename);
```

## ⚙️ **Configuración**

### **Dependencias:**
```bash
npm install pdfkit
```

### **Variables de Entorno:**
```env
# No se requieren variables adicionales
```

## 🧹 **Limpieza Automática**

- **Archivos temporales** se eliminan automáticamente después de 1 minuto
- **Directorio `src/temp/`** se crea automáticamente si no existe
- **Manejo de errores** robusto para evitar archivos huérfanos

## 🎨 **Personalización del PDF**

### **Modificar Estilos:**
```javascript
// En pdfService.js
doc.fontSize(24)           // Tamaño de fuente
   .font('Helvetica-Bold') // Tipo de fuente
   .text('COTIZACIÓN');    // Contenido
```

### **Añadir Logo:**
```javascript
// Añadir imagen de logo
doc.image('path/to/logo.png', 50, 50, { width: 100 });
```

### **Cambiar Colores:**
```javascript
// Cambiar color de texto
doc.fillColor('blue').text('Texto azul');
```

## 🐛 **Solución de Problemas**

### **Error: "Cannot find module 'pdfkit'"**
```bash
npm install pdfkit
```

### **Error: "Permission denied" en directorio temp**
```bash
# Verificar permisos del directorio
chmod 755 src/temp
```

### **PDF no se envía**
- Verificar que el archivo se genere correctamente
- Revisar logs del bot
- Verificar permisos de escritura en `src/temp/`

## 📱 **Compatibilidad WhatsApp**

- ✅ **WhatsApp Web** - PDFs se descargan correctamente
- ✅ **WhatsApp Mobile** - PDFs se abren en apps nativas
- ✅ **WhatsApp Business** - Compatible con todas las versiones

## 🔮 **Futuras Mejoras**

- [ ] **Plantillas personalizables** por empresa
- [ ] **Múltiples idiomas** en el PDF
- [ ] **Firma digital** en cotizaciones
- [ **Compresión de PDFs** para archivos más pequeños
- [ ] **Almacenamiento en la nube** en lugar de archivos temporales

---

**¡La funcionalidad de PDF está lista para usar! 🎉**
