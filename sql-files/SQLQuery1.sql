CREATE DATABASE aquaworld;
GO
USE aquaworld;
GO

CREATE TABLE users (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(100) NOT NULL,
  email NVARCHAR(150) NOT NULL UNIQUE,
  password NVARCHAR(255) NOT NULL,
  phone NVARCHAR(20),
  role NVARCHAR(20) NOT NULL DEFAULT 'CUSTOMER'
    CHECK (role IN ('CUSTOMER','ADMIN')),
  created_at DATETIME2 DEFAULT SYSDATETIME()
);

CREATE TABLE categories (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(50) NOT NULL UNIQUE,
  description NVARCHAR(MAX),
  image_url NVARCHAR(255)
);

CREATE TABLE products (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  category_id BIGINT NOT NULL,
  name NVARCHAR(150) NOT NULL,
  description NVARCHAR(MAX),
  price DECIMAL(10,2) NOT NULL,
  product_type NVARCHAR(20) NOT NULL
    CHECK (product_type IN ('UNIQUE','QUANTITY')),
  stock_quantity INT NOT NULL DEFAULT 0,
  size NVARCHAR(50),
  water_temp NVARCHAR(50),
  ph_level NVARCHAR(50),
  care_level NVARCHAR(20) DEFAULT 'EASY'
    CHECK (care_level IN ('EASY','MEDIUM','HARD')),
  is_active BIT DEFAULT 1,
  created_at DATETIME2 DEFAULT SYSDATETIME(),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE product_images (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  product_id BIGINT NOT NULL,
  image_url NVARCHAR(255) NOT NULL,
  is_primary BIT DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE addresses (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  full_name NVARCHAR(100) NOT NULL,
  phone NVARCHAR(20) NOT NULL,
  address_line NVARCHAR(255) NOT NULL,
  city NVARCHAR(100) NOT NULL,
  province NVARCHAR(50) NOT NULL,
  postal_code NVARCHAR(10),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE delivery_zones (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  province NVARCHAR(50) NOT NULL UNIQUE,
  delivery_fee DECIMAL(10,2) NOT NULL
);

CREATE TABLE orders (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  delivery_address NVARCHAR(MAX) NOT NULL,
  province NVARCHAR(50) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  delivery_fee DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  payment_method NVARCHAR(20) NOT NULL
    CHECK (payment_method IN ('COD','CARD')),
  payment_status NVARCHAR(20) DEFAULT 'PENDING'
    CHECK (payment_status IN ('PENDING','PAID','FAILED')),
  order_status NVARCHAR(20) DEFAULT 'PENDING'
    CHECK (order_status IN ('PENDING','CONFIRMED','PACKED','SHIPPED','DELIVERED','CANCELLED')),
  created_at DATETIME2 DEFAULT SYSDATETIME(),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE order_items (
  id BIGINT IDENTITY(1,1) PRIMARY KEY,
  order_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
GO

INSERT INTO categories (name) VALUES ('Goldfish'),('Discus'),('Betta'),('Guppy');

INSERT INTO delivery_zones (province, delivery_fee) VALUES
('Western', 350.00),
('Central', 600.00),
('Southern', 600.00),
('Northern', 800.00),
('Eastern', 800.00),
('North Western', 600.00),
('North Central', 700.00),
('Uva', 700.00),
('Sabaragamuwa', 600.00);
GO




USE aquaworld;
SELECT name FROM sys.tables;
SELECT * FROM categories;