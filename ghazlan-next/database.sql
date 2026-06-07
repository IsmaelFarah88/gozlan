-- Ghazlan Net - ISP Management System
-- Database Schema

CREATE DATABASE IF NOT EXISTS ghazlan_net;
USE ghazlan_net;

-- Users table (all roles: admin, employee, agent, subscriber)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'employee', 'agent', 'subscriber') NOT NULL DEFAULT 'subscriber',
  phone VARCHAR(20),
  email VARCHAR(100),
  wallet_balance DECIMAL(12,2) DEFAULT 0.00,
  credit_limit DECIMAL(12,2) DEFAULT 0.00,
  commission_rate DECIMAL(5,2) DEFAULT 0.00,
  parent_agent_id INT DEFAULT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_agent_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Plans table (dynamic internet packages)
CREATE TABLE plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  price DECIMAL(12,2) NOT NULL,
  speed_limit VARCHAR(50),
  mikrotik_profile VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- MikroTik servers table (multi-server support)
CREATE TABLE mikrotik_servers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  host VARCHAR(100) NOT NULL DEFAULT '192.168.1.30',
  port INT DEFAULT 8728,
  username VARCHAR(50) NOT NULL DEFAULT 'admin',
  password VARCHAR(100) DEFAULT '',
  type ENUM('pppoe','hotspot','both') NOT NULL DEFAULT 'both',
  location VARCHAR(100) DEFAULT '',
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Subscribers table (ISP clients linked to users)
CREATE TABLE subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  mikrotik_server_id INT DEFAULT NULL,
  plan_id INT DEFAULT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  fullname VARCHAR(100),
  phone VARCHAR(20),
  national_id VARCHAR(50),
  birth_date DATE,
  expiry_date DATE,
  plan_name VARCHAR(20),
  price INT,
  status ENUM('active', 'expired') DEFAULT 'active',
  connection_type ENUM('pppoe', 'hotspot') DEFAULT 'pppoe',
  remaining_debt DECIMAL(12,2) DEFAULT 0.00,
  is_run_net TINYINT(1) DEFAULT 0,
  national_id_front VARCHAR(500) DEFAULT NULL,
  national_id_back VARCHAR(500) DEFAULT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (mikrotik_server_id) REFERENCES mikrotik_servers(id) ON DELETE SET NULL,
  FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL
);

-- Wallet transactions log
CREATE TABLE wallet_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type ENUM('credit', 'debit') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  balance_before DECIMAL(12,2) DEFAULT 0.00,
  balance_after DECIMAL(12,2) DEFAULT 0.00,
  description VARCHAR(255),
  reference_type VARCHAR(50),
  reference_id INT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Bills table
CREATE TABLE bills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  amount_paid DECIMAL(12,2) DEFAULT 0.00,
  status ENUM('pending', 'paid', 'cancelled') DEFAULT 'pending',
  due_date DATE,
  paid_at TIMESTAMP NULL,
  paid_by INT,
  paid_from ENUM('wallet', 'cash') DEFAULT 'wallet',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Conversations for chat
CREATE TABLE conversations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Conversation participants
CREATE TABLE conversation_participants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  user_id INT NOT NULL,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_participant (conversation_id, user_id)
);

-- Chat messages
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  sender_id INT NOT NULL,
  message TEXT,
  file_url VARCHAR(500),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Notifications system
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  type VARCHAR(50) DEFAULT 'info',
  title VARCHAR(255),
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  link VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Payment requests (agent → admin approval workflow)
CREATE TABLE payment_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT,
  subscriber_name VARCHAR(100),
  amount DECIMAL(12,2) NOT NULL,
  agent_id INT NOT NULL,
  agent_name VARCHAR(100),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  bill_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sales log (for daily/monthly reporting)
CREATE TABLE sales_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT NOT NULL,
  bill_id INT,
  subscriber_name VARCHAR(100),
  subscriber_username VARCHAR(50),
  plan_name VARCHAR(20),
  plan_price DECIMAL(12,2),
  amount_paid DECIMAL(12,2) NOT NULL,
  remaining_debt DECIMAL(12,2) DEFAULT 0,
  renewal_date DATE NOT NULL,
  paid_by INT,
  payment_method VARCHAR(20) DEFAULT 'wallet',
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Audit logs (admin activity tracking)
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  username VARCHAR(50) DEFAULT NULL,
  action VARCHAR(50),
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Settings table (system-wide configuration)
CREATE TABLE settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_phone VARCHAR(20) DEFAULT '',
  plan_2m_price INT DEFAULT 15000,
  plan_4m_price INT DEFAULT 20000,
  plan_6m_price INT DEFAULT 25000,
  plan_8m_price INT DEFAULT 30000,
  plan_16m_price INT DEFAULT 50000,
  plan_24m_price INT DEFAULT 70000,
  plan_30m_price INT DEFAULT 30000,
  plan_60m_price INT DEFAULT 50000,
  plan_120m_price INT DEFAULT 80000,
  mikrotik_host VARCHAR(100) DEFAULT '192.168.1.121',
  mikrotik_user VARCHAR(50) DEFAULT 'admin',
  mikrotik_pass VARCHAR(50) DEFAULT '123456',
  mikrotik_port INT DEFAULT 8728,
  whatsapp_gateway_url VARCHAR(500) DEFAULT '',
  whatsapp_gateway_token VARCHAR(255) DEFAULT '',
  landing_settings LONGTEXT NULL,
  broadcast_title VARCHAR(255) DEFAULT '',
  broadcast_message TEXT DEFAULT NULL,
  broadcast_active BOOLEAN DEFAULT FALSE,
  broadcast_target ENUM('all', 'subscribers', 'agents') DEFAULT 'all'
);

-- Map towers table
CREATE TABLE map_towers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  lat DOUBLE NOT NULL,
  lng DOUBLE NOT NULL,
  status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Map houses table
CREATE TABLE map_houses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  lat DOUBLE NOT NULL,
  lng DOUBLE NOT NULL,
  subscriber_id INT NULL,
  tower_id INT NULL,
  dish_model VARCHAR(100) DEFAULT NULL,
  signal_dbm INT DEFAULT NULL,
  status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE SET NULL,
  FOREIGN KEY (tower_id) REFERENCES map_towers(id) ON DELETE SET NULL
);

-- Offline payments requests
CREATE TABLE offline_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  receipt_image VARCHAR(500) DEFAULT NULL,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE
);

-- Support tickets table
CREATE TABLE support_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  assigned_employee_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscriber_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_employee_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Support ticket replies
CREATE TABLE ticket_replies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  sender_id INT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert default settings
INSERT INTO settings (id, admin_phone, plan_2m_price, plan_4m_price, plan_6m_price, plan_8m_price, plan_16m_price, plan_24m_price, plan_30m_price, plan_60m_price, plan_120m_price, mikrotik_host, mikrotik_user, mikrotik_pass, mikrotik_port)
VALUES (1, '0966655202', 15000, 20000, 25000, 30000, 50000, 70000, 30000, 50000, 80000, '192.168.1.121', 'admin', '123456', 8728);

-- Insert default admin user (password: admin123)
INSERT INTO users (username, password, full_name, role, phone, wallet_balance, is_active)
VALUES ('admin', '$2b$10$Hq.sLwCarqUTqxMav5DbROwTuBkZ4FWwI9azjSCt1gIXulHE7LbwC', 'المدير', 'admin', '0966655202', 100000.00, 1);
