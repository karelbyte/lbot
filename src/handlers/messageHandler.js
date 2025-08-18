const { generateResponse } = require("../config/gemini");
const { generatePrompt } = require("../config/prompt");
const productService = require("../services/productService");
const quoteService = require("../services/quoteService");
const PDFService = require("../services/pdfService");
const clientService = require("../services/clientService"); // Added clientService import

class MessageHandler {
  constructor() {
    this.userSessions = new Map();
    this.pdfService = new PDFService(); // Instanciar el servicio PDF
  }

  async handleMessage(message, sender) {
    try {
      const session = this.getUserSession(sender);
      const messageText = message.toLowerCase().trim();

      // Comando universal para volver al menú principal
      if (messageText === "menu" || messageText === "inicio" || messageText === "volver") {
        session.state = "idle";
        session.customerData = {};
        session.selectedProducts = [];
        session.currentProduct = null;
        session.searchResults = null;
        session.isFirstInteraction = false; // Ya no es la primera interacción
        return this.handleGreeting(sender);
      }

      // Solo procesar comandos principales cuando el estado sea "idle"
      if (session.state === "idle") {
        if (
          messageText === "hola" ||
          messageText === "buenos dias" ||
          messageText === "buenas"
        ) {
          session.isFirstInteraction = false; // Ya no es la primera interacción
          return await this.handlePersonalizedGreeting(sender);
        }

        if (messageText === "productos" || messageText === "catalogo" || messageText === "1" || 
            messageText.includes("ver productos") || messageText.includes("productos disponibles")) {
          session.isFirstInteraction = false; // Ya no es la primera interacción
          return await this.handleProductsRequest(sender);
        }

        if (messageText === "cotizar" || messageText === "cotizacion" || messageText === "2") {
          session.isFirstInteraction = false; // Ya no es la primera interacción
          return this.handleQuoteRequest(sender);
        }

        if (messageText === "ayuda" || messageText === "comandos" || messageText === "3") {
          session.isFirstInteraction = false; // Ya no es la primera interacción
          return this.handleHelp(sender);
        }

        // Si es la primera interacción y no es un comando reconocido, mostrar bienvenida
        if (session.isFirstInteraction) {
          session.isFirstInteraction = false;
          return await this.handleFirstInteraction(message, sender);
        }
      }

      // Procesar estados específicos de la sesión
      if (session.state === "awaiting_product_search") {
        return await this.handleProductSearch(message, sender);
      }

      if (session.state === "awaiting_customer_name") {
        return this.handleCustomerName(message, sender);
      }

      if (session.state === "awaiting_customer_email") {
        return this.handleCustomerEmail(message, sender);
      }

      if (session.state === "awaiting_product_selection") {
        return await this.handleProductSelection(message, sender);
      }

      if (session.state === "awaiting_quantity") {
        return await this.handleQuantityInput(message, sender);
      }

      if (session.state === "awaiting_more_products") {
        return await this.handleMoreProducts(message, sender);
      }

      // Si no estamos en ningún estado específico y no es un comando principal, usar consulta general
      return await this.handleGeneralQuery(message, sender);
    } catch (error) {
      console.error("Error handling message:", error);
      return "Lo siento, ocurrió un error. Por favor, intenta de nuevo.";
    }
  }

  getUserSession(sender) {
    if (!this.userSessions.has(sender)) {
      this.userSessions.set(sender, {
        state: "idle",
        customerData: {},
        selectedProducts: [],
        currentProduct: null,
        isFirstInteraction: true, // Nueva bandera para detectar primera interacción
        searchResults: null,
      });
    }
    return this.userSessions.get(sender);
  }

  handleGreeting(sender) {
    const session = this.getUserSession(sender);
    session.state = "idle";
    session.isFirstInteraction = false; // Ya no es la primera interacción

    return `¡Hola! Soy LBot, tu asistente virtual para cotizaciones. 

Puedo ayudarte con:
• *1* - Ver productos disponibles
• *2* - Crear cotizaciones personalizadas
• *3* - Ver todos los comandos
• Buscar productos específicos

¿En qué puedo ayudarte hoy? Escribe "ayuda" o el número del comando.`;
  }

