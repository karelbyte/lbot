# 👋 Saludos Personalizados para Clientes Recurrentes

## 🎯 **Descripción**
LBot ahora reconoce automáticamente a clientes recurrentes y les da saludos personalizados basados en su información almacenada en la base de datos.

## 🧠 **Lógica de Reconocimiento**

### **1. 🔍 Búsqueda Automática:**
- **Extrae teléfono** del sender de WhatsApp
- **Busca en BD** por número de teléfono
- **Reconoce cliente** si ya existe

### **2. 📱 Formato del Sender:**
```
Original: 52XXXXXXXXXX@s.whatsapp.net
Extraído: XXXXXXXXXX (sin código de país)
```

### **3. 🗄️ Búsqueda en Base de Datos:**
```sql
SELECT CLIENTE, NOMBRE, TELEFONO, CORREO, CIUDAD, ESTADO, SALDO, CREDITO, DIAS
FROM [dbo].[clients] 
WHERE TELEFONO = @phone OR TELEFONO = @phoneWith52
ORDER BY NOMBRE
```

## 🎭 **Tipos de Saludos**

### **🆕 Cliente Nuevo (Primera Interacción):**
```
👋 ¡Bienvenido a LBot!

Veo que es tu primera vez aquí. Soy tu asistente virtual para cotizaciones de productos.

¿Qué puedo hacer por ti?
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• O puedes preguntarme cualquier cosa sobre nuestros productos y servicios

Tu consulta: "¿Cuál es tu horario?"

Primero déjame responderte, y luego puedes usar los comandos del menú:

[Respuesta de Gemini]
```

### **👤 Cliente Existente (Escribe "hola"):**
```
¡Hola Juan Pérez! 👋

¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.

¿En qué puedo ayudarte hoy?

Puedo ayudarte con:
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• Buscar productos específicos
```

### **👤 Cliente Existente (Primera Interacción):**
```
👋 ¡Hola Juan Pérez!

¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.

¿Qué puedo hacer por ti?
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• O puedes preguntarme cualquier cosa sobre nuestros productos y servicios

Tu consulta: "¿Cuál es tu horario?"

Primero déjame responderte, y luego puedes usar los comandos del menú:

[Respuesta de Gemini]
```

## 🔄 **Flujo de Funcionamiento**

### **Escenario 1: Cliente Escribe "hola"**
1. **Usuario escribe:** "hola"
2. **Bot extrae:** Teléfono del sender
3. **Bot busca:** En BD por teléfono
4. **Si existe:** Saludo personalizado con nombre
5. **Si no existe:** Saludo genérico

### **Escenario 2: Cliente Escribe Cualquier Cosa (Primera Interacción)**
1. **Usuario escribe:** "¿Cuál es tu horario?"
2. **Bot extrae:** Teléfono del sender
3. **Bot busca:** En BD por teléfono
4. **Si existe:** Bienvenida personalizada + respuesta Gemini
5. **Si no existe:** Bienvenida genérica + respuesta Gemini

## 🛠️ **Componentes Implementados**

### **1. `clientService.getClientByPhone(phone)`**
- ✅ Busca cliente por número de teléfono
- ✅ Maneja códigos de país (52 para México)
- ✅ Retorna datos del cliente o null

### **2. `handlePersonalizedGreeting(sender)`**
- ✅ Saludo personalizado para comandos "hola", "buenos días", etc.
- ✅ Busca cliente en BD
- ✅ Genera respuesta personalizada o genérica

### **3. `handleFirstInteraction(message, sender)`**
- ✅ Bienvenida personalizada para primera interacción
- ✅ Busca cliente en BD
- ✅ Diferencia entre cliente nuevo y existente

## 📊 **Ejemplos de Uso**

### **Cliente Juan Pérez (5551234567) - Ya en BD:**

