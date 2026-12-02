USE aquaworld;

SELECT COLUMN_NAME
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'users';


USE aquaworld;

ALTER TABLE orders
ADD status VARCHAR(50) NOT NULL
CONSTRAINT DF_orders_status DEFAULT 'PENDING';


USE aquaworld;

ALTER TABLE orders
ADD total_amount DECIMAL(10,2) NOT NULL
CONSTRAINT DF_orders_total_amount DEFAULT 0;

USE aquaworld;

ALTER TABLE orders
ADD province VARCHAR(100) NOT NULL
CONSTRAINT DF_orders_province DEFAULT 'Western Province';

USE aquaworld;

ALTER TABLE orders
ADD CONSTRAINT DF_orders_province
DEFAULT 'Western Province' FOR province;

USE aquaworld;

ALTER TABLE orders
ADD CONSTRAINT DF_orders_subtotal
DEFAULT 0 FOR subtotal;

USE aquaworld;

ALTER TABLE orders
ADD CONSTRAINT DF_orders_delivery_fee
DEFAULT 0 FOR delivery_fee;

USE aquaworld;

SELECT 
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'orders'
ORDER BY ORDINAL_POSITION;

USE aquaworld;

SELECT
    name AS ConstraintName,
    definition AS AllowedValues
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.orders')
AND definition LIKE '%payment_method%';

USE aquaworld;

SELECT definition
FROM sys.check_constraints
WHERE name = 'CK_orders_payment';


SELECT * FROM orders WHERE id = 11;

USE aquaworld;

SELECT id, name, price
FROM products;

USE aquaworld;

SELECT
    name,
    definition
FROM sys.check_constraints
WHERE name = 'CK__orders__payment___656C112C';

USE aquaworld;

ALTER TABLE dbo.orders
DROP CONSTRAINT [CK__orders__payment___656C112C];

ALTER TABLE dbo.orders
ADD CONSTRAINT CK_orders_payment_method
CHECK (
    payment_method IN ('CARD', 'COD', 'PRE_ORDER')
);



ALTER TABLE users
ADD role VARCHAR(20) NOT NULL
CONSTRAINT DF_users_role DEFAULT 'CUSTOMER';



UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-email@example.com';

SELECT id, name, email, role
FROM users;


UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-email@example.com';

SELECT id, name, email, role
FROM users;

USE aquaworld;

SELECT *
FROM users
WHERE email = 'your-email@example.com';