const pool = require('../config/database');

const createQuote = async (customerData, products, totalAmount) => {
  try {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const quoteResult = await client.query(
        'INSERT INTO quotes (customer_name, customer_phone, customer_email, total_amount, status, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id',
        [customerData.name, customerData.phone, customerData.email, totalAmount, 'pending']
      );
      
      const quoteId = quoteResult.rows[0].id;
      
      for (const product of products) {
        await client.query(
          'INSERT INTO quote_items (quote_id, product_id, quantity, unit_price, total_price) VALUES ($1, $2, $3, $4, $5)',
          [quoteId, product.id, product.quantity, product.price, product.price * product.quantity]
        );
      }
      
      await client.query('COMMIT');
      return quoteId;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error creating quote:', error);
    throw error;
  }
};

const getQuoteById = async (quoteId) => {
  try {
    const quoteResult = await pool.query(
      'SELECT * FROM quotes WHERE id = $1',
      [quoteId]
    );
    
    if (quoteResult.rows.length === 0) {
      return null;
    }
    
    const quote = quoteResult.rows[0];
    
    const itemsResult = await pool.query(
      `SELECT qi.*, p.name, p.description 
       FROM quote_items qi 
       JOIN products p ON qi.product_id = p.id 
       WHERE qi.quote_id = $1`,
      [quoteId]
    );
    
    quote.items = itemsResult.rows;
    return quote;
  } catch (error) {
    console.error('Error fetching quote:', error);
    throw error;
  }
};

const updateQuoteStatus = async (quoteId, status) => {
  try {
    const result = await pool.query(
      'UPDATE quotes SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, quoteId]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Error updating quote status:', error);
    throw error;
  }
};

const getQuotesByCustomer = async (customerPhone) => {
  try {
    const result = await pool.query(
      'SELECT * FROM quotes WHERE customer_phone = $1 ORDER BY created_at DESC',
      [customerPhone]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching customer quotes:', error);
    throw error;
  }
};

module.exports = {
  createQuote,
  getQuoteById,
  updateQuoteStatus,
  getQuotesByCustomer
};