#### **Escribe "hola":**
```
¡Hola Juan Pérez! 👋

¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.

¿En qué puedo ayudarte hoy?

Puedo ayudarte con:
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• Buscar productos específicos
```

#### **Escribe "¿Tienen envíos?":**
```
👋 ¡Hola Juan Pérez!

¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.

¿Qué puedo hacer por ti?
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• O puedes preguntarme cualquier cosa sobre nuestros productos y servicios

Tu consulta: "¿Tienen envíos?"

Primero déjame responderte, y luego puedes usar los comandos del menú:

[Respuesta de Gemini sobre envíos]
```

### **Cliente Nuevo (5559998888) - No en BD:**

#### **Escribe "hola":**
```
¡Hola! Soy LBot, tu asistente virtual para cotizaciones. 👋

¿En qué puedo ayudarte hoy?

Puedo ayudarte con:
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• Buscar productos específicos
```

#### **Escribe "¿Cuál es el precio?":**
```
👋 ¡Bienvenido a LBot!

Veo que es tu primera vez aquí. Soy tu asistente virtual para cotizaciones de productos.

¿Qué puedo hacer por ti?
• 1 - Ver productos disponibles
• 2 - Crear cotizaciones personalizadas
• 3 - Ver todos los comandos
• O puedes preguntarme cualquier cosa sobre nuestros productos y servicios

Tu consulta: "¿Cuál es el precio?"

Primero déjame responderte, y luego puedes usar los comandos del menú:

[Respuesta de Gemini sobre precios]
```

## 🔧 **Configuración y Personalización**

### **Modificar Saludos:**
```javascript
// En handlePersonalizedGreeting
if (clientName) {
  response = `¡Hola *${clientName}*! 👋\n\n`;
  response += `¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.\n\n`;
  // Personalizar más aquí...
}
```

### **Añadir Más Información:**
```javascript
// Mostrar última cotización, saldo, etc.
if (client && client.SALDO) {
  response += `\n💰 Tu saldo actual: $${client.SALDO}`;
}
```

### **Cambiar Formato de Búsqueda:**
```javascript
// En getClientByPhone, modificar la consulta SQL
WHERE TELEFONO = @phone OR TELEFONO = @phoneWith52 OR TELEFONO LIKE '%' + @phone + '%'
```

## 🐛 **Solución de Problemas**

### **Cliente no es reconocido:**
1. **Verificar teléfono en BD:** `SELECT * FROM clients WHERE TELEFONO LIKE '%5551234567%'`
2. **Verificar formato del sender:** Logs del bot
3. **Verificar función getClientByPhone:** Pruebas unitarias

### **Error en búsqueda:**
```javascript
try {
  const client = await clientService.getClientByPhone(senderPhone);
  console.log('Cliente encontrado:', client);
} catch (error) {
  console.error('Error buscando cliente:', error);
}
```

### **Logs de Debug:**
```javascript
console.log('👤 Cliente existente encontrado:', clientName);
console.log('📱 Teléfono extraído:', senderPhone);
console.log('🔍 Búsqueda en BD:', client);
```

## 🎨 **Ventajas de la Implementación**

- ✅ **Experiencia personalizada** para clientes recurrentes
- ✅ **Reconocimiento automático** por número de teléfono
- ✅ **Saludos diferentes** según el contexto
- ✅ **Fallback robusto** si hay errores
- ✅ **Logs detallados** para debugging
- ✅ **Fácil personalización** de mensajes

## 🔮 **Futuras Mejoras**

- [ ] **Historial de interacciones** por cliente
- [ ] **Preferencias personalizadas** por cliente
- [ ] **Recordatorios** de cotizaciones anteriores
- [ ] **Ofertas personalizadas** basadas en historial
- [ ] **Múltiples idiomas** en saludos
- [ ] **Horarios de atención** personalizados

---

**¡Los saludos personalizados están listos para usar! 🎉**

Ahora LBot reconoce automáticamente a sus clientes y les da una experiencia más cálida y personalizada.