  async handlePersonalizedGreeting(sender) {
    try {
      const session = this.getUserSession(sender);
      session.state = "idle";
      session.isFirstInteraction = false;

      // Extraer el teléfono del sender de WhatsApp
      let senderPhone = null;
      if (sender && sender.includes('@s.whatsapp.net')) {
        senderPhone = sender.replace('@s.whatsapp.net', '');
        // Si empieza con 52 (México), quitar el código de país para búsqueda
        if (senderPhone.startsWith('52')) {
          senderPhone = senderPhone.substring(2);
        }
      }

      // Buscar si el cliente ya existe en la BD
      let clientName = null;
      if (senderPhone) {
        try {
          const client = await clientService.getClientByPhone(senderPhone);
          if (client && client.NOMBRE) {
            clientName = client.NOMBRE;
            console.log('👤 Cliente existente encontrado:', clientName);
          }
        } catch (error) {
          console.error('Error buscando cliente por teléfono:', error);
        }
      }

      // Generar saludo personalizado o genérico
      let response;
      if (clientName) {
        response = `¡Hola *${clientName}*! 👋\n\n`;
        response += `¡Qué gusto verte de nuevo! Soy LBot, tu asistente virtual para cotizaciones.\n\n`;
        response += `¿En qué puedo ayudarte hoy?`;
      } else {
        response = `¡Hola! Soy LBot, tu asistente virtual para cotizaciones. 👋\n\n`;
        response += `¿En qué puedo ayudarte hoy?`;
      }

      response += `\n\nPuedo ayudarte con:`;
      response += `\n• *1* - Ver productos disponibles`;
      response += `\n• *2* - Crear cotizaciones personalizadas`;
      response += `\n• *3* - Ver todos los comandos`;
      response += `\n• Buscar productos específicos`;

      return response;
    } catch (error) {
      console.error('Error en saludo personalizado:', error);
      // Fallback al saludo genérico
      return this.handleGreeting(sender);
    }
  }

  async handleProductsRequest(sender) {
    try {
      const products = await productService.getAllProducts();

      if (products.length === 0) {
        return "No hay productos disponibles en este momento.";
      }

      // Filtrar productos con precio 0 o nulo
      const validProducts = products.filter(product => 
        product.PRECIO1 && 
        product.PRECIO1 > 0 && 
        product.PRECIO1 !== null && 
        product.PRECIO1 !== undefined
      );

      if (validProducts.length === 0) {
        return "No hay productos con precios válidos disponibles en este momento.";
      }

      let response = "📋 *Catálogo de Productos:*\n\n";
      validProducts.forEach((product, index) => {
        response += `${index + 1}. *${product.DESCRIP}*\n`;
        response += `   Precio: $${product.PRECIO1}\n\n`;
      });

      response +=
        'Para buscar un producto específico, escribe "buscar [nombre del producto]"';
      return response;
    } catch (error) {
      console.error("Error fetching products:", error);
      return "Error al obtener los productos. Por favor, intenta de nuevo.";
    }
  }

