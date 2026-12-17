const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const retainlyDb = new Database(path.resolve(__dirname, 'retainly.db'));
const clientDb = new Database(path.resolve(__dirname, 'subscription_db.db'));

let sql = '-- ========================================================\n';
sql += '-- RETAINLY DECISION SUPPORT SYSTEM (DSS)\n';
sql += '-- COMPLETE MYSQL DATABASE DUMP & SEED SCRIPT\n';
sql += '-- Fully quoted identifiers for 100% MySQL 5.7 / 8.0+ / MariaDB compatibility\n';
sql += '-- ========================================================\n\n';

sql += 'SET FOREIGN_KEY_CHECKS = 0;\n';
sql += 'SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";\n\n';

// ----------------------------------------------------
// DATABASE 1: retainly_db
// ----------------------------------------------------
sql += '-- ========================================================\n';
sql += '-- DATABASE 1: retainly_db (Main Retainly DSS System)\n';
sql += '-- ========================================================\n';
sql += 'CREATE DATABASE IF NOT EXISTS `retainly_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n';
sql += 'USE `retainly_db`;\n\n';

// 1. USERS
sql += 'DROP TABLE IF EXISTS `USERS`;\n';
sql += `CREATE TABLE ` + '`USERS` (\n' +
  '  `user_id` INT AUTO_INCREMENT PRIMARY KEY,\n' +
  '  `name` VARCHAR(150) NOT NULL,\n' +
  '  `email` VARCHAR(191) NOT NULL UNIQUE,\n' +
  '  `password_hash` VARCHAR(255) NOT NULL,\n' +
  '  `role` VARCHAR(100) NOT NULL DEFAULT \'Business Owner\',\n' +
  '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 2. SUBSCRIPTION_PLANS
sql += 'DROP TABLE IF EXISTS `SUBSCRIPTION_PLANS`;\n';
sql += `CREATE TABLE ` + '`SUBSCRIPTION_PLANS` (\n' +
  '  `plan_id` INT AUTO_INCREMENT PRIMARY KEY,\n' +
  '  `plan_name` VARCHAR(100) NOT NULL,\n' +
  '  `plan_type` VARCHAR(100) NOT NULL,\n' +
  '  `monthly_price` DECIMAL(10,2) NOT NULL,\n' +
  '  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT \'Monthly\',\n' +
  '  `description` TEXT\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 3. CUSTOMERS
sql += 'DROP TABLE IF EXISTS `CUSTOMERS`;\n';
sql += `CREATE TABLE ` + '`CUSTOMERS` (\n' +
  '  `customer_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `user_id` INT,\n' +
  '  `customer_name` VARCHAR(150) NOT NULL,\n' +
  '  `email` VARCHAR(191) NOT NULL,\n' +
  '  `registration_date` DATE NOT NULL,\n' +
  '  `status` VARCHAR(50) NOT NULL DEFAULT \'Active\',\n' +
  '  INDEX `idx_cust_status` (`status`),\n' +
  '  FOREIGN KEY (`user_id`) REFERENCES `USERS`(`user_id`) ON DELETE SET NULL\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 4. SUBSCRIPTIONS
sql += 'DROP TABLE IF EXISTS `SUBSCRIPTIONS`;\n';
sql += `CREATE TABLE ` + '`SUBSCRIPTIONS` (\n' +
  '  `subscription_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `plan_id` INT NOT NULL,\n' +
  '  `start_date` DATE NOT NULL,\n' +
  '  `end_date` DATE,\n' +
  '  `subscription_tenure` INT NOT NULL DEFAULT 1,\n' +
  '  `subscription_status` VARCHAR(50) NOT NULL DEFAULT \'Active\',\n' +
  '  INDEX `idx_sub_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `CUSTOMERS`(`customer_id`) ON DELETE CASCADE,\n' +
  '  FOREIGN KEY (`plan_id`) REFERENCES `SUBSCRIPTION_PLANS`(`plan_id`)\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 5. PAYMENTS
