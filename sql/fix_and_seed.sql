-- AquaWorld: fix the database so the website works, and add the fish.
-- Safe to run more than once. Run it in SSMS (F5) AFTER SQLQuery1.sql.
USE aquaworld;
GO

-- 1) Columns the backend expects on orders
IF COL_LENGTH('dbo.orders', 'status') IS NULL
    ALTER TABLE dbo.orders ADD status VARCHAR(50) NOT NULL
        CONSTRAINT DF_orders_status DEFAULT 'PENDING';
GO

IF COL_LENGTH('dbo.orders', 'total_amount') IS NULL
    ALTER TABLE dbo.orders ADD total_amount DECIMAL(10,2) NOT NULL
        CONSTRAINT DF_orders_total_amount DEFAULT 0;
GO

-- 2) The delivery zones need an is_active column (used by the admin dashboard)
IF COL_LENGTH('dbo.delivery_zones', 'is_active') IS NULL
    ALTER TABLE dbo.delivery_zones ADD is_active BIT NOT NULL
        CONSTRAINT DF_delivery_zones_is_active DEFAULT 1;
GO

-- 3) Allow PRE_ORDER as a payment method
DECLARE @ck NVARCHAR(200);
SELECT @ck = name
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.orders')
  AND definition LIKE '%payment_method%'
  AND definition NOT LIKE '%PRE_ORDER%';

IF @ck IS NOT NULL
    EXEC('ALTER TABLE dbo.orders DROP CONSTRAINT [' + @ck + ']; ' +
         'ALTER TABLE dbo.orders ADD CONSTRAINT CK_orders_payment_method ' +
         'CHECK (payment_method IN (''CARD'',''COD'',''PRE_ORDER''));');
GO

-- 4) Fish products (only added when the products table is empty)
--    category_id: 1 = Goldfish, 2 = Discus, 3 = Betta, 4 = Guppy
IF NOT EXISTS (SELECT 1 FROM dbo.products)
BEGIN
    INSERT INTO dbo.products
        (category_id, name, description, price, product_type, stock_quantity,
         size, water_temp, ph_level, care_level, is_active)
    VALUES
        (1, 'Pearlscale Goldfish',
            'Premium pearlscale goldfish with beautiful round scales.',
            450.00, 'QUANTITY', 20, 'Small', '20-23 C', '6.5-7.5', 'EASY', 1),
        (2, 'Golden Checkerboard Discus',
            'Beautiful golden checkerboard discus for premium aquariums.',
            2250.00, 'QUANTITY', 10, 'Medium', '28-30 C', '6.0-7.0', 'HARD', 1),
        (3, 'Black Crowntail Betta',
            'Elegant black crowntail betta with distinctive spiked fins.',
            1100.00, 'QUANTITY', 15, 'Small', '24-28 C', '6.5-7.5', 'MEDIUM', 1),
        (4, 'Red Mosaic Guppy Pair',
            'Colourful red mosaic guppy pair for freshwater aquariums.',
            500.00, 'QUANTITY', 30, 'Small', '22-28 C', '6.8-7.8', 'EASY', 1);
END
GO

-- Check
SELECT id, category_id, name, price, stock_quantity, is_active FROM dbo.products;
GO