  async handleQuoteRequest(sender) {
    try {
      const session = this.getUserSession(sender);
      
      // Extraer el teléfono del sender de WhatsApp
      let senderPhone = null;
      if (sender && sender.includes('@s.whatsapp.net')) {
        senderPhone = sender.replace('@s.whatsapp.net', '');
        // Si empieza con 52 (México), quitar el código de país para búsqueda
        if (senderPhone.startsWith('52')) {
          senderPhone = senderPhone.substring(2);
        }
      }

      // Buscar si el cliente ya existe en la BD
      let existingClient = null;
      if (senderPhone) {
        try {
          existingClient = await clientService.getClientByPhone(senderPhone);
          if (existingClient) {
            console.log('👤 Cliente existente encontrado para cotización:', existingClient.NOMBRE);
          }
        } catch (error) {
          console.error('Error buscando cliente por teléfono:', error);
        }
      }

      if (existingClient) {
        // Cliente existente - usar datos de la BD
        session.customerData = {
          name: existingClient.NOMBRE,
          email: existingClient.CORREO || '',
          phone: existingClient.TELEFONO || senderPhone
        };
        
        // Ir directo a selección de productos
        session.state = "awaiting_product_search";
        
        let response = `¡Perfecto *${existingClient.NOMBRE}*! 👋\n\n`;
        response += `Veo que ya tienes una cuenta con nosotros. Vamos a crear tu cotización.\n\n`;
        response += `*Tus datos:*\n`;
        response += `• Nombre: ${existingClient.NOMBRE}\n`;
        if (existingClient.CORREO) {
          response += `• Email: ${existingClient.CORREO}\n`;
        }
        response += `• Teléfono: ${existingClient.TELEFONO || senderPhone}\n\n`;
        response += `Ahora vamos a seleccionar los productos para tu cotización.\n\n`;
        response += `Escribe "productos" para ver el catálogo completo, o busca un producto específico escribiendo su nombre:`;
        
        return response;
      } else {
        // Cliente nuevo - pedir datos
        session.state = "awaiting_customer_name";
        session.customerData = {};
        
        return "Perfecto, vamos a crear tu cotización. Primero necesito algunos datos:\n\n¿Cuál es tu nombre completo?";
      }
    } catch (error) {
      console.error('Error en handleQuoteRequest:', error);
      // Fallback al flujo original
      const session = this.getUserSession(sender);
      session.state = "awaiting_customer_name";
      session.customerData = {};
      return "Perfecto, vamos a crear tu cotización. Primero necesito algunos datos:\n\n¿Cuál es tu nombre completo?";
    }
  }

  handleCustomerName(message, sender) {
    const session = this.getUserSession(sender);
    session.customerData.name = message;
    session.state = "awaiting_customer_email";

    return `Gracias ${message}. Ahora necesito tu correo electrónico:`;
  }

  handleCustomerEmail(message, sender) {
    const session = this.getUserSession(sender);
    session.customerData.email = message;
    session.state = "awaiting_product_search";

    return `Excelente. Ahora vamos a seleccionar los productos para tu cotización.\n\nEscribe "productos" para ver el catálogo completo, o busca un producto específico escribiendo su nombre:`;
  }

  async handleProductSearch(message, sender) {
    try {
      const products = await productService.searchProducts(message);

      if (products.length === 0) {
        return 'No encontré productos que coincidan con tu búsqueda. Intenta con otro término o escribe "productos" para ver todo el catálogo.';
      }

      // Filtrar productos con precio 0 o nulo
      const validProducts = products.filter(product => 
        product.PRECIO1 && 
        product.PRECIO1 > 0 && 
        product.PRECIO1 !== null && 
        product.PRECIO1 !== undefined
      );

      if (validProducts.length === 0) {
        return 'Encontré productos que coinciden con tu búsqueda, pero ninguno tiene un precio válido. Intenta con otro término o escribe "productos" para ver todo el catálogo.';
      }

      let response = `🔍 *Resultados de búsqueda para "${message}":*\n\n`;
      validProducts.forEach((product, index) => {
        response += `${index + 1}. *${product.DESCRIP}*\n`;
        response += `   Precio: $${product.PRECIO1}\n\n`;
      });

      response +=
        "Escribe el número del producto que deseas agregar a tu cotización:";

      const session = this.getUserSession(sender);
      session.state = "awaiting_product_selection";
      session.searchResults = validProducts; // Usar productos filtrados

      return response;
    } catch (error) {
      console.error("Error searching products:", error);
      return "Error al buscar productos. Por favor, intenta de nuevo.";
    }
  }

