const mysql = require('mysql2');

// Create connection with database
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'password1',
  database: 'sweet_crust_bakery',
  multipleStatements: true
});

// Initialize database and table
const initQuery = `
  CREATE DATABASE IF NOT EXISTS sweet_crust_bakery;
  USE sweet_crust_bakery;
  CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customerName VARCHAR(255) NOT NULL,
    product VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    orderDate DATE NOT NULL,
    status ENUM('Pending', 'Completed') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  );
`;

// First create database without specifying it
const tempConnection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'password1',
  multipleStatements: true
});

tempConnection.query(initQuery, (err) => {
  if (err) console.error('Database initialization error:', err);
  else console.log('Database and table initialized');
  tempConnection.end();
});

connection.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

module.exports = connection;