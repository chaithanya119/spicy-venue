-- ============================================================
--  THE SPICY VENUE – Complete Database Schema
--  Engine : MySQL 8.0+
--  Usage  : mysql -u root -p < database/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS spicy_venue
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE spicy_venue;

-- ── Categories ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  icon       VARCHAR(10)  DEFAULT '🍽️',
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO categories (name, icon) VALUES
  ('Tiffins','🥣'), ('Main Course','🍛'), ('Beverages','🥤');

-- ── Menu Items ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS menu_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  category_id  INT            NOT NULL,
  name         VARCHAR(150)   NOT NULL,
  description  TEXT,
  price        DECIMAL(8,2)   NOT NULL,
  is_veg       TINYINT(1)     DEFAULT 1,
  image_url    VARCHAR(600),
  is_available TINYINT(1)     DEFAULT 1,
  created_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

INSERT INTO menu_items (category_id, name, description, price, is_veg, image_url) VALUES
(1,'Idli Sambar','Soft steamed idlis with spicy sambar & chutneys',60.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Idli_Sambar.jpg/640px-Idli_Sambar.jpg'),
(1,'Masala Dosa','Crispy dosa with spiced potato filling',80.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Masala_Dosa.jpg/640px-Masala_Dosa.jpg'),
(1,'Upma','Semolina breakfast dish with vegetables & mustard',50.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Upma.jpg/640px-Upma.jpg'),
(1,'Vada Sambar','Crispy medu vada dipped in hot sambar',70.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Medu_Vada.jpg/640px-Medu_Vada.jpg'),
(1,'Pongal','Rice & moong dal cooked with pepper & ghee',65.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Ven_pongal.jpg/640px-Ven_pongal.jpg'),
(1,'Pesarattu','Green moong dal crepe with ginger chutney',75.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Pesarattu.jpg/640px-Pesarattu.jpg'),
(2,'Hyderabadi Biryani','Aromatic basmati rice slow cooked with spices',220.00,0,'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Hyderabadi_dum_biryani.jpg/640px-Hyderabadi_dum_biryani.jpg'),
(2,'Veg Biryani','Fragrant rice with seasonal vegetables & saffron',160.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Biryani_Home.jpg/640px-Biryani_Home.jpg'),
(2,'Rasam Rice','Tangy pepper rasam served with steamed rice',100.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Rasam_rice.jpg/640px-Rasam_rice.jpg'),
(2,'Curd Rice','Creamy yogurt rice with mustard & curry leaves',80.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f4/Curd_rice.jpg/640px-Curd_rice.jpg'),
(2,'Fish Curry + Rice','Coastal style fish curry with steamed rice',180.00,0,'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Kerala_fish_curry.jpg/640px-Kerala_fish_curry.jpg'),
(2,'Paneer Butter Masala','Rich tomato-cream gravy with soft paneer cubes',150.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Paneer_butter_masala.jpg/640px-Paneer_butter_masala.jpg'),
(3,'Filter Coffee','Freshly brewed South Indian filter decoction',30.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Filter_coffee_2.jpg/640px-Filter_coffee_2.jpg'),
(3,'Mango Lassi','Chilled alphonso mango blended with sweet curd',60.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Mango_Lassi.jpg/640px-Mango_Lassi.jpg'),
(3,'Masala Chai','Spiced ginger tea with cardamom & cinnamon',25.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Chai_Indian_tea.jpg/640px-Chai_Indian_tea.jpg'),
(3,'Buttermilk','Salted spiced buttermilk – a digestive classic',20.00,1,'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Lassi_glass.jpg/640px-Lassi_glass.jpg');

-- ── Orders ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  customer_name  VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(20),
  total_amount   DECIMAL(10,2) NOT NULL,
  gst_amount     DECIMAL(10,2) DEFAULT 0,
  status         ENUM('pending','preparing','ready','delivered','cancelled') DEFAULT 'pending',
  payment_method VARCHAR(50)  DEFAULT 'cash',
  payment_status ENUM('pending','paid','failed') DEFAULT 'pending',
  txn_id         VARCHAR(100),
  table_number   VARCHAR(10),
  notes          TEXT,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Order Items ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT           NOT NULL,
  menu_item_id INT           NOT NULL,
  item_name    VARCHAR(150)  NOT NULL,
  quantity     INT           NOT NULL DEFAULT 1,
  unit_price   DECIMAL(8,2)  NOT NULL,
  subtotal     DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id)     REFERENCES orders(id)     ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE RESTRICT
);

-- ── Bookings ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  email         VARCHAR(200),
  guest_count   INT          NOT NULL DEFAULT 2,
  booking_date  DATE         NOT NULL,
  booking_time  VARCHAR(20)  NOT NULL,
  special_notes TEXT,
  status        ENUM('confirmed','cancelled','completed') DEFAULT 'confirmed',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Admin Users ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(256) NOT NULL,
  role          ENUM('admin','staff') DEFAULT 'staff',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Default: admin / admin1234
INSERT INTO admin_users (username, password_hash, role) VALUES
  ('admin','pbkdf2:sha256:260000$salty$e3af111ecf63d10b1cc07f1a0b5f0da7c5e5c3e6def99c8fe8d4c789a2fe0c1f','admin');

-- ── Payments ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  order_id         INT           NOT NULL,
  amount           DECIMAL(10,2) NOT NULL,
  method           VARCHAR(50)   NOT NULL,
  txn_id           VARCHAR(100)  NOT NULL,
  status           ENUM('success','failed','pending') DEFAULT 'pending',
  gateway_response TEXT,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ── Demo seed data ───────────────────────────────────────
INSERT INTO orders (customer_name,customer_phone,total_amount,gst_amount,status,payment_method,payment_status,txn_id) VALUES
  ('Arjun Sharma','9876543210',231.00,11.00,'preparing','upi','paid','TXN00000001'),
  ('Priya Reddy','9123456780',294.00,14.00,'ready','card','paid','TXN00000002'),
  ('Rahul Kumar','9988776655',189.00,9.00,'pending','cash','pending',NULL);

INSERT INTO order_items (order_id,menu_item_id,item_name,quantity,unit_price,subtotal) VALUES
  (1,2,'Masala Dosa',2,80.00,160.00),(1,13,'Filter Coffee',2,30.00,60.00),
  (2,7,'Hyderabadi Biryani',1,220.00,220.00),(2,14,'Mango Lassi',1,60.00,60.00),
  (3,1,'Idli Sambar',3,60.00,180.00);

INSERT INTO bookings (customer_name,phone,guest_count,booking_date,booking_time,status) VALUES
  ('Arjun Sharma','9876543210',4,CURDATE(),'7:30 PM','confirmed'),
  ('Priya Reddy','9123456780',2,CURDATE(),'8:00 PM','confirmed');
