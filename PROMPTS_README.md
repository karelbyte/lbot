# 📝 Sistema de Prompts para LBot

## 🎯 ¿Qué es?

El archivo `src/config/prompt.js` es un sistema centralizado que contiene **todo el contexto** que se envía a Gemini AI para que sepa exactamente cómo comportarse como tu bot de WhatsApp.

## 🏗️ Estructura del Sistema

### 1. **BUSINESS_CONTEXT** - Contexto del Negocio
```javascript
const BUSINESS_CONTEXT = {
  companyType: "tipo de tu empresa",
  products: ["producto 1", "producto 2"],
  process: ["paso 1", "paso 2"],
  services: ["servicio 1", "servicio 2"]
};
```

### 2. **RESPONSE_INSTRUCTIONS** - Cómo Responder
```javascript
const RESPONSE_INSTRUCTIONS = {
  language: "español",
  tone: "amigable y profesional",
  maxLength: "máximo 3 líneas",
  style: "conciso y útil",
  personality: "asistente virtual experto"
};
```

### 3. **QUERY_HANDLING** - Qué Hacer en Cada Consulta
```javascript
const QUERY_HANDLING = {
  products: {
    trigger: "pregunta sobre productos",
    action: "sugerir usar 'productos' o 'cotizar'"
  }
  // ... más tipos de consultas
};
```

### 4. **RESPONSE_LIMITS** - Límites y Restricciones
```javascript
const RESPONSE_LIMITS = {
  do: ["acción permitida 1", "acción permitida 2"],
  doNot: ["acción prohibida 1", "acción prohibida 2"]
};
```

## 🔧 Cómo Personalizar

### **Paso 1: Editar el Archivo**
Abre `src/config/prompt.js` y modifica las propiedades:

```javascript
// Cambia esto:
companyType: "empresa de tecnología especializada en ventas y cotizaciones"

// Por tu empresa:
companyType: "restaurante de comida italiana"
```

### **Paso 2: Modificar Productos**
```javascript
products: [
  "pizzas artesanales",
  "pastas frescas",
  "ensaladas gourmet",
  "postres caseros"
]
```

### **Paso 3: Ajustar el Proceso**
```javascript
process: [
  "El cliente hace su pedido",
  "Se confirma disponibilidad",
  "Se calcula tiempo de entrega",
  "Se procesa el pedido"
]
```

### **Paso 4: Personalizar Instrucciones**
```javascript
RESPONSE_INSTRUCTIONS = {
  language: "español",
  tone: "cálido y familiar", // Cambia el tono
  personality: "asistente gastronómico experto"
}
```

## 📱 Cómo se Usa en el Código

### **Uso Básico:**
```javascript
const { generatePrompt } = require('./config/prompt');

// En tu manejador de mensajes:
const prompt = generatePrompt(userMessage);
const response = await generateResponse(prompt);
```

### **Uso con Contexto Adicional:**
```javascript
const { generateContextualPrompt } = require('./config/prompt');

// Para clientes VIP:
const prompt = generateContextualPrompt(userMessage, "Cliente VIP con descuento del 15%");
```

## 🎨 Ejemplos de Personalización

### **Ejemplo 1: Restaurante**
```javascript
const BUSINESS_CONTEXT = {
  companyType: "restaurante de comida italiana",
  products: ["pizzas", "pastas", "ensaladas", "postres"],
  process: ["pedido", "confirmación", "preparación", "entrega"],
  services: ["delivery", "reservas", "eventos privados"]
};
```

### **Ejemplo 2: Tienda de Ropa**
```javascript
const BUSINESS_CONTEXT = {
  companyType: "boutique de moda femenina",
  products: ["vestidos", "blusas", "pantalones", "accesorios"],
  process: ["consulta", "medidas", "selección", "prueba"],
  services: ["asesoría de imagen", "alteraciones", "envío a domicilio"]
};
```

### **Ejemplo 3: Servicio de Limpieza**
```javascript
const BUSINESS_CONTEXT = {
  companyType: "empresa de servicios de limpieza",
  products: ["limpieza residencial", "limpieza comercial", "limpieza post-obra"],
  process: ["evaluación", "cotización", "programación", "ejecución"],
  services: ["limpieza regular", "limpieza profunda", "desinfección"]
};
```

## 🚀 Funciones Disponibles

### **generatePrompt(userMessage)**
Genera un prompt completo con el contexto del negocio.

### **generateContextualPrompt(userMessage, additionalContext)**
Genera un prompt con contexto adicional específico.

### **Importar Propiedades Específicas:**
```javascript
const { BUSINESS_CONTEXT, RESPONSE_INSTRUCTIONS } = require('./config/prompt');

// Usar directamente:
console.log(BUSINESS_CONTEXT.companyType);
```

## 📋 Checklist de Personalización

- [ ] Cambiar `companyType` por tu tipo de empresa
- [ ] Modificar `products` con tu catálogo
- [ ] Ajustar `process` con tu flujo de trabajo
- [ ] Personalizar `services` con tus servicios
- [ ] Modificar `tone` y `personality` según tu marca
- [ ] Ajustar `maxLength` según tus necesidades
- [ ] Revisar `do` y `doNot` según tus políticas
- [ ] Personalizar `QUERY_HANDLING` para tus consultas típicas

## 🔍 Dónde se Aplica

El contexto se envía a Gemini **automáticamente** cuando:

1. **No es un comando específico** (hola, productos, cotizar)
2. **No está en un estado de sesión** (esperando datos)
3. **Es una consulta general** que requiere respuesta inteligente

## 💡 Consejos de Uso

1. **Sé específico** en las descripciones
2. **Mantén consistencia** en el tono
3. **Actualiza regularmente** según cambios en tu negocio
4. **Prueba diferentes** configuraciones
5. **Documenta** cambios importantes

## 🆘 Solución de Problemas

### **Gemini no responde como esperas:**
- Revisa que las instrucciones sean claras
- Verifica que el contexto sea relevante
- Ajusta el tono y personalidad

### **Respuestas muy largas:**
- Reduce `maxLength`
- Simplifica las instrucciones
- Usa `RESPONSE_LIMITS.do` más específicos

### **Contexto no se aplica:**
- Verifica que el archivo se esté importando
- Revisa la consola por errores
- Confirma que `generatePrompt` se esté llamando

---

**¡Con este sistema, tienes control total sobre cómo se comporta tu bot!** 🎉
