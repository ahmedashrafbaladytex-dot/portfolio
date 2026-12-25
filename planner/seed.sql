-- البيانات المعروفة من ملف المصنع بس. الـ NULL = لسه محتاج رقم حقيقي (TBD).
insert into machines (machine_id, heads, head_spacing_cm, max_width_cm, max_height_cm) values
  ('EMB-A1', 6, 40, 100, 100)
on conflict do nothing;

insert into skus (sku_code, brand, category, color_code, lace_sku, box_size) values
  ('LAVA_BED_CREAM_01',    'Lava',            'ملايات',  'CREAM',      null,   '50x35'),
  ('LAVA_COV_SAGE_01',     'Lava',            'كوفرتات', 'SAGE',       null,   '60x40x20'),
  ('OWH_TOWEL_OFFW_01',    'Off White House', 'مناشف',   'OFF_WHITE',  'NONE', '15x25x10'),
  ('LAVAKIDS_SET_PINK_01', 'LAVA KIDS',       'ملايات',  'DUSTY_PINK', null,   '50x35')
on conflict do nothing;
