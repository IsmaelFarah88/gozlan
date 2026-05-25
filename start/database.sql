CREATE DATABASE isp_manager;
USE isp_manager;

CREATE TABLE subscribers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(50) NOT NULL,
    fullname VARCHAR(100),
    phone VARCHAR(20),
    national_id VARCHAR(50),
    birth_date DATE,
    expiry_date DATE,
    plan_name VARCHAR(20),
    price INT,
    status ENUM('active', 'expired') DEFAULT 'active'
);