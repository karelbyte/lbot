const { getConnection, sql } = require('../config/database');
const clientService = require('./clientService');
const saleService = require('./saleService');

// Por ahora solo funciones básicas para leer productos
// Las cotizaciones se pueden implementar más adelante

const getProductForQuote = async (articulo) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('articulo', sql.NVarChar(30), articulo)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE ARTICULO = @articulo');
    return result.recordset[0];
  } catch (error) {
    console.error('Error fetching product for quote:', error);
    throw error;
  }
};

const getProductsByLineaForQuote = async (linea) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('linea', sql.NVarChar(50), linea)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE LINEA = @linea AND EXISTENCIA > 0 ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching products by linea for quote:', error);
    throw error;
  }
};

const searchProductsForQuote = async (searchTerm) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('searchTerm', sql.NVarChar, `%${searchTerm}%`)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE (DESCRIP LIKE @searchTerm OR ARTICULO LIKE @searchTerm) AND EXISTENCIA > 0 ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error searching products for quote:', error);
    throw error;
  }
};

const getAvailableProductsForQuote = async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE EXISTENCIA > 0 AND PARAVENTA = 1 ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching available products for quote:', error);
    throw error;
  }
};

/**
 * Transformar productos seleccionados del bot al formato que espera saleService
 * @param {Array} selectedProducts - Productos seleccionados del bot
 * @returns {Array} Productos en formato para saleService
 */
const transformProductsForSale = (selectedProducts) => {
  return selectedProducts.map(product => ({
    articulo: product.articulo,
    cantidad: product.quantity,
    precio: product.price,
    costo: 0, // Por defecto, se puede obtener de la BD después
    descuento: 0, // Sin descuento por defecto
    impuesto: 0, // Sin impuesto por defecto
    observaciones: `${product.descrip}`,
    clave: product.articulo, // Usar el código del artículo como clave
    peso: null // Sin peso por defecto
  }));
};

