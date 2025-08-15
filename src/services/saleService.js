const { getConnection, sql } = require('../config/database');

/**
 * Crear detalle de venta en la tabla partvta
 * @param {Object} detailData - Datos del detalle
 * @param {number} detailData.ventaId - ID de la venta
 * @param {Array} detailData.productos - Array de productos con cantidad, precio, etc.
 * @returns {Object} Resultado de la creación del detalle
 */
const createSaleDetail = async (detailData) => {
  try {
    const pool = await getConnection();
    const now = new Date();
    const currentTime = now.toTimeString().split(' ')[0]; // HH:MM:SS format
    
    // Generar GUID automático en formato estándar (mayúsculas)
    const generateGUID = () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase(); // Formato estándar en mayúsculas
      });
    };

    const results = [];
    
    for (let i = 0; i < detailData.productos.length; i++) {
      const producto = detailData.productos[i];
      const autoGUID = generateGUID();
      
      const result = await pool.request()
        .input('VENTA', sql.Int, detailData.ventaId)
        .input('TIPO_DOC', sql.NVarChar(3), 'PE')
        .input('ARTICULO', sql.NVarChar(30), producto.articulo || 'SYS')
        .input('CANTIDAD', sql.Float, producto.cantidad || 1)
        .input('PRECIO', sql.Float, producto.precio || 0)
        .input('COSTO', sql.Float, producto.costo || 0)
        .input('DESCUENTO', sql.Float, producto.descuento || 0)
        .input('IMPUESTO', sql.Real, producto.impuesto || 0)
        .input('OBSERV', sql.NVarChar(sql.MAX), producto.observaciones || null)
        .input('PARTIDA', sql.Int, i + 1) // Número de partida secuencial
        .input('Usuario', sql.NVarChar(50), 'SYS')
        .input('UsuFecha', sql.DateTime, now)
        .input('UsuHora', sql.NVarChar(8), currentTime)
        .input('ALMACEN', sql.Int, 1) // Almacén por defecto
        .input('LISTA', sql.Int, 1) // Lista de precios por defecto
        .input('Clave', sql.NVarChar(30), producto.clave || null)
        .input('estado', sql.NVarChar(2), 'PE') // Estado pendiente
        .input('PrecioBase', sql.Float, producto.precio || 0)
        .input('Autorizado', sql.NVarChar(10), 'SYS')
        .input('Caja', sql.NVarChar(20), 'SYS')
        .input('Devolucion', sql.Float, 0)
        .input('DevConf', sql.Float, 0)
        .input('ID_entrada', sql.Int, 0)
        .input('Invent', sql.SmallInt, 0)
        .input('importe', sql.Float, (producto.cantidad || 1) * (producto.precio || 0))
        .input('kit', sql.SmallInt, 0)
        .input('costo_u', sql.Float, producto.costo || 0)
        .input('iespecial', sql.Float, 0)
        .input('puntadas', sql.Int, 0)
        .input('colores', sql.Int, 0)
        .input('verificado', sql.SmallInt, 0)
        .input('donativo', sql.Float, 0)
        .input('A01', sql.Float, 0)
        .input('peso', sql.Float, producto.peso || null)
        .input('lote', sql.NVarChar(30), null)
        .input('iepslitro', sql.SmallMoney, null)
        .input('GUID', sql.NChar(38), autoGUID)
        .input('PUID', sql.NChar(38), autoGUID)
        .input('importeServicio', sql.Float, null)
        .input('servicio', sql.Decimal(18, 0), null)
        .query(`
          INSERT INTO [dbo].[partvta] (
            VENTA, TIPO_DOC, ARTICULO, CANTIDAD, PRECIO, COSTO, DESCUENTO, IMPUESTO,
            OBSERV, PARTIDA, Usuario, UsuFecha, UsuHora, ALMACEN, LISTA, Clave,
            estado, PrecioBase, Autorizado, Caja, Devolucion, DevConf, ID_entrada,
            Invent, importe, kit, costo_u, iespecial, puntadas, colores, verificado,
            donativo, A01, peso, lote, iepslitro, GUID, PUID, importeServicio, servicio
          ) VALUES (
            @VENTA, @TIPO_DOC, @ARTICULO, @CANTIDAD, @PRECIO, @COSTO, @DESCUENTO, @IMPUESTO,
            @OBSERV, @PARTIDA, @Usuario, @UsuFecha, @UsuHora, @ALMACEN, @LISTA, @Clave,
            @estado, @PrecioBase, @Autorizado, @Caja, @Devolucion, @DevConf, @ID_entrada,
            @Invent, @importe, @kit, @costo_u, @iespecial, @puntadas, @colores, @verificado,
            @donativo, @A01, @peso, @lote, @iepslitro, @GUID, @PUID, @importeServicio, @servicio
          );
          
          SELECT SCOPE_IDENTITY() as detailId;
        `);

      const detailId = result.recordset[0].detailId;
      results.push({
        detailId: detailId,
        partida: i + 1,
        articulo: producto.articulo,
        cantidad: producto.cantidad,
        precio: producto.precio,
        importe: (producto.cantidad || 1) * (producto.precio || 0),
        guid: autoGUID
      });
    }

    console.log('✅ Detalle de venta creado exitosamente');
    console.log(`   Partidas creadas: ${results.length}`);
    console.log('📊 Detalle de partidas:', results);

    return {
      success: true,
      message: 'Detalle de venta creado exitosamente',
      partidas: results,
      totalPartidas: results.length
    };

  } catch (error) {
    console.error('Error creating sale detail:', error);
    throw error;
  }
};

