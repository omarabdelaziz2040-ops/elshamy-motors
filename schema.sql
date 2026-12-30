-- D1 schema + seed for the Cloudflare migration. Generated from the app database.

CREATE TABLE cars (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,
  make          TEXT    NOT NULL,
  model         TEXT    NOT NULL,
  trim          TEXT,
  year          INTEGER,
  price         INTEGER,
  price_note    TEXT,
  down_type     TEXT,
  down_value    INTEGER,
  finance_rate  REAL,
  finance_years INTEGER,
  condition     TEXT    NOT NULL DEFAULT 'used',
  km            INTEGER,
  transmission  TEXT    NOT NULL DEFAULT 'automatic',
  fuel          TEXT    NOT NULL DEFAULT 'petrol',
  engine_cc     INTEGER,
  color         TEXT,
  area          TEXT,
  body_type     TEXT,
  seats         INTEGER,
  features      TEXT,
  description   TEXT,
  status        TEXT    NOT NULL DEFAULT 'available',
  featured      INTEGER NOT NULL DEFAULT 0,
  views         INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  sold_at       TEXT
);

CREATE TABLE car_photos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id     INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  filename   TEXT    NOT NULL,
  is_main    INTEGER NOT NULL DEFAULT 0,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL
);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE admins (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT NOT NULL UNIQUE,
  pass_hash  TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- cars (21 rows)
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (1, 'C-1001', 'هوندا', 'Gold Wing GL1800', '30th Anniversary', 2005, 500000, 'سعر تقديري — مفيش مقارن في مصر', '', NULL, NULL, NULL, 'used', 55000, 'automatic', 'petrol', 1832, '', 'المقطم، القاهرة', 'moto', 2, 'مثبت سرعة، نظام صوت، شنطة خلفية، 1832 سي سي', 'موتوسيكل Gold Wing نسخة الذكرى الثلاثين، 1832 سي سي، بحالة ممتازة ومعمول له صيانة كاملة.', 'available', 0, 0, '2026-12-27T01:16:37.912Z', '2026-12-27T01:16:37.912Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (2, 'C-1002', 'سيات', 'Ibiza', 'FR & Edge فئة جديدة', 2026, 1199000, '', 'percent', 10, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1000, '', 'المقطم، القاهرة', 'hatchback', 5, 'زيرو، كل الفئات متوفرة، ضمان الوكيل', 'سيات إبيزا موديل ٢٠٢٦ بعد الفيس ليفت، فئات FR و Edge متوفرة بألوان مختلفة. التقسيط متاح بمقدم ١٠٪.', 'available', 0, 0, '2026-12-29T01:16:37.912Z', '2026-12-29T01:16:37.912Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (3, 'C-1003', 'ROX', 'ADAMAS', '', 2026, 4300000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'electric', NULL, '', 'المقطم، القاهرة', 'suv', 5, 'كهربائية بالكامل، 476 حصان، دفع رباعي، زيرو', 'روكس أداماس الكهربائية، ٤٧٦ حصان ودفع رباعي، تسليم فوري من المعرض.', 'available', 0, 0, '2026-12-28T01:16:37.912Z', '2026-12-28T01:16:37.912Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (4, 'C-1004', 'كوبرا', 'Leon', '', 2026, 1849000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1500, '', 'المقطم، القاهرة', 'hatchback', 5, 'زيرو، ضمان الوكيل، فئات متعددة', 'كوبرا ليون موديل ٢٠٢٦ زيرو، متوفرة بفئات وألوان مختلفة.', 'available', 0, 0, '2026-12-26T01:16:37.912Z', '2026-12-26T01:16:37.912Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (5, 'C-1005', 'فولكس فاجن', 'Tiguan', 'R-Line', 2026, 2590000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1400, '', 'المقطم، القاهرة', 'suv', 5, 'أعلى فئة، زيرو، ضمان الوكيل', 'تيجوان R-Line أعلى فئة موديل ٢٠٢٦، زيرو وبضمان الوكيل.', 'available', 0, 0, '2026-12-25T01:16:37.913Z', '2026-12-25T01:16:37.913Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (6, 'C-1006', 'شيري', 'Tiggo 8 Pro', '', 2026, 1475000, '', 'percent', 25, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1600, '', 'المقطم، القاهرة', 'suv', 7, '٧ مقاعد، زيرو، تقسيط بمقدم ٢٥٪', 'شيري تيجو ٨ برو ٧ مقاعد، موديل ٢٠٢٦ زيرو، متاح تقسيط بمقدم ٢٥٪.', 'available', 0, 0, '2026-12-24T01:16:37.913Z', '2026-12-24T01:16:37.913Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (7, 'C-1007', 'كوبرا', 'Terramar & Formentor', '', 2026, 2399000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1500, '', 'المقطم، القاهرة', 'suv', 5, 'زيرو، ضمان الوكيل، فئات متعددة', 'كوبرا تيرامار وفورمنتور موديل ٢٠٢٦، زيرو ومتوفرة بفئات مختلفة.', 'available', 0, 0, '2026-12-23T01:16:37.913Z', '2026-12-23T01:16:37.913Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (8, 'C-1008', 'مرسيدس', 'C200', 'AMG', 2023, 3100000, '', '', NULL, NULL, NULL, 'used', 40000, 'automatic', 'petrol', 1500, '', 'المقطم، القاهرة', 'sedan', 5, 'باكدج AMG، حالة ممتازة، صيانة منتظمة', 'مرسيدس C200 AMG موديل ٢٠٢٣، ٤٠ ألف كم، بحالة ممتازة.', 'available', 0, 0, '2026-12-22T01:16:37.913Z', '2026-12-22T01:16:37.913Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (9, 'C-1009', 'بي واي دي', 'Song Plus', '', 2025, 1550000, '', '', NULL, NULL, NULL, 'new', NULL, 'automatic', 'hybrid', NULL, '', 'المقطم، القاهرة', 'suv', 5, 'هايبرد، زيرو', 'بي واي دي سونج بلس موديل ٢٠٢٥، زيرو، متوفرة في المعرض.', 'available', 0, 0, '2026-12-21T01:16:37.913Z', '2026-12-21T01:16:37.913Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (10, 'C-1010', 'مرسيدس', 'GLE 450', '', NULL, 5850000, 'سعر تقديري — يتأكد لو الموديل 2025', '', NULL, NULL, NULL, 'used', NULL, 'automatic', 'petrol', 3000, '', 'المقطم، القاهرة', 'suv', 5, 'دفع رباعي، فئة عالية', 'مرسيدس GLE 450 مستعملة، موجودة في المعرض للاستفسار عن التفاصيل.', 'available', 0, 0, '2026-12-20T01:16:37.914Z', '2026-12-20T01:16:37.914Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (11, 'C-1011', 'بي إم دبليو', '318i', '', 2018, 1300000, '', '', NULL, NULL, NULL, 'used', 70000, 'automatic', 'petrol', 1600, '', 'المقطم، القاهرة', 'sedan', 5, 'دهان المصنع، رخصة سنتين', 'بي إم دبليو 318i موديل ٢٠١٨، ٧٠ ألف كم، دهان المصنع والرخصة سارية سنتين.', 'available', 0, 0, '2026-12-19T01:16:37.914Z', '2026-12-19T01:16:37.914Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (12, 'C-1012', 'مرسيدس', 'CLA 180', 'AMG', 2019, 1500000, '', 'amount', 500000, NULL, NULL, 'used', NULL, 'automatic', 'petrol', 1600, '', 'المقطم، القاهرة', 'sedan', 5, 'باكدج AMG، تقسيط متاح', 'مرسيدس CLA 180 AMG موديل ٢٠١٩، متاحة بالتقسيط بمقدم ٥٠٠ ألف جنيه.', 'available', 0, 0, '2026-12-18T01:16:37.914Z', '2026-12-18T01:16:37.914Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (13, 'C-1013', 'هيونداي', 'Elantra AD', '', 2020, 880000, '', '', NULL, NULL, NULL, 'used', 145000, 'automatic', 'petrol', 1600, '', 'المقطم، القاهرة', 'sedan', 5, 'دهان المصنع', 'هيونداي إلنترا AD موديل ٢٠٢٠، ١٤٥ ألف كم، دهان المصنع.', 'available', 0, 0, '2026-12-17T01:16:37.915Z', '2026-12-17T01:16:37.915Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (14, 'C-1014', 'سيات', 'Toledo', '', 2016, 380000, '', '', NULL, NULL, NULL, 'used', 230000, 'automatic', 'petrol', 1600, '', 'المقطم، القاهرة', 'sedan', 5, '', 'سيات توليدو موديل ٢٠١٦، ٢٣٠ ألف كم، بسعر معلن ٣٨٠ ألف جنيه.', 'available', 0, 0, '2026-12-16T01:16:37.915Z', '2026-12-16T01:16:37.915Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (15, 'C-1015', 'أوبل', 'Grandland', 'Top Line', 2026, 1950000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1200, '', 'المقطم، القاهرة', 'suv', 5, 'أعلى فئة، زيرو، ضمان الوكيل', 'أوبل جراندلاند Top Line موديل ٢٠٢٦، زيرو.', 'available', 0, 0, '2026-12-15T01:16:37.915Z', '2026-12-15T01:16:37.915Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (16, 'C-1016', 'مرسيدس', 'E200', 'Designo', 2025, 5570000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 2000, '', 'المقطم، القاهرة', 'sedan', 5, 'بانوراما، شاشة HUD، كاميرا ٣٦٠، زيرو', 'مرسيدس E200 ديزاينو موديل ٢٠٢٥، بانوراما و HUD وكاميرا ٣٦٠، زيرو.', 'available', 0, 0, '2026-12-14T01:16:37.915Z', '2026-12-14T01:16:37.915Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (17, 'C-1017', 'بروتون', 'Saga', '', 2026, 685000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1300, '', 'المقطم، القاهرة', 'sedan', 5, 'زيرو، ضمان الوكيل', 'بروتون ساجا موديل ٢٠٢٦ زيرو، متوفرة في المعرض.', 'available', 0, 0, '2026-12-13T01:16:37.916Z', '2026-12-13T01:16:37.916Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (18, 'C-1018', 'سيات', 'Ibiza', 'FR', 2025, 1220000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1000, '', 'المقطم، القاهرة', 'hatchback', 5, 'فئة FR، زيرو', 'سيات إبيزا FR موديل ٢٠٢٥ زيرو.', 'available', 0, 0, '2026-12-12T01:16:37.916Z', '2026-12-12T01:16:37.916Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (19, 'C-1019', 'بي إم دبليو', 'X1', 'M-Sport', 2025, 2990000, '', '', NULL, NULL, NULL, 'used', 18500, 'automatic', 'petrol', 1500, '', 'المقطم، القاهرة', 'suv', 5, 'ضمان الوكيل، باكدج M-Sport', 'بي إم دبليو X1 M-Sport موديل ٢٠٢٥، ١٨٬٥٠٠ كم بس، وبضمان الوكيل.', 'available', 0, 0, '2026-12-11T01:16:37.916Z', '2026-12-11T01:16:37.916Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (20, 'C-1020', 'مرسيدس', 'A200', '', 2024, 2990000, '', '', NULL, NULL, NULL, 'used', NULL, 'automatic', 'petrol', 1300, '', 'المقطم، القاهرة', 'hatchback', 5, 'باكدج AMG', 'مرسيدس A200 موديل ٢٠٢٤ بباكدج AMG.', 'available', 0, 0, '2026-12-10T01:16:37.916Z', '2026-12-10T01:16:37.916Z', NULL);
INSERT INTO cars (id, code, make, model, trim, year, price, price_note, down_type, down_value, finance_rate, finance_years, condition, km, transmission, fuel, engine_cc, color, area, body_type, seats, features, description, status, featured, views, created_at, updated_at, sold_at) VALUES (21, 'C-1021', 'سيات', 'Leon', '', 2025, 1474000, '', '', NULL, NULL, NULL, 'new', 0, 'automatic', 'petrol', 1500, '', 'المقطم، القاهرة', 'hatchback', 5, 'زيرو، ضمان الوكيل', 'سيات ليون موديل ٢٠٢٥ زيرو.', 'available', 0, 0, '2026-12-09T01:16:37.916Z', '2026-12-09T01:16:37.916Z', NULL);

-- car_photos (26 rows)
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (1, 1, 'seed-elshamy-01-goldwing-1.jpg', 1, 0, '2026-12-30T01:16:37.912Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (2, 2, 'seed-elshamy-02-ibiza-2026-1.jpg', 1, 0, '2026-12-30T01:16:37.912Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (3, 3, 'seed-elshamy-03-rox-adamas-1.jpg', 1, 0, '2026-12-30T01:16:37.912Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (4, 4, 'seed-elshamy-04-cupra-leon-1.jpg', 1, 0, '2026-12-30T01:16:37.913Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (5, 5, 'seed-elshamy-05-tiguan-1.jpg', 1, 0, '2026-12-30T01:16:37.913Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (6, 6, 'seed-elshamy-06-tiggo-8-pro-1.jpg', 1, 0, '2026-12-30T01:16:37.913Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (7, 7, 'seed-elshamy-07-terramar-formentor-1.jpg', 1, 0, '2026-12-30T01:16:37.913Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (8, 8, 'seed-elshamy-08-c200-amg-1.jpg', 1, 0, '2026-12-30T01:16:37.913Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (9, 9, 'seed-elshamy-09-byd-song-plus-1.jpg', 1, 0, '2026-12-30T01:16:37.914Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (10, 10, 'seed-elshamy-11-gle-450-1.jpg', 1, 0, '2026-12-30T01:16:37.914Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (11, 11, 'seed-elshamy-12-bmw-318i-1.jpg', 1, 0, '2026-12-30T01:16:37.914Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (12, 12, 'seed-elshamy-13-cla-180-amg-1.jpg', 1, 0, '2026-12-30T01:16:37.915Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (13, 13, 'seed-elshamy-15-elantra-ad-1.jpg', 1, 0, '2026-12-30T01:16:37.915Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (14, 14, 'seed-elshamy-16-toledo-1.jpg', 1, 0, '2026-12-30T01:16:37.915Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (15, 15, 'seed-elshamy-17-grandland-1.jpg', 1, 0, '2026-12-30T01:16:37.915Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (16, 16, 'seed-elshamy-18-e200-designo-1.jpg', 1, 0, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (17, 17, 'seed-elshamy-19-proton-saga-1.jpg', 1, 0, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (18, 17, 'seed-elshamy-19-proton-saga-2.jpg', 0, 1, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (19, 18, 'seed-elshamy-20-ibiza-2025-1.jpg', 1, 0, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (20, 18, 'seed-elshamy-20-ibiza-2025-2.jpg', 0, 1, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (21, 19, 'seed-elshamy-21-bmw-x1-1.jpg', 1, 0, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (22, 19, 'seed-elshamy-21-bmw-x1-2.jpg', 0, 1, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (23, 20, 'seed-elshamy-22-a200-1.jpg', 1, 0, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (24, 20, 'seed-elshamy-22-a200-2.jpg', 0, 1, '2026-12-30T01:16:37.916Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (25, 21, 'seed-elshamy-23-leon-2025-1.jpg', 1, 0, '2026-12-30T01:16:37.917Z');
INSERT INTO car_photos (id, car_id, filename, is_main, position, created_at) VALUES (26, 21, 'seed-elshamy-23-leon-2025-2.jpg', 0, 1, '2026-12-30T01:16:37.917Z');

-- settings (2 rows)
INSERT INTO settings (key, value) VALUES ('logo', 'logo-elshamy.jpg');
INSERT INTO settings (key, value) VALUES ('hero_image', 'hero-elshamy.jpg');

-- admins (1 rows)
INSERT INTO admins (id, username, pass_hash, created_at) VALUES (1, 'admin', 'scrypt$16384$760P698H9S4fIdvoqyJhzA==$JGyHYcDdZ3fmyUE1h0t2TJEOubAQ9QzmjZth79dXK9z286FcU/p8/u8mJCVmfrUy1DEx3d5n4rlY0jWa8RMtaA==', '2026-12-30T01:16:37.910Z');