sql += 'DROP TABLE IF EXISTS `PAYMENTS`;\n';
sql += `CREATE TABLE ` + '`PAYMENTS` (\n' +
  '  `payment_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `subscription_id` VARCHAR(50) NOT NULL,\n' +
  '  `payment_date` DATE NOT NULL,\n' +
  '  `amount` DECIMAL(10,2) NOT NULL,\n' +
  '  `payment_status` VARCHAR(50) NOT NULL DEFAULT \'Paid\',\n' +
  '  INDEX `idx_pay_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `CUSTOMERS`(`customer_id`) ON DELETE CASCADE,\n' +
  '  FOREIGN KEY (`subscription_id`) REFERENCES `SUBSCRIPTIONS`(`subscription_id`) ON DELETE CASCADE\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 6. USAGE_LOGS
sql += 'DROP TABLE IF EXISTS `USAGE_LOGS`;\n';
sql += `CREATE TABLE ` + '`USAGE_LOGS` (\n' +
  '  `usage_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `usage_date` DATE NOT NULL,\n' +
  '  `usage_frequency` INT NOT NULL DEFAULT 0,\n' +
  '  `activity_level` VARCHAR(50) NOT NULL DEFAULT \'Medium\',\n' +
  '  `engagement_score` DECIMAL(5,2) NOT NULL DEFAULT 0.00,\n' +
  '  INDEX `idx_usg_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `CUSTOMERS`(`customer_id`) ON DELETE CASCADE\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 7. CUSTOMER_SEGMENTS
sql += 'DROP TABLE IF EXISTS `CUSTOMER_SEGMENTS`;\n';
sql += `CREATE TABLE ` + '`CUSTOMER_SEGMENTS` (\n' +
  '  `segment_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `segment_name` VARCHAR(50) NOT NULL,\n' +
  '  `segment_reason` TEXT,\n' +
  '  `calculated_at` DATETIME DEFAULT CURRENT_TIMESTAMP,\n' +
  '  INDEX `idx_seg_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `CUSTOMERS`(`customer_id`) ON DELETE CASCADE\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 8. PRICING_RECOMMENDATIONS
sql += 'DROP TABLE IF EXISTS `PRICING_RECOMMENDATIONS`;\n';
sql += `CREATE TABLE ` + '`PRICING_RECOMMENDATIONS` (\n' +
  '  `recommendation_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `segment_id` VARCHAR(50),\n' +
  '  `recommendation_type` VARCHAR(100) NOT NULL,\n' +
  '  `discount_rate` DECIMAL(5,2) NOT NULL DEFAULT 0.00,\n' +
  '  `recommended_price` DECIMAL(10,2) NOT NULL,\n' +
  '  `rationale` TEXT,\n' +
  '  `status` VARCHAR(50) DEFAULT \'Pending\',\n' +
  '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,\n' +
  '  INDEX `idx_rec_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `CUSTOMERS`(`customer_id`) ON DELETE CASCADE,\n' +
  '  FOREIGN KEY (`segment_id`) REFERENCES `CUSTOMER_SEGMENTS`(`segment_id`) ON DELETE SET NULL\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 9. REVENUE_SIMULATIONS
sql += 'DROP TABLE IF EXISTS `REVENUE_SIMULATIONS`;\n';
sql += `CREATE TABLE ` + '`REVENUE_SIMULATIONS` (\n' +
  '  `simulation_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `recommendation_id` VARCHAR(50),\n' +
  '  `simulation_name` VARCHAR(150),\n' +
  '  `estimated_revenue` DECIMAL(12,2) NOT NULL,\n' +
  '  `estimated_retention_rate` DECIMAL(5,2) NOT NULL,\n' +
  '  `loyal_discount` DECIMAL(5,2) DEFAULT 15.00,\n' +
  '  `at_risk_discount` DECIMAL(5,2) DEFAULT 25.00,\n' +
  '  `new_user_discount` DECIMAL(5,2) DEFAULT 10.00,\n' +
  '  `win_back_discount` DECIMAL(5,2) DEFAULT 30.00,\n' +
  '  `base_price_adjustment` DECIMAL(5,2) DEFAULT 0.00,\n' +
  '  `baseline_revenue` DECIMAL(12,2) DEFAULT 0.00,\n' +
  '  `net_clv_impact` DECIMAL(12,2) DEFAULT 0.00,\n' +
  '  `leakage_prevented` DECIMAL(12,2) DEFAULT 0.00,\n' +
  '  `simulation_date` DATETIME DEFAULT CURRENT_TIMESTAMP\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 10. REPORTS