  async handleProductSelection(message, sender) {
    const session = this.getUserSession(sender);
    const productIndex = parseInt(message) - 1;

    if (
      isNaN(productIndex) ||
      productIndex < 0 ||
      productIndex >= session.searchResults.length
    ) {
      return `Por favor, escribe un número válido del producto (1-${session.searchResults.length}).\n\nSi quieres volver al menú principal, escribe "menu" o "inicio".`;
    }

    const selectedProduct = session.searchResults[productIndex];
    session.currentProduct = selectedProduct;
    session.state = "awaiting_quantity";

    return `Has seleccionado: *${selectedProduct.DESCRIP}*\nPrecio: $${selectedProduct.PRECIO1}\n\n¿Cuántas unidades deseas?`;
  }

  async handleQuantityInput(message, sender) {
    const session = this.getUserSession(sender);
    const quantity = parseInt(message);

    if (isNaN(quantity) || quantity <= 0) {
      return "Por favor, escribe una cantidad válida (número mayor a 0).";
    }

    const product = session.currentProduct;
         const totalPrice = product.PRECIO1 * quantity;

     session.selectedProducts.push({
       articulo: product.ARTICULO,
       descrip: product.DESCRIP,
       price: product.PRECIO1,
       quantity: quantity,
       totalPrice: totalPrice,
     });

    session.state = "awaiting_more_products";

         let response = `✅ Agregado a tu cotización:\n`;
     response += `*${product.DESCRIP}* x${quantity} = $${totalPrice}\n\n`;

    const totalAmount = session.selectedProducts.reduce(
      (sum, p) => sum + p.totalPrice,
      0
    );
    response += `*Total actual: $${totalAmount}*\n\n`;

    response += "¿Deseas agregar más productos? Escribe:\n";
    response += '• "sí" o "más" para continuar\n';
    response += '• "finalizar" para crear la cotización\n';
    response += '• "ver" para revisar tu cotización actual';

    return response;
  }

  async handleMoreProducts(message, sender) {
    const session = this.getUserSession(sender);
    const messageText = message.toLowerCase();

    if (messageText === "ver" || messageText === "revisar") {
      return this.showCurrentQuote(sender);
    }

    if (
      messageText === "finalizar" ||
      messageText === "terminar" ||
      messageText === "listo"
    ) {
      return await this.finalizeQuote(sender);
    }

    if (
      messageText === "sí" ||
      messageText === "si" ||
      messageText === "más" ||
      messageText === "mas"
    ) {
      session.state = "awaiting_product_search";
      return "Perfecto, busca otro producto escribiendo su nombre:";
    }

    return 'Por favor, escribe "sí" para agregar más productos, "ver" para revisar tu cotización, o "finalizar" para terminar.';
  }

  showCurrentQuote(sender) {
    const session = this.getUserSession(sender);

    if (session.selectedProducts.length === 0) {
      return "Tu cotización está vacía.";
    }

    let response = "📋 *Tu Cotización Actual:*\n\n";
         session.selectedProducts.forEach((product, index) => {
       response += `${index + 1}. *${product.descrip}*\n`;
       response += `   Cantidad: ${product.quantity}\n`;
       response += `   Precio unitario: $${product.price}\n`;
       response += `   Subtotal: $${product.totalPrice}\n\n`;
     });

    const totalAmount = session.selectedProducts.reduce(
      (sum, p) => sum + p.totalPrice,
      0
    );
    response += `💰 *Total: $${totalAmount}*\n\n`;

    response +=
      'Escribe "finalizar" para crear la cotización o "más" para agregar más productos.';

    return response;
  }

