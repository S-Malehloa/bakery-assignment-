const db = require('../config/database');

const orderController = {
  getAllOrders: (req, res) => {
    const query = 'SELECT * FROM orders ORDER BY id DESC';
    console.log('Fetching all orders');
    db.query(query, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      console.log('Found orders:', results.length);
      res.json(results);
    });
  },

  createOrder: (req, res) => {
    const { id, customerName, product, quantity, orderDate, status } = req.body;
    console.log('Received order data:', { id, customerName, product, quantity, orderDate, status });
    
    // Validate required fields
    if (!customerName || !product || !quantity || !orderDate) {
      return res.status(400).json({ error: 'Customer Name, Product, Quantity, and Order Date are required' });
    }

    // Validate quantity is numeric and positive
    if (isNaN(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be a positive number' });
    }

    let query, params;
    if (id) {
      // Use provided Order ID
      query = 'INSERT INTO orders (id, customerName, product, quantity, orderDate, status) VALUES (?, ?, ?, ?, ?, ?)';
      params = [id, customerName, product, quantity, orderDate, status || 'Pending'];
    } else {
      // Auto-generate Order ID
      query = 'INSERT INTO orders (customerName, product, quantity, orderDate, status) VALUES (?, ?, ?, ?, ?)';
      params = [customerName, product, quantity, orderDate, status || 'Pending'];
    }

    console.log('Executing query:', query);
    db.query(query, params, (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      const orderId = id || result.insertId;
      console.log('Order created with ID:', orderId);
      res.status(201).json({ id: orderId, message: 'Order created successfully' });
    });
  },

  updateOrderStatus: (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const query = 'UPDATE orders SET status = ? WHERE id = ?';
    db.query(query, [status, id], (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }
      res.json({ message: 'Order status updated successfully' });
    });
  },

  deleteOrder: (req, res) => {
    const { id } = req.params;

    const query = 'DELETE FROM orders WHERE id = ?';
    db.query(query, [id], (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }
      res.json({ message: 'Order deleted successfully' });
    });
  }
};

module.exports = orderController;