sql += 'DROP TABLE IF EXISTS `REPORTS`;\n';
sql += `CREATE TABLE ` + '`REPORTS` (\n' +
  '  `report_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `user_id` INT,\n' +
  '  `report_type` VARCHAR(150) NOT NULL,\n' +
  '  `generated_date` DATETIME DEFAULT CURRENT_TIMESTAMP,\n' +
  '  `report_file_path` VARCHAR(255),\n' +
  '  FOREIGN KEY (`user_id`) REFERENCES `USERS`(`user_id`) ON DELETE SET NULL\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 11. DATA_SOURCES (All keywords like ssl, host, port backtick-quoted!)
sql += 'DROP TABLE IF EXISTS `DATA_SOURCES`;\n';
sql += `CREATE TABLE ` + '`DATA_SOURCES` (\n' +
  '  `source_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `source_name` VARCHAR(150) NOT NULL,\n' +
  '  `source_type` VARCHAR(50) NOT NULL DEFAULT \'MySQL\',\n' +
  '  `host` VARCHAR(150) DEFAULT \'localhost\',\n' +
  '  `port` INT DEFAULT 3306,\n' +
  '  `database_name` VARCHAR(100) DEFAULT \'subscription_db\',\n' +
  '  `username` VARCHAR(100) DEFAULT \'root\',\n' +
  '  `password` VARCHAR(100),\n' +
  '  `ssl` TINYINT DEFAULT 1,\n' +
  '  `selected_tables` TEXT,\n' +
  '  `column_mappings` TEXT,\n' +
  '  `sync_frequency` VARCHAR(100) DEFAULT \'Real-Time / Every 30 Seconds\',\n' +
  '  `sync_time` VARCHAR(50) DEFAULT \'12:00 AM\',\n' +
  '  `import_mode` VARCHAR(100) DEFAULT \'New records and updates only\',\n' +
  '  `api_key` VARCHAR(100) DEFAULT \'ret_live_a89f92c10b54e7e9\',\n' +
  '  `status` VARCHAR(50) DEFAULT \'Connected\',\n' +
  '  `last_sync_at` DATETIME,\n' +
  '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

// 12. LIVE_SYNC_LOGS
sql += 'DROP TABLE IF EXISTS `LIVE_SYNC_LOGS`;\n';
sql += `CREATE TABLE ` + '`LIVE_SYNC_LOGS` (\n' +
  '  `log_id` INT AUTO_INCREMENT PRIMARY KEY,\n' +
  '  `source_type` VARCHAR(50) NOT NULL,\n' +
  '  `event_name` VARCHAR(100) NOT NULL,\n' +
  '  `customer_id` VARCHAR(50),\n' +
  '  `customer_name` VARCHAR(150),\n' +
  '  `message` TEXT NOT NULL,\n' +
  '  `status` VARCHAR(50) DEFAULT \'SUCCESS\',\n' +
  '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

function dumpInserts(database, tableName, targetTable = tableName) {
  const rows = database.prepare(`SELECT * FROM ${tableName}`).all();
  if (rows.length === 0) return '';
  let out = `-- Seed \`${targetTable}\` (${rows.length} rows)\n`;
  const cols = Object.keys(rows[0]);
  const backtickedCols = cols.map(c => '`' + c + '`').join(', ');
  out += `INSERT INTO \`${targetTable}\` (${backtickedCols}) VALUES\n`;
  const valLines = rows.map(r => {
    const vals = cols.map(c => {
      const v = r[c];
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'number') return v;
      return `'${String(v).replace(/'/g, "\\'")}'`;
    });
    return `  (${vals.join(', ')})`;
  });
  out += valLines.join(',\n') + ';\n\n';
  return out;
}

