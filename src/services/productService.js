const { getConnection, sql } = require('../config/database');

const getAllProducts = async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
};

const getProductByArticulo = async (articulo) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('articulo', sql.NVarChar(30), articulo)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, PRECIO2, PRECIO3, PRECIO4, PRECIO5, PRECIO6, PRECIO7, PRECIO8, PRECIO9, PRECIO10, EXISTENCIA, COSTO_U, COSTO, UNIDAD, POR_RECIB, POR_SURT, IMPUESTO, MINIMO, MAXIMO, OBSERV, COSTO_STD, KIT, SERIE, LOTE, INVENT, IMAGEN, PARAVENTA FROM [dbo].[prods] WHERE ARTICULO = @articulo');
    return result.recordset[0];
  } catch (error) {
    console.error('Error fetching product by articulo:', error);
    throw error;
  }
};

const searchProducts = async (searchTerm) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('searchTerm', sql.NVarChar, `%${searchTerm}%`)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE DESCRIP LIKE @searchTerm OR ARTICULO LIKE @searchTerm OR LINEA LIKE @searchTerm ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error searching products:', error);
    throw error;
  }
};

const getProductsByLinea = async (linea) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('linea', sql.NVarChar(50), linea)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE LINEA = @linea ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching products by linea:', error);
    throw error;
  }
};

const getProductsByMarca = async (marca) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('marca', sql.NVarChar(15), marca)
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE MARCA = @marca ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching products by marca:', error);
    throw error;
  }
};

const getAvailableProducts = async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query('SELECT ARTICULO, DESCRIP, LINEA, MARCA, PRECIO1, EXISTENCIA, UNIDAD FROM [dbo].[prods] WHERE EXISTENCIA > 0 AND PARAVENTA = 1 ORDER BY DESCRIP');
    return result.recordset;
  } catch (error) {
    console.error('Error fetching available products:', error);
    throw error;
  }
};

module.exports = {
  getAllProducts,
  getProductByArticulo,
  searchProducts,
  getProductsByLinea,
  getProductsByMarca,
  getAvailableProducts
};
