
INSERT INTO department_areas (department_id, area_id)
SELECT d.id, a.id
FROM departments d
JOIN areas a ON
    (
        a.name = 'Ground Area'
        AND d.name IN (
            'Yarn Dyeing',
            'Dyeing',
            'Dyeing Finishing',
            'ETP',
            'Chemical Store',
            'Boiler'
        )
    )
    OR
    (
        a.name = 'Old Building Area'
        AND d.name IN (
            'FFS',
            'FID',
            'Mechanical / Electrical',
            'Circular / Flat Knitting',
            'Finishing',
            'Sewing'
        )
    )
    OR
    (
        a.name = 'New Building Area'
        AND d.name IN (
            'Press',
            'Printing',
            'Induction Store',
            'Admin',
            'Dosing Plant',
            'Stain Removing',
            'Hand Wash',
            'Garment Wet Processing',
            'Boiler'
        )
    )
ON CONFLICT (department_id, area_id) DO NOTHING;