// Dump records from retainlyDb
sql += dumpInserts(retainlyDb, 'USERS');
sql += dumpInserts(retainlyDb, 'SUBSCRIPTION_PLANS');
sql += dumpInserts(retainlyDb, 'CUSTOMERS');
sql += dumpInserts(retainlyDb, 'SUBSCRIPTIONS');
sql += dumpInserts(retainlyDb, 'PAYMENTS');
sql += dumpInserts(retainlyDb, 'USAGE_LOGS');
sql += dumpInserts(retainlyDb, 'CUSTOMER_SEGMENTS');
sql += dumpInserts(retainlyDb, 'PRICING_RECOMMENDATIONS');
sql += dumpInserts(retainlyDb, 'REVENUE_SIMULATIONS');
sql += dumpInserts(retainlyDb, 'REPORTS');
sql += dumpInserts(retainlyDb, 'DATA_SOURCES');
sql += dumpInserts(retainlyDb, 'LIVE_SYNC_LOGS');

// ----------------------------------------------------
// DATABASE 2: subscription_db (Simulated Client SaaS DB)
// ----------------------------------------------------
sql += '-- ========================================================\n';
sql += '-- DATABASE 2: subscription_db (Simulated Client SaaS Database)\n';
sql += '-- ========================================================\n';
sql += 'CREATE DATABASE IF NOT EXISTS `subscription_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n';
sql += 'USE `subscription_db`;\n\n';

sql += 'DROP TABLE IF EXISTS `client_payments`;\n';
sql += 'DROP TABLE IF EXISTS `client_subscriptions`;\n';
sql += 'DROP TABLE IF EXISTS `client_customers`;\n';
sql += 'DROP TABLE IF EXISTS `client_plans`;\n\n';

sql += `CREATE TABLE ` + '`client_plans` (\n' +
  '  `plan_id` INT AUTO_INCREMENT PRIMARY KEY,\n' +
  '  `plan_name` VARCHAR(100) NOT NULL UNIQUE,\n' +
  '  `monthly_price` DECIMAL(10,2) NOT NULL,\n' +
  '  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT \'Monthly\',\n' +
  '  `description` TEXT,\n' +
  '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

sql += `CREATE TABLE ` + '`client_customers` (\n' +
  '  `customer_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_name` VARCHAR(150) NOT NULL,\n' +
  '  `email` VARCHAR(191) NOT NULL UNIQUE,\n' +
  '  `registration_date` DATE NOT NULL,\n' +
  '  `status` VARCHAR(50) NOT NULL DEFAULT \'Active\',\n' +
  '  `last_login` DATE,\n' +
  '  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n' +
  '  INDEX `idx_cl_cust_status` (`status`)\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

sql += `CREATE TABLE ` + '`client_subscriptions` (\n' +
  '  `subscription_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `plan_id` INT NOT NULL,\n' +
  '  `plan_name` VARCHAR(100) NOT NULL,\n' +
  '  `start_date` DATE NOT NULL,\n' +
  '  `end_date` DATE,\n' +
  '  `status` VARCHAR(50) NOT NULL DEFAULT \'Active\',\n' +
  '  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n' +
  '  INDEX `idx_cl_sub_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE,\n' +
  '  FOREIGN KEY (`plan_id`) REFERENCES `client_plans`(`plan_id`)\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

sql += `CREATE TABLE ` + '`client_payments` (\n' +
  '  `payment_id` VARCHAR(50) PRIMARY KEY,\n' +
  '  `customer_id` VARCHAR(50) NOT NULL,\n' +
  '  `subscription_id` VARCHAR(50) NOT NULL,\n' +
  '  `payment_date` DATE NOT NULL,\n' +
  '  `amount` DECIMAL(10,2) NOT NULL,\n' +
  '  `payment_status` VARCHAR(50) NOT NULL DEFAULT \'Paid\',\n' +
  '  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n' +
  '  INDEX `idx_cl_pay_cust` (`customer_id`),\n' +
  '  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE\n' +
') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';

sql += dumpInserts(clientDb, 'client_plans');
sql += dumpInserts(clientDb, 'client_customers');
sql += dumpInserts(clientDb, 'client_subscriptions');
sql += dumpInserts(clientDb, 'client_payments');

sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';

const outputPath = path.resolve(__dirname, 'retainly_mysql_dump.sql');
fs.writeFileSync(outputPath, sql);
console.log('Successfully regenerated fully-quoted MySQL dump: ' + outputPath + ' (' + Math.round(sql.length / 1024) + ' KB)');
