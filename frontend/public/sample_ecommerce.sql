-- InsightOS sample dataset: ecommerce schema + seed data

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  country TEXT,
  created_at TEXT
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  price DECIMAL(10,2) NOT NULL,
  created_at TEXT
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TEXT,
  status TEXT,
  amount DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO customers (id, name, email, country, created_at) VALUES
  (1, 'Aisha Khan', 'aisha@example.com', 'UAE', '2025-01-05'),
  (2, 'Rohan Patel', 'rohan@example.com', 'India', '2025-01-09'),
  (3, 'Emily Stone', 'emily@example.com', 'USA', '2025-01-20'),
  (4, 'Noah Smith', 'noah@example.com', 'UK', '2025-02-01'),
  (5, 'Sara Ali', 'sara@example.com', 'Pakistan', '2025-02-10');

INSERT INTO products (id, title, category, price, created_at) VALUES
  (1, 'Noise Cancelling Headphones', 'Audio', 199.99, '2025-01-01'),
  (2, 'Smart Watch Pro', 'Wearables', 249.50, '2025-01-02'),
  (3, 'Ergonomic Office Chair', 'Furniture', 320.00, '2025-01-03'),
  (4, '4K Monitor 27 inch', 'Electronics', 410.00, '2025-01-04'),
  (5, 'Mechanical Keyboard', 'Accessories', 89.90, '2025-01-05');

INSERT INTO orders (id, customer_id, order_date, status, amount) VALUES
  (1001, 1, '2025-02-05', 'completed', 449.49),
  (1002, 2, '2025-02-07', 'completed', 199.99),
  (1003, 3, '2025-02-08', 'completed', 320.00),
  (1004, 4, '2025-02-10', 'refunded', 89.90),
  (1005, 5, '2025-02-11', 'completed', 659.50),
  (1006, 1, '2025-02-15', 'completed', 410.00),
  (1007, 3, '2025-02-18', 'completed', 249.50),
  (1008, 2, '2025-02-20', 'completed', 539.99),
  (1009, 5, '2025-02-24', 'completed', 199.99),
  (1010, 4, '2025-02-25', 'completed', 320.00);

INSERT INTO order_items (id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1001, 2, 1, 249.50),
  (2, 1001, 5, 1, 89.90),
  (3, 1001, 1, 1, 110.09),
  (4, 1002, 1, 1, 199.99),
  (5, 1003, 3, 1, 320.00),
  (6, 1004, 5, 1, 89.90),
  (7, 1005, 4, 1, 410.00),
  (8, 1005, 2, 1, 249.50),
  (9, 1006, 4, 1, 410.00),
  (10, 1007, 2, 1, 249.50),
  (11, 1008, 1, 1, 199.99),
  (12, 1008, 3, 1, 320.00),
  (13, 1008, 5, 1, 20.00),
  (14, 1009, 1, 1, 199.99),
  (15, 1010, 3, 1, 320.00);
