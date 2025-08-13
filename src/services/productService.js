const pool = require('../config/database');

const getAllProducts = async () => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY name');
    return result.rows;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
};

const getProductById = async (id) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    return result.rows[0];
  } catch (error) {
    console.error('Error fetching product by id:', error);
    throw error;
  }
};

const searchProducts = async (searchTerm) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE name ILIKE $1 OR description ILIKE $1 ORDER BY name',
      [`%${searchTerm}%`]
    );
    return result.rows;
  } catch (error) {
    console.error('Error searching products:', error);
    throw error;
  }
};

const getProductsByCategory = async (category) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE category = $1 ORDER BY name',
      [category]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching products by category:', error);
    throw error;
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  searchProducts,
  getProductsByCategory
};
