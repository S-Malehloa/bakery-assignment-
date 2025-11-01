-- Create database
CREATE DATABASE IF NOT EXISTS sweet_crust_bakery;
USE sweet_crust_bakery;

-- Create orders table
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

-- Insert sample data
INSERT INTO orders (customerName, product, quantity, orderDate, status) VALUES
('John Doe', 'Chocolate Cake', 2, '2024-01-15', 'Pending'),
('Jane Smith', 'Croissant', 5, '2024-01-15', 'Completed'),
('Mike Johnson', 'Muffin', 3, '2024-01-16', 'Pending');