  async finalizeQuote(sender) {
    try {
      const session = this.getUserSession(sender);

      if (session.selectedProducts.length === 0) {
        return "No puedes crear una cotización sin productos.";
      }

      const totalAmount = session.selectedProducts.reduce(
        (sum, p) => sum + p.totalPrice,
        0
      );

      // Extraer el teléfono del sender de WhatsApp
      // El formato del sender es: 52XXXXXXXXXX@s.whatsapp.net
      let senderPhone = null;
      if (sender && sender.includes('@s.whatsapp.net')) {
        senderPhone = sender.replace('@s.whatsapp.net', '');
        // Si empieza con 52 (México), quitar el código de país para búsqueda
        if (senderPhone.startsWith('52')) {
          senderPhone = senderPhone.substring(2);
        }
      }

      // Crear la cotización
      let quoteResult;
      try {
        quoteResult = await quoteService.createQuote(
          session.customerData,
          session.selectedProducts,
          totalAmount,
          senderPhone
        );
        console.log('✅ Cotización creada exitosamente');
      } catch (quoteError) {
        console.error('❌ Error creando cotización:', quoteError);
        return {
          message: "Error al crear la cotización en la base de datos. Por favor, intenta de nuevo.",
          pdfFile: null
        };
      }

      // Generar PDF
      let pdfInfo = null;
      try {
        const quoteData = {
          customerData: session.customerData,
          selectedProducts: session.selectedProducts,
          totalAmount: totalAmount,
          senderPhone: senderPhone
        };
        
        pdfInfo = await this.pdfService.generateQuotePDF(quoteData);
        console.log('✅ PDF generado:', pdfInfo.filename);
      } catch (pdfError) {
        console.error('⚠️ Error generando PDF:', pdfError);
        // Continuar sin PDF si hay error
      }

      let response = `🎉 *¡Cotización Creada Exitosamente!*\n\n`;
      response += `*Cliente:* ${session.customerData.name}\n`;
      response += `*Email:* ${session.customerData.email}\n`;
      response += `*Total:* $${totalAmount}\n\n`;

      response += "*Productos incluidos:*\n";
      session.selectedProducts.forEach((product, index) => {
        response += `${index + 1}. ${product.descrip} x${product.quantity} = $${
          product.totalPrice
        }\n`;
      });

      response += `\nTu cotización ha sido registrada. Te contactaremos pronto para confirmar los detalles.`;

      // Limpiar sesión
      session.state = "idle";
      session.customerData = {};
      session.selectedProducts = [];
      session.currentProduct = null;

      // Retornar respuesta con información del PDF
      return {
        message: response,
        pdfFile: pdfInfo ? {
          path: pdfInfo.filepath,
          filename: pdfInfo.filename
        } : null
      };

    } catch (error) {
      console.error("Error finalizing quote:", error);
      return {
        message: "Error al crear la cotización. Por favor, intenta de nuevo.",
        pdfFile: null
      };
    }
  }

  handleHelp(sender) {
    const session = this.getUserSession(sender);
    session.state = "idle";

    let response = `📚 *Comandos Disponibles:*\n\n`;
    response += `• *hola* - Saludo inicial\n`;
    response += `• *1* o *productos* - Ver catálogo completo\n`;
    response += `• *2* o *cotizar* - Crear nueva cotización\n`;
    response += `• *3* o *ayuda* - Mostrar esta ayuda\n`;
    response += `• *buscar [producto]* - Buscar producto específico\n`;
    response += `• *menu* o *inicio* - Volver al menú principal\n\n`;
    response += `*Proceso de Cotización:*\n`;
    response += `1. Escribe "cotizar"\n`;
    response += `2. *Si eres cliente nuevo:* Proporciona tu nombre y email\n`;
    response += `   *Si ya eres cliente:* ¡Vamos directo a productos! 🚀\n`;
    response += `3. Busca y selecciona productos\n`;
    response += `4. Especifica cantidades\n`;
    response += `5. Finaliza tu cotización\n\n`;
    response += `*Comandos de Navegación:*\n`;
    response += `• En cualquier momento puedes escribir "menu" para volver al inicio\n`;
    response += `• Los números (1, 2, 3) solo funcionan en el menú principal\n\n`;
    response += `*💡 Tip:* Si ya tienes una cuenta con nosotros, el bot te reconocerá automáticamente y no te pedirá datos repetidos.\n\n`;
    response += `¿En qué puedo ayudarte?`;

    return response;
  }

