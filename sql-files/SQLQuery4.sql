USE aquaworld;
GO

UPDATE products
SET name = 'Pearlscale Goldfish',
    description = 'Premium pearlscale goldfish with beautiful round scales.',
    price = 450.00,
    size = 'Small',
    water_temp = '20-23 C',
    ph_level = '6.5-7.5',
    care_level = 'EASY'
WHERE id = 2;

UPDATE products
SET name = 'Golden Checkerboard Discus',
    description = 'Beautiful golden checkerboard discus for premium aquariums.',
    price = 2250.00,
    size = 'Medium',
    water_temp = '28-30 C',
    ph_level = '6.0-7.0',
    care_level = 'HARD'
WHERE id = 3;

UPDATE products
SET name = 'Black Crowntail Betta',
    description = 'Elegant black crowntail betta with distinctive spiked fins.',
    price = 1100.00,
    size = 'Small',
    water_temp = '24-28 C',
    ph_level = '6.5-7.5',
    care_level = 'MEDIUM'
WHERE id = 4;

UPDATE products
SET name = 'Red Mosaic Guppy Pair',
    description = 'Colourful red mosaic guppy pair for freshwater aquariums.',
    price = 500.00,
    size = 'Small',
    water_temp = '22-28 C',
    ph_level = '6.8-7.8',
    care_level = 'EASY'
WHERE id = 5;