USE aquaworld;
GO

-- 1) The DeliveryZone entity expects an is_active column, but the
--    original delivery_zones table does not have one. Add it if missing.
IF COL_LENGTH('dbo.delivery_zones', 'is_active') IS NULL
BEGIN
    ALTER TABLE dbo.delivery_zones
    ADD is_active BIT NOT NULL
        CONSTRAINT DF_delivery_zones_is_active DEFAULT 1;
END
GO

-- 2) Make an account an admin.
--    First register that account on the website, then put its email here.
UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-email@example.com';
GO

-- Check the result
SELECT id, name, email, role FROM users;
GO
