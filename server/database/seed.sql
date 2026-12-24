
INSERT INTO departments (name)
VALUES
('Yarn Dyeing'),
('Dyeing'),
('Dyeing Finishing'),
('ETP'),
('Chemical Store'),
('FFS'),
('FID'),
('Boiler'),
('Mechanical / Electrical'),
('Garment Wet Processing'),
('Circular / Flat Knitting'),
('Finishing'),
('Sewing'),
('Press'),
('Printing'),
('Induction Store'),
('Admin'),
('Dosing Plant'),
('Stain Removing'),
('Hand Wash')
ON CONFLICT (name) DO NOTHING;