/**
 * Crear una nueva venta pendiente
 * @param {Object} saleData - Datos de la venta
 * @param {string} saleData.clienteId - ID del cliente
 * @param {string} saleData.nombreCliente - Nombre del cliente
 * @param {string} saleData.telefonoCliente - Teléfono del cliente
 * @param {number} saleData.importe - Importe total de la venta
 * @param {string} saleData.observaciones - Observaciones opcionales
 * @param {Array} saleData.productos - Array de productos para el detalle
 * @returns {Object} Resultado de la creación
 */
const createSalePending = async (saleData) => {
  try {
    const pool = await getConnection();
    
    const now = new Date();
    const currentTime = now.toTimeString().split(' ')[0]; // HH:MM:SS format
    
    // Generar GUID automático en formato estándar (mayúsculas)
    const generateGUID = () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase(); // Formato estándar en mayúsculas
      });
    };
    const autoGUID = generateGUID();

    // Formatear datos del cliente para el campo DATOS
    const datosCliente = `${saleData.nombreCliente || 'Sin nombre'} - Tel: ${saleData.telefonoCliente || 'Sin teléfono'}`;

    const result = await pool.request()
      .input('TIPO_DOC', sql.NVarChar(3), 'PE') // Venta pendiente
      .input('CLIENTE', sql.NVarChar(30), saleData.clienteId)
      .input('OCUPADO', sql.SmallInt, 0) // Venta no ocupada
      .input('IMPORTE', sql.Float, saleData.importe || 0)
      .input('DESCUENTO', sql.Float, saleData.descuento || 0)
      .input('IMPUESTO', sql.Float, saleData.impuesto || 0)
      .input('PRECIO', sql.SmallInt, 1) // Precio estándar
      .input('COSTO', sql.Float, saleData.costo || 0)
      .input('ALMACEN', sql.SmallInt, 1) // Almacén por defecto
      .input('ESTADO', sql.NVarChar(2), 'PE') // Estado pendiente
      .input('OBSERV', sql.NVarChar(255), saleData.observaciones || null)
      .input('TIPO_CAM', sql.Float, 1) // Tipo de cambio 1:1
      .input('MONEDA', sql.NVarChar(5), 'MXN') // Moneda mexicana
      .input('DESC1', sql.Float, 0)
      .input('DESC2', sql.Float, 0)
      .input('DESC3', sql.Float, 0)
      .input('DESC4', sql.Float, 0)
      .input('DESC5', sql.Float, 0)
      .input('DATOS', sql.VarChar(sql.MAX), datosCliente) // Datos del cliente
      .input('ENFAC', sql.SmallInt, 0) // No facturado
      .input('CIERRE', sql.SmallInt, 0) // No cerrado
      .input('cierretienda', sql.SmallInt, 0) // No cerrado en tienda
      .input('DESGLOSE', sql.SmallInt, 0) // Sin desglose
      .input('COBRANZA', sql.Int, 0) // Sin cobranza
      .input('USUARIO', sql.NVarChar(50), 'SYS')
      .input('USUFECHA', sql.DateTime, now)
      .input('USUHORA', sql.NVarChar(8), currentTime)
      .input('AUTO', sql.SmallInt, 0) // No automático
      .input('Ticket', sql.SmallInt, 0) // No es ticket
      .input('businessintelligence', sql.SmallInt, 0) // Sin BI
      .input('cambioDeEstado', sql.SmallInt, 0) // Sin cambio de estado
      .input('GUID', sql.NChar(38), autoGUID)
      .input('UUID', sql.NVarChar(40), autoGUID)
      .input('F_EMISION', sql.DateTime, now) // Fecha de emisión = fecha actual
      .input('VEND', sql.NVarChar(15), 'SYS') // Vendedor por defecto
      .input('pagado', sql.SmallInt, 0) // No pagado
      .input('importar', sql.SmallInt, 0) // No importar
      .input('verificado', sql.SmallInt, 0) // No verificado
      .input('impreso', sql.NVarChar(1), 'N') // No impreso
      .input('facturado', sql.Int, 0) // No facturado
      .input('FE_Status', sql.VarChar(20), 'PENDIENTE') // Estado facturación electrónica
      .query(`
        INSERT INTO [dbo].[ventas] (
          TIPO_DOC, CLIENTE, OCUPADO, IMPORTE, DESCUENTO, IMPUESTO, 
          PRECIO, COSTO, ALMACEN, ESTADO, OBSERV, TIPO_CAM, MONEDA,
          DESC1, DESC2, DESC3, DESC4, DESC5, DATOS, ENFAC, CIERRE, cierretienda,
          DESGLOSE, COBRANZA, USUARIO, USUFECHA, USUHORA, AUTO, 
          Ticket, businessintelligence, cambioDeEstado, GUID, UUID,
          F_EMISION, VEND, pagado, importar, verificado,
          impreso, facturado, FE_Status
        ) VALUES (
          @TIPO_DOC, @CLIENTE, @OCUPADO, @IMPORTE, @DESCUENTO, @IMPUESTO,
          @PRECIO, @COSTO, @ALMACEN, @ESTADO, @OBSERV, @TIPO_CAM, @MONEDA,
          @DESC1, @DESC2, @DESC3, @DESC4, @DESC5, @DATOS, @ENFAC, @CIERRE, @cierretienda,
          @DESGLOSE, @COBRANZA, @USUARIO, @USUFECHA, @USUHORA, @AUTO,
          @Ticket, @businessintelligence, @cambioDeEstado, @GUID, @UUID,
          @F_EMISION, @VEND, @pagado, @importar, @verificado,
          @impreso, @facturado, @FE_Status
        );
        
        SELECT SCOPE_IDENTITY() as saleId;
      `);

    const saleId = result.recordset[0].saleId;
    
    console.log('✅ Venta pendiente creada exitosamente con ID:', saleId);
    console.log('🕐 Hora de creación:', currentTime);
    console.log('🔑 GUID generado:', autoGUID);
    console.log('📊 Datos de la venta:', {
      TIPO_DOC: 'PE',
      CLIENTE: saleData.clienteId,
      NOMBRE_CLIENTE: saleData.nombreCliente,
      TELEFONO_CLIENTE: saleData.telefonoCliente,
      IMPORTE: saleData.importe || 0,
      ESTADO: 'PE',
      DATOS: datosCliente,
      GUID: autoGUID,
      USUHORA: currentTime,
      USUFECHA: now
    });

    // Crear el detalle de la venta si hay productos
    let saleDetail = null;
    if (saleData.productos && saleData.productos.length > 0) {
      try {
        saleDetail = await createSaleDetail({
          ventaId: saleId,
          productos: saleData.productos
        });
        console.log('✅ Detalle de venta creado para venta ID:', saleId);
      } catch (detailError) {
        console.error('⚠️ Error creando detalle de venta:', detailError);
        // No fallamos la venta principal si falla el detalle
      }
    }

    return {
      success: true,
      saleId: saleId,
      message: 'Venta pendiente creada exitosamente',
      creationTime: currentTime,
      guid: autoGUID,
      tipoDoc: 'PE',
      estado: 'PE',
      datosCliente: datosCliente,
      saleDetail: saleDetail
    };

  } catch (error) {
    console.error('Error creating sale:', error);
    throw error;
  }
};