const createQuote = async (customerData, selectedProducts, totalAmount, senderPhone = null) => {
  try {
    // Primero buscar si el cliente ya existe
    let clientId;
    let existingClient = null;
    
    // Si tenemos teléfono del sender de WhatsApp, buscar por teléfono primero
    if (senderPhone) {
      try {
        existingClient = await clientService.searchClientsByPhone(senderPhone);
        if (existingClient) {
          clientId = existingClient.CLIENTE;
          console.log('✅ Cliente existente encontrado por teléfono:', clientId);
        }
      } catch (error) {
        console.log('No se pudo buscar por teléfono, continuando con email...');
      }
    }
    
    // Si no se encontró por teléfono, buscar por email
    if (!existingClient && customerData.email) {
      try {
        existingClient = await clientService.searchClientsByEmail(customerData.email);
        if (existingClient) {
          clientId = existingClient.CLIENTE;
          console.log('✅ Cliente existente encontrado por email:', clientId);
        }
      } catch (error) {
        console.log('No se pudo buscar por email, continuando con nombre...');
      }
    }
    
    // Si no se encontró por email, buscar por nombre
    if (!existingClient && customerData.name) {
      try {
        const clientsByName = await clientService.searchClients(customerData.name);
        if (clientsByName && clientsByName.length > 0) {
          // Si hay múltiples clientes con el mismo nombre, usar el primero
          existingClient = clientsByName[0];
          clientId = existingClient.CLIENTE;
          console.log('✅ Cliente existente encontrado por nombre:', clientId);
        }
      } catch (error) {
        console.log('No se pudo buscar por nombre');
      }
    }
    
    // Si no existe el cliente, crear uno nuevo
    if (!existingClient) {
      console.log('🆕 Cliente no encontrado, creando uno nuevo...');
      
      // Preparar datos del cliente para la creación
      // Solo usar campos que realmente tenemos del bot
      const clientData = {
        nombre: customerData.name,
        correo: customerData.email || null,
        telefono: senderPhone || null,
        // Campos obligatorios con valores por defecto inteligentes
        dias: 30, // 30 días de crédito por defecto
        credito: 0, // Sin crédito por defecto
        desc1: 0, desc2: 0, desc3: 0, desc4: 0, desc5: 0, // Sin descuentos por defecto
        precio: 1, // Precio normal por defecto
        saldo: 0, // Sin saldo por defecto
        bloqueado: 0, // No bloqueado por defecto
        puntos: 0, // Sin puntos por defecto
        comision: 0, // Sin comisión por defecto
        corte: 0, // Sin corte por defecto
        prospect: 0, // No es prospecto por defecto
        estatus: 'ACTIVO', // Estatus activo por defecto
        // Los demás campos se insertan como NULL (opcionales)
        // ciudad, estado, calle, numero, colonia, pais, etc.
      };
      
      try {
        const clientResult = await clientService.createClient(clientData);
        clientId = clientResult.clientId;
        console.log('✅ Nuevo cliente creado con ID:', clientId);
      } catch (error) {
        console.error('❌ Error creando cliente:', error);
        throw new Error('No se pudo crear el cliente para la cotización');
      }
    }
    
    // Crear la venta pendiente usando saleService
    console.log('💰 Creando venta pendiente para la cotización...');
    
    const saleData = {
      clienteId: clientId,
      nombreCliente: customerData.name,
      telefonoCliente: senderPhone || 'Sin teléfono',
      importe: totalAmount,
      observaciones: `Cotización WhatsApp - ${customerData.name} - ${new Date().toLocaleDateString()}`,
      productos: transformProductsForSale(selectedProducts)
    };
    
    let saleResult = null;
    try {
      saleResult = await saleService.createSalePending(saleData);
      console.log('✅ Venta pendiente creada exitosamente con ID:', saleResult.saleId);
    } catch (saleError) {
      console.error('⚠️ Error creando venta pendiente:', saleError);
      // No fallamos la cotización si falla la venta, solo la registramos
      console.log('⚠️ La cotización se creó pero no se pudo crear la venta pendiente');
    }
    
    // Generar ID de cotización único
    const quoteId = Date.now(); // ID temporal basado en timestamp
    
    console.log('📝 Cotización creada:', {
      quoteId,
      clientId,
      customer: customerData.name,
      email: customerData.email,
      phone: senderPhone,
      products: selectedProducts.length,
      total: totalAmount,
      saleId: saleResult?.saleId || 'No creada'
    });
    
    return {
      quoteId,
      clientId,
      isNewClient: !existingClient,
      message: 'Cotización creada exitosamente',
      saleId: saleResult?.saleId || null,
      saleCreated: !!saleResult,
      saleDetail: saleResult?.saleDetail || null
    };
  } catch (error) {
    console.error('Error creating quote:', error);
    throw error;
  }
};

// Función para obtener información del cliente para la cotización
const getClientForQuote = async (clientId) => {
  try {
    const client = await clientService.getClientById(clientId);
    if (!client) {
      throw new Error('Cliente no encontrado');
    }
    
    // Retornar solo los campos relevantes para la cotización
    return {
      clientId: client.CLIENTE,
      nombre: client.NOMBRE,
      telefono: client.TELEFONO,
      correo: client.CORREO,
      direccion: {
        calle: client.CALLE,
        numero: client.NUMERO,
        colonia: client.COLONIA,
        ciudad: client.CIUDAD,
        estado: client.ESTADO,
        cp: client.CP
      },
      credito: client.CREDITO,
      dias: client.DIAS,
      descuentos: {
        desc1: client.DESC1,
        desc2: client.DESC2,
        desc3: client.DESC3,
        desc4: client.DESC4,
        desc5: client.DESC5
      }
    };
  } catch (error) {
    console.error('Error getting client for quote:', error);
    throw error;
  }
};

module.exports = {
  getProductForQuote,
  getProductsByLineaForQuote,
  searchProductsForQuote,
  getAvailableProductsForQuote,
  createQuote,
  getClientForQuote
};