  async handleGeneralQuery(message, sender) {
    try {
      const prompt = generatePrompt(message);
      const response = await generateResponse(prompt);
      return response;
    } catch (error) {
      console.error("Error generating Gemini response:", error);
      return 'Lo siento, no pude procesar tu mensaje. ¿Podrías escribir "ayuda" para ver los comandos disponibles?';
    }
  }

  async handleFirstInteraction(message, sender) {
    try {
      // Extraer el teléfono del sender de WhatsApp
      let senderPhone = null;
      if (sender && sender.includes('@s.whatsapp.net')) {
        senderPhone = sender.replace('@s.whatsapp.net', '');
        // Si empieza con 52 (México), quitar el código de país para búsqueda
        if (senderPhone.startsWith('52')) {
          senderPhone = senderPhone.substring(2);
        }
      }

      // Buscar si el cliente ya existe en la BD
      let clientName = null;
      if (senderPhone) {
        try {
          const client = await clientService.getClientByPhone(senderPhone);
          if (client && client.NOMBRE) {
            clientName = client.NOMBRE;
            console.log('👤 Cliente existente encontrado en primera interacción:', clientName);
          }
        } catch (error) {
          console.error('Error buscando cliente por teléfono:', error);
        }
      }

      let response;
      if (clientName) {
        // Cliente existente - respuesta más directa y personalizada
        response = `¡Hola *${clientName}*! 👋\n\n`;
        response += `¿En qué puedo ayudarte hoy?\n\n`;
        response += `*Comandos disponibles:*\n`;
        response += `• *1* - Ver productos disponibles\n`;
        response += `• *2* - Crear cotizaciones personalizadas\n`;
        response += `• *3* - Ver todos los comandos\n\n`;
        response += `O puedes preguntarme cualquier cosa sobre nuestros productos y servicios.`;
      } else {
        // Cliente nuevo - bienvenida completa
        response = `👋 *¡Bienvenido a LBot!*\n\n`;
        response += `Veo que es tu primera vez aquí. Soy tu asistente virtual para cotizaciones de productos.\n\n`;
        response += `*¿Qué puedo hacer por ti?*\n`;
        response += `• *1* - Ver productos disponibles\n`;
        response += `• *2* - Crear cotizaciones personalizadas\n`;
        response += `• *3* - Ver todos los comandos\n`;
        response += `• O puedes preguntarme cualquier cosa sobre nuestros productos y servicios\n\n`;
        response += `*Tu consulta:* "${message}"\n\n`;
        response += `Primero déjame responderte, y luego puedes usar los comandos del menú:`;
      }

      // Solo procesar con Gemini si es cliente nuevo o si la consulta es específica
      if (!clientName || message.toLowerCase().includes('precio') || message.toLowerCase().includes('producto') || 
          message.toLowerCase().includes('envio') || message.toLowerCase().includes('horario') || 
          message.toLowerCase().includes('informacion') || message.toLowerCase().includes('ayuda')) {
        
        try {
          // Procesar la consulta original con Gemini
          const geminiResponse = await this.handleGeneralQuery(message, sender);
          return response + "\n\n" + geminiResponse;
        } catch (error) {
          console.error('Error en primera interacción:', error);
          return response + "\n\n" + "Lo siento, tuve un problema procesando tu consulta. ¿Podrías usar uno de los comandos del menú?";
        }
      } else {
        // Cliente existente con consulta simple - solo mostrar menú
        return response;
      }
    } catch (error) {
      console.error('Error en primera interacción:', error);
      return "Lo siento, tuve un problema procesando tu consulta. ¿Podrías usar uno de los comandos del menú?";
    }
  }
}

module.exports = MessageHandler;