/**
 * Obtener una venta por ID
 * @param {number} saleId - ID de la venta
 * @returns {Object} Datos de la venta
 */
const getSaleById = async (saleId) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('saleId', sql.Int, saleId)
      .query('SELECT * FROM [dbo].[ventas] WHERE VENTA = @saleId');
    
    return result.recordset[0] || null;
  } catch (error) {
    console.error('Error getting sale:', error);
    throw error;
  }
};

/**
 * Obtener ventas por cliente ID
 * @param {string} clienteId - ID del cliente
 * @returns {Array} Lista de ventas del cliente
 */
const getSalesByCliente = async (clienteId) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('clienteId', sql.NVarChar(30), clienteId)
      .query('SELECT * FROM [dbo].[ventas] WHERE CLIENTE = @clienteId ORDER BY F_EMISION DESC');
    
    return result.recordset;
  } catch (error) {
    console.error('Error getting sales by cliente:', error);
    throw error;
  }
};

/**
 * Obtener ventas pendientes
 * @returns {Array} Lista de ventas pendientes
 */
const getPendingSales = async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query('SELECT * FROM [dbo].[ventas] WHERE TIPO_DOC = \'PE\' AND ESTADO = \'PE\' ORDER BY F_EMISION DESC');
    
    return result.recordset;
  } catch (error) {
    console.error('Error getting pending sales:', error);
    throw error;
  }
};

