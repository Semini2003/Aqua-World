SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'products'
ORDER BY ORDINAL_POSITION;


USE aquaworld;
GO

INSERT INTO products
(category_id, name, description, price, product_type,
 stock_quantity, size, water_temp, ph_level, care_level, is_active)
VALUES
(1, 'Fancy Goldfish',
 'Beautiful premium fancy goldfish for home aquariums.',
 2500.00, 'Goldfish', 20, 'Small', '20-23 C', '6.5-7.5', 'Easy', 1),

(2, 'Blue Diamond Discus',
 'Premium blue diamond discus fish.',
 8500.00, 'Discus', 10, 'Medium', '28-30 C', '6.0-7.0', 'Hard', 1),

(3, 'Halfmoon Betta',
 'Beautiful halfmoon betta with colourful fins.',
 1800.00, 'Betta', 15, 'Small', '24-28 C', '6.5-7.5', 'Medium', 1),

(4, 'Cobra Guppy',
 'Attractive cobra pattern guppy fish.',
 1200.00, 'Guppy', 30, 'Small', '22-28 C', '6.8-7.8', 'Easy', 1);


SELECT name, definition
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.products');