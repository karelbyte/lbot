const { getConnection, sql } = require('../config/database');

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

const createQuote = async (customerData, selectedProducts, totalAmount) => {
  try {
    // Por ahora, solo simulamos la creación de la cotización
    // En el futuro, esto se puede conectar a una tabla de cotizaciones
    
    const quoteId = Date.now(); // ID temporal basado en timestamp
    
    console.log('📝 Cotización creada:', {
      quoteId,
      customer: customerData.name,
      email: customerData.email,
      products: selectedProducts.length,
      total: totalAmount
    });
    
    // Aquí podrías guardar en la base de datos cuando tengas la tabla de cotizaciones
    // const pool = await getConnection();
    // await pool.request()
    //   .input('quoteId', sql.BigInt, quoteId)
    //   .input('customerName', sql.NVarChar, customerData.name)
    //   .input('customerEmail', sql.NVarChar, customerData.email)
    //   .input('totalAmount', sql.Float, totalAmount)
    //   .query('INSERT INTO [dbo].[quotes] (QuoteID, CustomerName, CustomerEmail, TotalAmount, CreatedDate) VALUES (@quoteId, @customerName, @customerEmail, @totalAmount, GETDATE())');
    
    return quoteId;
  } catch (error) {
    console.error('Error creating quote:', error);
    throw error;
  }
};

module.exports = {
  getProductForQuote,
  getProductsByLineaForQuote,
  searchProductsForQuote,
  getAvailableProductsForQuote,
  createQuote
};