/**
 * Actualizar estado de una venta
 * @param {number} saleId - ID de la venta
 * @param {string} nuevoEstado - Nuevo estado
 * @returns {Object} Resultado de la actualización
 */
const updateSaleEstado = async (saleId, nuevoEstado) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('saleId', sql.Int, saleId)
      .input('nuevoEstado', sql.NVarChar(2), nuevoEstado)
      .input('fechaActual', sql.DateTime, new Date())
      .query(`
        UPDATE [dbo].[ventas] 
        SET ESTADO = @nuevoEstado, USUFECHA = @fechaActual
        WHERE VENTA = @saleId
      `);
    
    return {
      success: true,
      message: `Estado de venta ${saleId} actualizado a ${nuevoEstado}`,
      ventasAfectadas: result.rowsAffected[0]
    };
  } catch (error) {
    console.error('Error updating sale estado:', error);
    throw error;
  }
};

/**
 * Eliminar una venta
 * @param {number} saleId - ID de la venta
 * @returns {Object} Resultado de la eliminación
 */
const deleteSale = async (saleId) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('saleId', sql.Int, saleId)
      .query('DELETE FROM [dbo].[ventas] WHERE VENTA = @saleId');
    
    return {
      success: true,
      message: `Venta ${saleId} eliminada exitosamente`,
      ventasEliminadas: result.rowsAffected[0]
    };
  } catch (error) {
    console.error('Error deleting sale:', error);
    throw error;
  }
};

module.exports = {
  createSalePending,
  createSaleDetail,
  getSaleById,
  getSalesByCliente,
  getPendingSales,
  updateSaleEstado,
  deleteSale
};
