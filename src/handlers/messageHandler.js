const { generateResponse } = require("../config/gemini");
const { generatePrompt } = require("../config/prompt");
const productService = require("../services/productService");
const quoteService = require("../services/quoteService");

class MessageHandler {
  constructor() {
    this.userSessions = new Map();
  }

  async handleMessage(message, sender) {
    try {
      const session = this.getUserSession(sender);
      const messageText = message.toLowerCase().trim();

      if (
        messageText === "hola" ||
        messageText === "buenos dias" ||
        messageText === "buenas"
      ) {
        return this.handleGreeting(sender);
      }

      if (messageText === "productos" || messageText === "catalogo" || messageText === "1" || 
          messageText.includes("ver productos") || messageText.includes("productos disponibles")) {
        return await this.handleProductsRequest(sender);
      }

      if (messageText === "cotizar" || messageText === "cotizacion" || messageText === "2") {
        return this.handleQuoteRequest(sender);
      }

      if (messageText === "ayuda" || messageText === "comandos" || messageText === "3") {
        return this.handleHelp(sender);
      }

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
      });
    }
    return this.userSessions.get(sender);
  }

  handleGreeting(sender) {
    const session = this.getUserSession(sender);
    session.state = "idle";

    return `¡Hola! Soy LBot, tu asistente virtual para cotizaciones. 

Puedo ayudarte con:
• *1* - Ver productos disponibles
• *2* - Crear cotizaciones personalizadas
• *3* - Ver todos los comandos
• Buscar productos específicos

¿En qué puedo ayudarte hoy? Escribe "ayuda" o el número del comando.`;
  }

  async handleProductsRequest(sender) {
    try {
      const products = await productService.getAllProducts();

      if (products.length === 0) {
        return "No hay productos disponibles en este momento.";
      }

      let response = "📋 *Catálogo de Productos:*\n\n";
      products.forEach((product, index) => {
        response += `${index + 1}. *${product.DESCRIP}*\n`;
        response += `   Artículo: ${product.ARTICULO}\n`;
        response += `   Precio: $${product.PRECIO1}\n`;
        response += `   Línea: ${product.LINEA}\n`;
        response += `   Marca: ${product.MARCA}\n`;
        response += `   Existencia: ${product.EXISTENCIA} ${product.UNIDAD}\n\n`;
      });

      response +=
        'Para buscar un producto específico, escribe "buscar [nombre del producto]"';
      return response;
    } catch (error) {
      console.error("Error fetching products:", error);
      return "Error al obtener los productos. Por favor, intenta de nuevo.";
    }
  }

  handleQuoteRequest(sender) {
    const session = this.getUserSession(sender);
    session.state = "awaiting_customer_name";
    session.customerData = {};
    session.selectedProducts = [];

    return "Perfecto, vamos a crear tu cotización. Primero necesito algunos datos:\n\n¿Cuál es tu nombre completo?";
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

      let response = `🔍 *Resultados de búsqueda para "${message}":*\n\n`;
      products.forEach((product, index) => {
        response += `${index + 1}. *${product.DESCRIP}*\n`;
        response += `   Artículo: ${product.ARTICULO}\n`;
        response += `   Precio: $${product.PRECIO1}\n`;
        response += `   Línea: ${product.LINEA}\n`;
        response += `   Marca: ${product.MARCA}\n`;
        response += `   Existencia: ${product.EXISTENCIA} ${product.UNIDAD}\n\n`;
      });

      response +=
        "Escribe el número del producto que deseas agregar a tu cotización:";

      const session = this.getUserSession(sender);
      session.state = "awaiting_product_selection";
      session.searchResults = products;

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
      return "Por favor, escribe un número válido del producto.";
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
       response += `   Artículo: ${product.articulo}\n`;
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

      const quoteId = await quoteService.createQuote(
        session.customerData,
        session.selectedProducts,
        totalAmount
      );

      let response = `🎉 *¡Cotización Creada Exitosamente!*\n\n`;
      response += `*Número de Cotización:* #${quoteId}\n`;
      response += `*Cliente:* ${session.customerData.name}\n`;
      response += `*Email:* ${session.customerData.email}\n`;
      response += `*Total:* $${totalAmount}\n\n`;

      response += "*Productos incluidos:*\n";
             session.selectedProducts.forEach((product, index) => {
         response += `${index + 1}. ${product.descrip} (${product.articulo}) x${product.quantity} = $${
           product.totalPrice
         }\n`;
       });

      response += `\nTu cotización ha sido registrada. Te contactaremos pronto para confirmar los detalles.`;

      session.state = "idle";
      session.customerData = {};
      session.selectedProducts = [];
      session.currentProduct = null;

      return response;
    } catch (error) {
      console.error("Error finalizing quote:", error);
      return "Error al crear la cotización. Por favor, intenta de nuevo.";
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
    response += `• *buscar [producto]* - Buscar producto específico\n\n`;
    response += `*Proceso de Cotización:*\n`;
    response += `1. Escribe "cotizar"\n`;
    response += `2. Proporciona tu nombre y email\n`;
    response += `3. Busca y selecciona productos\n`;
    response += `4. Especifica cantidades\n`;
    response += `5. Finaliza tu cotización\n\n`;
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
}

module.exports = MessageHandler;
