-- U茄德扑酒馆 D1 数据库初始化脚本

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  english_name TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  ring_gauge INTEGER NOT NULL DEFAULT 0,
  length_mm INTEGER NOT NULL DEFAULT 0,
  strength TEXT NOT NULL DEFAULT '中等',
  flavor_notes TEXT,
  image_url TEXT,
  humidor_location TEXT NOT NULL DEFAULT 'A-01',
  stock_sticks INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  cost_price REAL NOT NULL DEFAULT 0,
  stick_price REAL NOT NULL DEFAULT 0,
  box_size INTEGER NOT NULL DEFAULT 10,
  box_price REAL NOT NULL DEFAULT 0,
  unit_label TEXT NOT NULL DEFAULT '支'
);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT '标准会员',
  default_discount_percent INTEGER NOT NULL DEFAULT 100,
  balance REAL NOT NULL DEFAULT 0,
  credit_tab REAL NOT NULL DEFAULT 0,
  credit_limit REAL NOT NULL DEFAULT 5000,
  locker_number TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
  pin TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sale_orders (
  id TEXT PRIMARY KEY,
  order_no TEXT NOT NULL,
  member_id TEXT,
  member_name TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  discount_percent INTEGER NOT NULL,
  discount_amount REAL NOT NULL,
  final_amount REAL NOT NULL,
  payment_method TEXT NOT NULL,
  note TEXT,
  operator TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stock_in_records (
  id TEXT PRIMARY KEY,
  batch_no TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity_input INTEGER NOT NULL,
  sticks_added INTEGER NOT NULL,
  unit_cost REAL NOT NULL,
  total_cost REAL NOT NULL,
  humidor_location TEXT NOT NULL,
  operator TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS member_ledger_records (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  type TEXT NOT NULL,
  amount REAL NOT NULL,
  note TEXT,
  operator TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS held_orders (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  member_id TEXT,
  discount_percent INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  items_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS poker_rankings (
  id TEXT PRIMARY KEY,
  month TEXT NOT NULL,
  player_name TEXT NOT NULL,
  points REAL NOT NULL DEFAULT 0,
  games_played INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  updated_at TEXT NOT NULL
);
