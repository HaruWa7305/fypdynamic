-- RETAINLY Multi-Client MySQL Sample Databases (Clients 2 to 5)
-- Matches schema of subscription_db (Client 1)

-- ======================================================
-- CloudPulse DevOps (Client 2): subscription_db2
-- ======================================================
CREATE DATABASE IF NOT EXISTS `subscription_db2` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `subscription_db2`;

DROP TABLE IF EXISTS `client_payments`;
DROP TABLE IF EXISTS `client_subscriptions`;
DROP TABLE IF EXISTS `client_customers`;
DROP TABLE IF EXISTS `client_plans`;

CREATE TABLE `client_plans` (
  `plan_id` INT PRIMARY KEY AUTO_INCREMENT,
  `plan_name` VARCHAR(100) NOT NULL UNIQUE,
  `monthly_price` DECIMAL(10,2) NOT NULL,
  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT 'Monthly',
  `description` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_customers` (
  `customer_id` VARCHAR(50) PRIMARY KEY,
  `customer_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) UNIQUE NOT NULL,
  `registration_date` DATE NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `last_login` DATE,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_subscriptions` (
  `subscription_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `plan_id` INT NOT NULL,
  `plan_name` VARCHAR(100) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE,
  FOREIGN KEY (`plan_id`) REFERENCES `client_plans`(`plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_payments` (
  `payment_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `subscription_id` VARCHAR(50) NOT NULL,
  `payment_date` DATE NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_status` VARCHAR(50) NOT NULL DEFAULT 'Paid',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (1, 'Starter Cloud', 19.00, 'Monthly', 'Single cluster monitoring & automated uptime alerts');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (2, 'Team DevOps', 49.00, 'Monthly', 'CI/CD pipelines, team RBAC and container telemetry');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (3, 'Enterprise Scale', 129.00, 'Monthly', 'Multi-region Kubernetes observability & 24/7 SLA');

INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP001', 'Aiman Zulkifli', 'aiman@nexcloud.my', '2024-11-10', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP001', 'CP001', 3, 'Enterprise Scale', '2024-11-10', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0001', 'CP001', 'SUB_CP001', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0002', 'CP001', 'SUB_CP001', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0003', 'CP001', 'SUB_CP001', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0004', 'CP001', 'SUB_CP001', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0005', 'CP001', 'SUB_CP001', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0006', 'CP001', 'SUB_CP001', '2026-11-01', 129.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP002', 'Rachel Tan', 'rachel@devstack.io', '2025-01-22', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP002', 'CP002', 3, 'Enterprise Scale', '2025-01-22', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0007', 'CP002', 'SUB_CP002', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0008', 'CP002', 'SUB_CP002', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0009', 'CP002', 'SUB_CP002', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0010', 'CP002', 'SUB_CP002', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0011', 'CP002', 'SUB_CP002', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0012', 'CP002', 'SUB_CP002', '2026-11-01', 129.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP003', 'Hafizudin Rahman', 'hafiz@byteworks.my', '2025-03-04', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP003', 'CP003', 2, 'Team DevOps', '2025-03-04', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0013', 'CP003', 'SUB_CP003', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0014', 'CP003', 'SUB_CP003', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0015', 'CP003', 'SUB_CP003', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0016', 'CP003', 'SUB_CP003', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0017', 'CP003', 'SUB_CP003', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0018', 'CP003', 'SUB_CP003', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP004', 'Chloe Wong', 'chloe@apiforge.sg', '2025-04-18', 'Active', '2026-11-07');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP004', 'CP004', 3, 'Enterprise Scale', '2025-04-18', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0019', 'CP004', 'SUB_CP004', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0020', 'CP004', 'SUB_CP004', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0021', 'CP004', 'SUB_CP004', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0022', 'CP004', 'SUB_CP004', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0023', 'CP004', 'SUB_CP004', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0024', 'CP004', 'SUB_CP004', '2026-11-01', 129.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP005', 'Vikram Menon', 'vikram@infralabs.com', '2025-05-25', 'Active', '2026-11-06');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP005', 'CP005', 2, 'Team DevOps', '2025-05-25', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0025', 'CP005', 'SUB_CP005', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0026', 'CP005', 'SUB_CP005', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0027', 'CP005', 'SUB_CP005', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0028', 'CP005', 'SUB_CP005', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0029', 'CP005', 'SUB_CP005', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0030', 'CP005', 'SUB_CP005', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP006', 'Nurul Huda', 'nurul@cloudgrid.my', '2025-07-02', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP006', 'CP006', 3, 'Enterprise Scale', '2025-07-02', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0031', 'CP006', 'SUB_CP006', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0032', 'CP006', 'SUB_CP006', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0033', 'CP006', 'SUB_CP006', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0034', 'CP006', 'SUB_CP006', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0035', 'CP006', 'SUB_CP006', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0036', 'CP006', 'SUB_CP006', '2026-11-01', 129.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP007', 'Kevin Chong', 'kevin@shipfast.co', '2025-08-14', 'Active', '2026-11-05');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP007', 'CP007', 2, 'Team DevOps', '2025-08-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0037', 'CP007', 'SUB_CP007', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0038', 'CP007', 'SUB_CP007', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0039', 'CP007', 'SUB_CP007', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0040', 'CP007', 'SUB_CP007', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0041', 'CP007', 'SUB_CP007', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0042', 'CP007', 'SUB_CP007', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP008', 'Melissa Gomez', 'melissa@kubeops.io', '2025-09-30', 'Active', '2026-11-04');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP008', 'CP008', 1, 'Starter Cloud', '2025-09-30', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0043', 'CP008', 'SUB_CP008', '2026-06-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0044', 'CP008', 'SUB_CP008', '2026-07-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0045', 'CP008', 'SUB_CP008', '2026-08-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0046', 'CP008', 'SUB_CP008', '2026-09-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0047', 'CP008', 'SUB_CP008', '2026-10-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0048', 'CP008', 'SUB_CP008', '2026-11-01', 19.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP009', 'Zainal Abidin', 'zainal@cyberjaya-it.my', '2026-02-11', 'Active', '2026-11-01');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP009', 'CP009', 2, 'Team DevOps', '2026-02-11', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0049', 'CP009', 'SUB_CP009', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0050', 'CP009', 'SUB_CP009', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0051', 'CP009', 'SUB_CP009', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0052', 'CP009', 'SUB_CP009', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0053', 'CP009', 'SUB_CP009', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0054', 'CP009', 'SUB_CP009', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP010', 'Grace Lim', 'grace@datastream.sg', '2026-04-06', 'Active', '2026-10-30');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP010', 'CP010', 3, 'Enterprise Scale', '2026-04-06', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0055', 'CP010', 'SUB_CP010', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0056', 'CP010', 'SUB_CP010', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0057', 'CP010', 'SUB_CP010', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0058', 'CP010', 'SUB_CP010', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0059', 'CP010', 'SUB_CP010', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0060', 'CP010', 'SUB_CP010', '2026-11-01', 129.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP011', 'Rohan Patel', 'rohan@buildhub.dev', '2026-05-19', 'Active', '2026-10-28');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP011', 'CP011', 1, 'Starter Cloud', '2026-05-19', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0061', 'CP011', 'SUB_CP011', '2026-06-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0062', 'CP011', 'SUB_CP011', '2026-07-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0063', 'CP011', 'SUB_CP011', '2026-08-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0064', 'CP011', 'SUB_CP011', '2026-09-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0065', 'CP011', 'SUB_CP011', '2026-10-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0066', 'CP011', 'SUB_CP011', '2026-11-01', 19.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP012', 'Izzat Syafiq', 'izzat@servercore.my', '2026-06-23', 'Active', '2026-10-25');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP012', 'CP012', 2, 'Team DevOps', '2026-06-23', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0067', 'CP012', 'SUB_CP012', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0068', 'CP012', 'SUB_CP012', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0069', 'CP012', 'SUB_CP012', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0070', 'CP012', 'SUB_CP012', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0071', 'CP012', 'SUB_CP012', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0072', 'CP012', 'SUB_CP012', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP013', 'Hannah Lee', 'hannah@edgecompute.io', '2025-10-08', 'At Risk', '2026-09-12');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP013', 'CP013', 2, 'Team DevOps', '2025-10-08', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0073', 'CP013', 'SUB_CP013', '2026-06-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0074', 'CP013', 'SUB_CP013', '2026-07-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0075', 'CP013', 'SUB_CP013', '2026-08-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0076', 'CP013', 'SUB_CP013', '2026-09-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0077', 'CP013', 'SUB_CP013', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0078', 'CP013', 'SUB_CP013', '2026-11-01', 49.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP014', 'Faizal Azman', 'faizal@microhost.my', '2025-12-01', 'At Risk', '2026-09-05');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP014', 'CP014', 3, 'Enterprise Scale', '2025-12-01', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0079', 'CP014', 'SUB_CP014', '2026-06-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0080', 'CP014', 'SUB_CP014', '2026-07-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0081', 'CP014', 'SUB_CP014', '2026-08-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0082', 'CP014', 'SUB_CP014', '2026-09-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0083', 'CP014', 'SUB_CP014', '2026-10-01', 129.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0084', 'CP014', 'SUB_CP014', '2026-11-01', 129.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP015', 'Ethan Yap', 'ethan@netpulse.sg', '2026-01-17', 'At Risk', '2026-08-29');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP015', 'CP015', 1, 'Starter Cloud', '2026-01-17', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0085', 'CP015', 'SUB_CP015', '2026-06-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0086', 'CP015', 'SUB_CP015', '2026-07-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0087', 'CP015', 'SUB_CP015', '2026-08-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0088', 'CP015', 'SUB_CP015', '2026-09-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0089', 'CP015', 'SUB_CP015', '2026-10-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0090', 'CP015', 'SUB_CP015', '2026-11-01', 19.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP016', 'Syaza Kamil', 'syaza@launchops.my', '2026-10-04', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP016', 'CP016', 2, 'Team DevOps', '2026-10-04', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0091', 'CP016', 'SUB_CP016', '2026-10-01', 49.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0092', 'CP016', 'SUB_CP016', '2026-11-01', 49.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP017', 'Bryan Koh', 'bryan@stackflow.co', '2026-10-21', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP017', 'CP017', 1, 'Starter Cloud', '2026-10-21', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0093', 'CP017', 'SUB_CP017', '2026-10-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0094', 'CP017', 'SUB_CP017', '2026-11-01', 19.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('CP018', 'Darwish Hakim', 'darwish@legacyvm.my', '2025-06-15', 'Cancelled', '2026-07-10');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_CP018', 'CP018', 1, 'Starter Cloud', '2025-06-15', '2026-07-10', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0095', 'CP018', 'SUB_CP018', '2026-06-01', 19.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_CP0096', 'CP018', 'SUB_CP018', '2026-07-01', 19.00, 'Paid');

-- ======================================================
-- StreamVibe Media (Client 3): subscription_db3
-- ======================================================
CREATE DATABASE IF NOT EXISTS `subscription_db3` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `subscription_db3`;

DROP TABLE IF EXISTS `client_payments`;
DROP TABLE IF EXISTS `client_subscriptions`;
DROP TABLE IF EXISTS `client_customers`;
DROP TABLE IF EXISTS `client_plans`;

CREATE TABLE `client_plans` (
  `plan_id` INT PRIMARY KEY AUTO_INCREMENT,
  `plan_name` VARCHAR(100) NOT NULL UNIQUE,
  `monthly_price` DECIMAL(10,2) NOT NULL,
  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT 'Monthly',
  `description` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_customers` (
  `customer_id` VARCHAR(50) PRIMARY KEY,
  `customer_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) UNIQUE NOT NULL,
  `registration_date` DATE NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `last_login` DATE,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_subscriptions` (
  `subscription_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `plan_id` INT NOT NULL,
  `plan_name` VARCHAR(100) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE,
  FOREIGN KEY (`plan_id`) REFERENCES `client_plans`(`plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_payments` (
  `payment_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `subscription_id` VARCHAR(50) NOT NULL,
  `payment_date` DATE NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_status` VARCHAR(50) NOT NULL DEFAULT 'Paid',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (1, 'Mobile Pass', 12.90, 'Monthly', 'Single mobile screen streaming with offline downloads');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (2, 'Family HD', 24.90, 'Monthly', '2 simultaneous HD streams for households');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (3, 'Ultra 4K', 39.90, 'Monthly', '4 simultaneous 4K HDR screens & ad-free originals');

INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV001', 'Liyana Rosli', 'liyana.rosli@gmail.com', '2024-10-12', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV001', 'SV001', 3, 'Ultra 4K', '2024-10-12', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0001', 'SV001', 'SUB_SV001', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0002', 'SV001', 'SUB_SV001', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0003', 'SV001', 'SUB_SV001', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0004', 'SV001', 'SUB_SV001', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0005', 'SV001', 'SUB_SV001', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0006', 'SV001', 'SUB_SV001', '2026-11-01', 39.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV002', 'Jason Teoh', 'jasonteoh91@yahoo.com', '2025-02-09', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV002', 'SV002', 2, 'Family HD', '2025-02-09', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0007', 'SV002', 'SUB_SV002', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0008', 'SV002', 'SUB_SV002', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0009', 'SV002', 'SUB_SV002', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0010', 'SV002', 'SUB_SV002', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0011', 'SV002', 'SUB_SV002', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0012', 'SV002', 'SUB_SV002', '2026-11-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV003', 'Nadia Ismail', 'nadia.ismail@outlook.com', '2025-03-19', 'Active', '2026-11-07');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV003', 'SV003', 3, 'Ultra 4K', '2025-03-19', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0013', 'SV003', 'SUB_SV003', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0014', 'SV003', 'SUB_SV003', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0015', 'SV003', 'SUB_SV003', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0016', 'SV003', 'SUB_SV003', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0017', 'SV003', 'SUB_SV003', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0018', 'SV003', 'SUB_SV003', '2026-11-01', 39.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV004', 'Alvin Ooi', 'alvinooi@gmail.com', '2025-05-11', 'Active', '2026-11-06');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV004', 'SV004', 2, 'Family HD', '2025-05-11', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0019', 'SV004', 'SUB_SV004', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0020', 'SV004', 'SUB_SV004', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0021', 'SV004', 'SUB_SV004', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0022', 'SV004', 'SUB_SV004', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0023', 'SV004', 'SUB_SV004', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0024', 'SV004', 'SUB_SV004', '2026-11-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV005', 'Suresh Kumar', 'suresh.k@hotmail.com', '2025-06-28', 'Active', '2026-11-05');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV005', 'SV005', 3, 'Ultra 4K', '2025-06-28', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0025', 'SV005', 'SUB_SV005', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0026', 'SV005', 'SUB_SV005', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0027', 'SV005', 'SUB_SV005', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0028', 'SV005', 'SUB_SV005', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0029', 'SV005', 'SUB_SV005', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0030', 'SV005', 'SUB_SV005', '2026-11-01', 39.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV006', 'Mei Xin', 'meixin.chan@gmail.com', '2025-08-03', 'Active', '2026-11-04');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV006', 'SV006', 1, 'Mobile Pass', '2025-08-03', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0031', 'SV006', 'SUB_SV006', '2026-06-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0032', 'SV006', 'SUB_SV006', '2026-07-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0033', 'SV006', 'SUB_SV006', '2026-08-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0034', 'SV006', 'SUB_SV006', '2026-09-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0035', 'SV006', 'SUB_SV006', '2026-10-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0036', 'SV006', 'SUB_SV006', '2026-11-01', 12.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV007', 'Amirul Mukminin', 'amirul.m@gmail.com', '2026-03-14', 'Active', '2026-10-29');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV007', 'SV007', 2, 'Family HD', '2026-03-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0037', 'SV007', 'SUB_SV007', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0038', 'SV007', 'SUB_SV007', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0039', 'SV007', 'SUB_SV007', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0040', 'SV007', 'SUB_SV007', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0041', 'SV007', 'SUB_SV007', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0042', 'SV007', 'SUB_SV007', '2026-11-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV008', 'Clara Ng', 'clara.ng@gmail.com', '2026-05-08', 'Active', '2026-10-27');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV008', 'SV008', 2, 'Family HD', '2026-05-08', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0043', 'SV008', 'SUB_SV008', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0044', 'SV008', 'SUB_SV008', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0045', 'SV008', 'SUB_SV008', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0046', 'SV008', 'SUB_SV008', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0047', 'SV008', 'SUB_SV008', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0048', 'SV008', 'SUB_SV008', '2026-11-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV009', 'Danish Irfan', 'danish.irfan@yahoo.com', '2026-06-19', 'Active', '2026-10-24');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV009', 'SV009', 1, 'Mobile Pass', '2026-06-19', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0049', 'SV009', 'SUB_SV009', '2026-06-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0050', 'SV009', 'SUB_SV009', '2026-07-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0051', 'SV009', 'SUB_SV009', '2026-08-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0052', 'SV009', 'SUB_SV009', '2026-09-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0053', 'SV009', 'SUB_SV009', '2026-10-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0054', 'SV009', 'SUB_SV009', '2026-11-01', 12.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV010', 'Puteri Balqis', 'puteri.b@gmail.com', '2026-07-11', 'Active', '2026-10-22');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV010', 'SV010', 3, 'Ultra 4K', '2026-07-11', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0055', 'SV010', 'SUB_SV010', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0056', 'SV010', 'SUB_SV010', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0057', 'SV010', 'SUB_SV010', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0058', 'SV010', 'SUB_SV010', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0059', 'SV010', 'SUB_SV010', '2026-11-01', 39.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV011', 'Terrence Yong', 'terrence.y@gmail.com', '2025-09-20', 'At Risk', '2026-09-14');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV011', 'SV011', 3, 'Ultra 4K', '2025-09-20', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0060', 'SV011', 'SUB_SV011', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0061', 'SV011', 'SUB_SV011', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0062', 'SV011', 'SUB_SV011', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0063', 'SV011', 'SUB_SV011', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0064', 'SV011', 'SUB_SV011', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0065', 'SV011', 'SUB_SV011', '2026-11-01', 39.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV012', 'Shafinaz Alias', 'shafinaz.a@outlook.com', '2025-11-03', 'At Risk', '2026-09-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV012', 'SV012', 2, 'Family HD', '2025-11-03', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0066', 'SV012', 'SUB_SV012', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0067', 'SV012', 'SUB_SV012', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0068', 'SV012', 'SUB_SV012', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0069', 'SV012', 'SUB_SV012', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0070', 'SV012', 'SUB_SV012', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0071', 'SV012', 'SUB_SV012', '2026-11-01', 24.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV013', 'Kavitha Devi', 'kavitha.devi@gmail.com', '2026-01-10', 'At Risk', '2026-08-25');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV013', 'SV013', 3, 'Ultra 4K', '2026-01-10', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0072', 'SV013', 'SUB_SV013', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0073', 'SV013', 'SUB_SV013', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0074', 'SV013', 'SUB_SV013', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0075', 'SV013', 'SUB_SV013', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0076', 'SV013', 'SUB_SV013', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0077', 'SV013', 'SUB_SV013', '2026-11-01', 39.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV014', 'Firdaus Halim', 'firdaus.h@gmail.com', '2026-02-27', 'At Risk', '2026-08-20');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV014', 'SV014', 2, 'Family HD', '2026-02-27', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0078', 'SV014', 'SUB_SV014', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0079', 'SV014', 'SUB_SV014', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0080', 'SV014', 'SUB_SV014', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0081', 'SV014', 'SUB_SV014', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0082', 'SV014', 'SUB_SV014', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0083', 'SV014', 'SUB_SV014', '2026-11-01', 24.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV015', 'Joey Ho', 'joey.ho@yahoo.com', '2026-04-15', 'At Risk', '2026-09-01');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV015', 'SV015', 1, 'Mobile Pass', '2026-04-15', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0084', 'SV015', 'SUB_SV015', '2026-06-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0085', 'SV015', 'SUB_SV015', '2026-07-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0086', 'SV015', 'SUB_SV015', '2026-08-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0087', 'SV015', 'SUB_SV015', '2026-09-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0088', 'SV015', 'SUB_SV015', '2026-10-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0089', 'SV015', 'SUB_SV015', '2026-11-01', 12.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV016', 'Zulaikha Nor', 'zulaikha@gmail.com', '2026-04-29', 'At Risk', '2026-08-18');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV016', 'SV016', 3, 'Ultra 4K', '2026-04-29', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0090', 'SV016', 'SUB_SV016', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0091', 'SV016', 'SUB_SV016', '2026-07-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0092', 'SV016', 'SUB_SV016', '2026-08-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0093', 'SV016', 'SUB_SV016', '2026-09-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0094', 'SV016', 'SUB_SV016', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0095', 'SV016', 'SUB_SV016', '2026-11-01', 39.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV017', 'Kelvin Loo', 'kelvin.loo@gmail.com', '2026-06-05', 'At Risk', '2026-09-04');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV017', 'SV017', 2, 'Family HD', '2026-06-05', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0096', 'SV017', 'SUB_SV017', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0097', 'SV017', 'SUB_SV017', '2026-07-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0098', 'SV017', 'SUB_SV017', '2026-08-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0099', 'SV017', 'SUB_SV017', '2026-09-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0100', 'SV017', 'SUB_SV017', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0101', 'SV017', 'SUB_SV017', '2026-11-01', 24.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV018', 'Sabrina Mansor', 'sabrina.m@gmail.com', '2026-07-22', 'At Risk', '2026-09-10');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV018', 'SV018', 1, 'Mobile Pass', '2026-07-22', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0102', 'SV018', 'SUB_SV018', '2026-07-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0103', 'SV018', 'SUB_SV018', '2026-08-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0104', 'SV018', 'SUB_SV018', '2026-09-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0105', 'SV018', 'SUB_SV018', '2026-10-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0106', 'SV018', 'SUB_SV018', '2026-11-01', 12.90, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV019', 'Azri Johari', 'azri.j@gmail.com', '2026-10-08', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV019', 'SV019', 2, 'Family HD', '2026-10-08', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0107', 'SV019', 'SUB_SV019', '2026-10-01', 24.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0108', 'SV019', 'SUB_SV019', '2026-11-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV020', 'Yuki Tanaka', 'yuki.tanaka@gmail.com', '2026-10-19', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV020', 'SV020', 3, 'Ultra 4K', '2026-10-19', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0109', 'SV020', 'SUB_SV020', '2026-10-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0110', 'SV020', 'SUB_SV020', '2026-11-01', 39.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV021', 'Nabilah Yusof', 'nabilah.y@gmail.com', '2026-10-29', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV021', 'SV021', 1, 'Mobile Pass', '2026-10-29', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0111', 'SV021', 'SUB_SV021', '2026-10-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0112', 'SV021', 'SUB_SV021', '2026-11-01', 12.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV022', 'Raymond Foo', 'raymond.foo@yahoo.com', '2025-07-14', 'Cancelled', '2026-06-30');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV022', 'SV022', 2, 'Family HD', '2025-07-14', '2026-06-30', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0113', 'SV022', 'SUB_SV022', '2026-06-01', 24.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV023', 'Farah Nadia', 'farah.nadia@gmail.com', '2025-12-18', 'Cancelled', '2026-07-21');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV023', 'SV023', 1, 'Mobile Pass', '2025-12-18', '2026-07-21', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0114', 'SV023', 'SUB_SV023', '2026-06-01', 12.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0115', 'SV023', 'SUB_SV023', '2026-07-01', 12.90, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('SV024', 'Hakim Razak', 'hakim.razak@outlook.com', '2026-01-28', 'Cancelled', '2026-07-15');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_SV024', 'SV024', 3, 'Ultra 4K', '2026-01-28', '2026-07-15', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0116', 'SV024', 'SUB_SV024', '2026-06-01', 39.90, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_SV0117', 'SV024', 'SUB_SV024', '2026-07-01', 39.90, 'Paid');

-- ======================================================
-- MediCare Sync (Client 4): subscription_db4
-- ======================================================
CREATE DATABASE IF NOT EXISTS `subscription_db4` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `subscription_db4`;

DROP TABLE IF EXISTS `client_payments`;
DROP TABLE IF EXISTS `client_subscriptions`;
DROP TABLE IF EXISTS `client_customers`;
DROP TABLE IF EXISTS `client_plans`;

CREATE TABLE `client_plans` (
  `plan_id` INT PRIMARY KEY AUTO_INCREMENT,
  `plan_name` VARCHAR(100) NOT NULL UNIQUE,
  `monthly_price` DECIMAL(10,2) NOT NULL,
  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT 'Monthly',
  `description` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_customers` (
  `customer_id` VARCHAR(50) PRIMARY KEY,
  `customer_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) UNIQUE NOT NULL,
  `registration_date` DATE NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `last_login` DATE,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_subscriptions` (
  `subscription_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `plan_id` INT NOT NULL,
  `plan_name` VARCHAR(100) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE,
  FOREIGN KEY (`plan_id`) REFERENCES `client_plans`(`plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_payments` (
  `payment_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `subscription_id` VARCHAR(50) NOT NULL,
  `payment_date` DATE NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_status` VARCHAR(50) NOT NULL DEFAULT 'Paid',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (1, 'Solo Clinic', 79.00, 'Monthly', 'Single-doctor EHR, appointment queue & billing');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (2, 'Practice Pro', 149.00, 'Monthly', 'Multi-practitioner clinic workflow & lab sync');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (3, 'Hospital Network', 299.00, 'Monthly', 'Enterprise multi-branch EMR, HL7 & compliance audit');

INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC001', 'Dr. Haris Iskandar', 'haris@klcentralclinic.my', '2024-08-05', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC001', 'MC001', 3, 'Hospital Network', '2024-08-05', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0001', 'MC001', 'SUB_MC001', '2026-06-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0002', 'MC001', 'SUB_MC001', '2026-07-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0003', 'MC001', 'SUB_MC001', '2026-08-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0004', 'MC001', 'SUB_MC001', '2026-09-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0005', 'MC001', 'SUB_MC001', '2026-10-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0006', 'MC001', 'SUB_MC001', '2026-11-01', 299.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC002', 'Dr. Elaine Cheong', 'elaine@sunwayhealth.my', '2024-10-18', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC002', 'MC002', 3, 'Hospital Network', '2024-10-18', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0007', 'MC002', 'SUB_MC002', '2026-06-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0008', 'MC002', 'SUB_MC002', '2026-07-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0009', 'MC002', 'SUB_MC002', '2026-08-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0010', 'MC002', 'SUB_MC002', '2026-09-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0011', 'MC002', 'SUB_MC002', '2026-10-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0012', 'MC002', 'SUB_MC002', '2026-11-01', 299.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC003', 'Dr. Aravind Raj', 'aravind@metrospecialist.sg', '2024-12-09', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC003', 'MC003', 3, 'Hospital Network', '2024-12-09', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0013', 'MC003', 'SUB_MC003', '2026-06-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0014', 'MC003', 'SUB_MC003', '2026-07-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0015', 'MC003', 'SUB_MC003', '2026-08-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0016', 'MC003', 'SUB_MC003', '2026-09-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0017', 'MC003', 'SUB_MC003', '2026-10-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0018', 'MC003', 'SUB_MC003', '2026-11-01', 299.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC004', 'Dr. Nur Ainina', 'ainina@polikliniksejahtera.my', '2025-01-24', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC004', 'MC004', 2, 'Practice Pro', '2025-01-24', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0019', 'MC004', 'SUB_MC004', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0020', 'MC004', 'SUB_MC004', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0021', 'MC004', 'SUB_MC004', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0022', 'MC004', 'SUB_MC004', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0023', 'MC004', 'SUB_MC004', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0024', 'MC004', 'SUB_MC004', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC005', 'Dr. Desmond Low', 'desmond@pacificdental.my', '2025-03-11', 'Active', '2026-11-07');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC005', 'MC005', 2, 'Practice Pro', '2025-03-11', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0025', 'MC005', 'SUB_MC005', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0026', 'MC005', 'SUB_MC005', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0027', 'MC005', 'SUB_MC005', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0028', 'MC005', 'SUB_MC005', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0029', 'MC005', 'SUB_MC005', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0030', 'MC005', 'SUB_MC005', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC006', 'Dr. Faridah Omar', 'faridah@familycare.my', '2025-04-29', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC006', 'MC006', 3, 'Hospital Network', '2025-04-29', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0031', 'MC006', 'SUB_MC006', '2026-06-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0032', 'MC006', 'SUB_MC006', '2026-07-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0033', 'MC006', 'SUB_MC006', '2026-08-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0034', 'MC006', 'SUB_MC006', '2026-09-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0035', 'MC006', 'SUB_MC006', '2026-10-01', 299.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0036', 'MC006', 'SUB_MC006', '2026-11-01', 299.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC007', 'Dr. Kenneth Kwan', 'kenneth@kwanortho.sg', '2025-06-16', 'Active', '2026-11-06');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC007', 'MC007', 2, 'Practice Pro', '2025-06-16', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0037', 'MC007', 'SUB_MC007', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0038', 'MC007', 'SUB_MC007', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0039', 'MC007', 'SUB_MC007', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0040', 'MC007', 'SUB_MC007', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0041', 'MC007', 'SUB_MC007', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0042', 'MC007', 'SUB_MC007', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC008', 'Dr. Shalini Nair', 'shalini@nairwomenclinic.my', '2025-07-22', 'Active', '2026-11-05');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC008', 'MC008', 2, 'Practice Pro', '2025-07-22', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0043', 'MC008', 'SUB_MC008', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0044', 'MC008', 'SUB_MC008', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0045', 'MC008', 'SUB_MC008', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0046', 'MC008', 'SUB_MC008', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0047', 'MC008', 'SUB_MC008', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0048', 'MC008', 'SUB_MC008', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC009', 'Dr. Azman Latif', 'azman@putramedical.my', '2025-08-30', 'Active', '2026-11-04');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC009', 'MC009', 1, 'Solo Clinic', '2025-08-30', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0049', 'MC009', 'SUB_MC009', '2026-06-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0050', 'MC009', 'SUB_MC009', '2026-07-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0051', 'MC009', 'SUB_MC009', '2026-08-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0052', 'MC009', 'SUB_MC009', '2026-09-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0053', 'MC009', 'SUB_MC009', '2026-10-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0054', 'MC009', 'SUB_MC009', '2026-11-01', 79.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC010', 'Dr. Vivian Goh', 'vivian@gohpediatrics.my', '2025-10-14', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC010', 'MC010', 2, 'Practice Pro', '2025-10-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0055', 'MC010', 'SUB_MC010', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0056', 'MC010', 'SUB_MC010', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0057', 'MC010', 'SUB_MC010', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0058', 'MC010', 'SUB_MC010', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0059', 'MC010', 'SUB_MC010', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0060', 'MC010', 'SUB_MC010', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC011', 'Dr. Syahrul Nizam', 'syahrul@nizamclinic.my', '2026-04-10', 'Active', '2026-10-29');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC011', 'MC011', 1, 'Solo Clinic', '2026-04-10', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0061', 'MC011', 'SUB_MC011', '2026-06-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0062', 'MC011', 'SUB_MC011', '2026-07-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0063', 'MC011', 'SUB_MC011', '2026-08-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0064', 'MC011', 'SUB_MC011', '2026-09-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0065', 'MC011', 'SUB_MC011', '2026-10-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0066', 'MC011', 'SUB_MC011', '2026-11-01', 79.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC012', 'Dr. Michelle Phua', 'michelle@brightsmile.sg', '2026-06-01', 'Active', '2026-10-26');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC012', 'MC012', 2, 'Practice Pro', '2026-06-01', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0067', 'MC012', 'SUB_MC012', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0068', 'MC012', 'SUB_MC012', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0069', 'MC012', 'SUB_MC012', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0070', 'MC012', 'SUB_MC012', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0071', 'MC012', 'SUB_MC012', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0072', 'MC012', 'SUB_MC012', '2026-11-01', 149.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC013', 'Dr. Roslan Hamid', 'roslan@penangcare.my', '2025-11-19', 'At Risk', '2026-09-10');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC013', 'MC013', 1, 'Solo Clinic', '2025-11-19', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0073', 'MC013', 'SUB_MC013', '2026-06-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0074', 'MC013', 'SUB_MC013', '2026-07-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0075', 'MC013', 'SUB_MC013', '2026-08-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0076', 'MC013', 'SUB_MC013', '2026-09-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0077', 'MC013', 'SUB_MC013', '2026-10-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0078', 'MC013', 'SUB_MC013', '2026-11-01', 79.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC014', 'Dr. Adrian Tay', 'adrian@tayclinic.my', '2026-02-05', 'At Risk', '2026-08-28');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC014', 'MC014', 2, 'Practice Pro', '2026-02-05', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0079', 'MC014', 'SUB_MC014', '2026-06-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0080', 'MC014', 'SUB_MC014', '2026-07-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0081', 'MC014', 'SUB_MC014', '2026-08-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0082', 'MC014', 'SUB_MC014', '2026-09-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0083', 'MC014', 'SUB_MC014', '2026-10-01', 149.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0084', 'MC014', 'SUB_MC014', '2026-11-01', 149.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('MC015', 'Dr. Yasmin Salleh', 'yasmin@harmonihealth.my', '2026-10-12', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_MC015', 'MC015', 1, 'Solo Clinic', '2026-10-12', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0085', 'MC015', 'SUB_MC015', '2026-10-01', 79.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_MC0086', 'MC015', 'SUB_MC015', '2026-11-01', 79.00, 'Paid');

-- ======================================================
-- RetailFlow POS (Client 5): subscription_db5
-- ======================================================
CREATE DATABASE IF NOT EXISTS `subscription_db5` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `subscription_db5`;

DROP TABLE IF EXISTS `client_payments`;
DROP TABLE IF EXISTS `client_subscriptions`;
DROP TABLE IF EXISTS `client_customers`;
DROP TABLE IF EXISTS `client_plans`;

CREATE TABLE `client_plans` (
  `plan_id` INT PRIMARY KEY AUTO_INCREMENT,
  `plan_name` VARCHAR(100) NOT NULL UNIQUE,
  `monthly_price` DECIMAL(10,2) NOT NULL,
  `billing_cycle` VARCHAR(50) NOT NULL DEFAULT 'Monthly',
  `description` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_customers` (
  `customer_id` VARCHAR(50) PRIMARY KEY,
  `customer_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) UNIQUE NOT NULL,
  `registration_date` DATE NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `last_login` DATE,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_subscriptions` (
  `subscription_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `plan_id` INT NOT NULL,
  `plan_name` VARCHAR(100) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE,
  FOREIGN KEY (`plan_id`) REFERENCES `client_plans`(`plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `client_payments` (
  `payment_id` VARCHAR(50) PRIMARY KEY,
  `customer_id` VARCHAR(50) NOT NULL,
  `subscription_id` VARCHAR(50) NOT NULL,
  `payment_date` DATE NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_status` VARCHAR(50) NOT NULL DEFAULT 'Paid',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`customer_id`) REFERENCES `client_customers`(`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (1, 'Micro Shop', 15.00, 'Monthly', 'Single outlet POS, receipt printing & daily sales');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (2, 'Growth Store', 35.00, 'Monthly', 'Inventory alerts, loyalty points & e-invoice sync');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (3, 'Omnichannel Plus', 85.00, 'Monthly', 'Multi-outlet inventory & marketplace order sync');
INSERT INTO `client_plans` (`plan_id`, `plan_name`, `monthly_price`, `billing_cycle`, `description`) VALUES (4, 'Flagship Suite', 160.00, 'Monthly', 'Unlimited warehouses, ERP webhooks & dedicated CSM');

INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF001', 'Kopi & Co Roasters', 'ops@kopico.my', '2025-02-14', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF001', 'RF001', 3, 'Omnichannel Plus', '2025-02-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0001', 'RF001', 'SUB_RF001', '2026-06-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0002', 'RF001', 'SUB_RF001', '2026-07-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0003', 'RF001', 'SUB_RF001', '2026-08-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0004', 'RF001', 'SUB_RF001', '2026-09-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0005', 'RF001', 'SUB_RF001', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0006', 'RF001', 'SUB_RF001', '2026-11-01', 85.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF002', 'Urban Threads Boutique', 'finance@urbanthreads.my', '2025-03-28', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF002', 'RF002', 4, 'Flagship Suite', '2025-03-28', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0007', 'RF002', 'SUB_RF002', '2026-06-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0008', 'RF002', 'SUB_RF002', '2026-07-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0009', 'RF002', 'SUB_RF002', '2026-08-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0010', 'RF002', 'SUB_RF002', '2026-09-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0011', 'RF002', 'SUB_RF002', '2026-10-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0012', 'RF002', 'SUB_RF002', '2026-11-01', 160.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF003', 'Bintang Grocer', 'admin@bintanggrocers.my', '2025-05-09', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF003', 'RF003', 4, 'Flagship Suite', '2025-05-09', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0013', 'RF003', 'SUB_RF003', '2026-06-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0014', 'RF003', 'SUB_RF003', '2026-07-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0015', 'RF003', 'SUB_RF003', '2026-08-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0016', 'RF003', 'SUB_RF003', '2026-09-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0017', 'RF003', 'SUB_RF003', '2026-10-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0018', 'RF003', 'SUB_RF003', '2026-11-01', 160.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF004', 'Teh Tarik Express', 'hello@tehtarikexpress.my', '2025-07-17', 'Active', '2026-11-07');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF004', 'RF004', 2, 'Growth Store', '2025-07-17', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0019', 'RF004', 'SUB_RF004', '2026-06-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0020', 'RF004', 'SUB_RF004', '2026-07-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0021', 'RF004', 'SUB_RF004', '2026-08-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0022', 'RF004', 'SUB_RF004', '2026-09-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0023', 'RF004', 'SUB_RF004', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0024', 'RF004', 'SUB_RF004', '2026-11-01', 35.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF005', 'GadgetWorld MY', 'sales@gadgetworld.my', '2025-09-02', 'Active', '2026-11-06');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF005', 'RF005', 3, 'Omnichannel Plus', '2025-09-02', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0025', 'RF005', 'SUB_RF005', '2026-06-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0026', 'RF005', 'SUB_RF005', '2026-07-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0027', 'RF005', 'SUB_RF005', '2026-08-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0028', 'RF005', 'SUB_RF005', '2026-09-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0029', 'RF005', 'SUB_RF005', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0030', 'RF005', 'SUB_RF005', '2026-11-01', 85.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF006', 'Seri Batik Atelier', 'owner@seribatik.my', '2026-03-22', 'Active', '2026-10-31');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF006', 'RF006', 2, 'Growth Store', '2026-03-22', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0031', 'RF006', 'SUB_RF006', '2026-06-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0032', 'RF006', 'SUB_RF006', '2026-07-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0033', 'RF006', 'SUB_RF006', '2026-08-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0034', 'RF006', 'SUB_RF006', '2026-09-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0035', 'RF006', 'SUB_RF006', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0036', 'RF006', 'SUB_RF006', '2026-11-01', 35.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF007', 'FreshMart Corner', 'billing@freshmart.my', '2026-05-14', 'Active', '2026-10-28');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF007', 'RF007', 3, 'Omnichannel Plus', '2026-05-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0037', 'RF007', 'SUB_RF007', '2026-06-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0038', 'RF007', 'SUB_RF007', '2026-07-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0039', 'RF007', 'SUB_RF007', '2026-08-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0040', 'RF007', 'SUB_RF007', '2026-09-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0041', 'RF007', 'SUB_RF007', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0042', 'RF007', 'SUB_RF007', '2026-11-01', 85.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF008', 'PetHaven Supply', 'care@pethaven.my', '2026-07-03', 'Active', '2026-10-25');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF008', 'RF008', 2, 'Growth Store', '2026-07-03', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0043', 'RF008', 'SUB_RF008', '2026-07-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0044', 'RF008', 'SUB_RF008', '2026-08-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0045', 'RF008', 'SUB_RF008', '2026-09-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0046', 'RF008', 'SUB_RF008', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0047', 'RF008', 'SUB_RF008', '2026-11-01', 35.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF009', 'Nasi Lemak Royale', 'hq@nasilemakroyale.my', '2026-09-25', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF009', 'RF009', 3, 'Omnichannel Plus', '2026-09-25', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0048', 'RF009', 'SUB_RF009', '2026-09-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0049', 'RF009', 'SUB_RF009', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0050', 'RF009', 'SUB_RF009', '2026-11-01', 85.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF010', 'Loom Crafts Studio', 'studio@loomcrafts.my', '2026-10-03', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF010', 'RF010', 1, 'Micro Shop', '2026-10-03', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0051', 'RF010', 'SUB_RF010', '2026-10-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0052', 'RF010', 'SUB_RF010', '2026-11-01', 15.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF011', 'Velvet Bakery House', 'orders@velvetbakery.my', '2026-10-14', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF011', 'RF011', 2, 'Growth Store', '2026-10-14', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0053', 'RF011', 'SUB_RF011', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0054', 'RF011', 'SUB_RF011', '2026-11-01', 35.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF012', 'Apex Sport Hub', 'store@apexsporthub.my', '2026-10-22', 'Active', '2026-11-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF012', 'RF012', 3, 'Omnichannel Plus', '2026-10-22', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0055', 'RF012', 'SUB_RF012', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0056', 'RF012', 'SUB_RF012', '2026-11-01', 85.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF013', 'Mint Pharmacy Mart', 'pos@mintpharmacy.my', '2026-10-28', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF013', 'RF013', 4, 'Flagship Suite', '2026-10-28', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0057', 'RF013', 'SUB_RF013', '2026-10-01', 160.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0058', 'RF013', 'SUB_RF013', '2026-11-01', 160.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF014', 'Sinar Books & Cafe', 'team@sinarbooks.my', '2026-11-01', 'Active', '2026-11-09');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF014', 'RF014', 1, 'Micro Shop', '2026-11-01', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0059', 'RF014', 'SUB_RF014', '2026-11-01', 15.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF015', 'Aura Skincare Bar', 'hello@auraskincare.my', '2025-11-18', 'At Risk', '2026-09-08');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF015', 'RF015', 2, 'Growth Store', '2025-11-18', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0060', 'RF015', 'SUB_RF015', '2026-06-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0061', 'RF015', 'SUB_RF015', '2026-07-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0062', 'RF015', 'SUB_RF015', '2026-08-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0063', 'RF015', 'SUB_RF015', '2026-09-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0064', 'RF015', 'SUB_RF015', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0065', 'RF015', 'SUB_RF015', '2026-11-01', 35.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF016', 'Dapur Nusantara', 'dapur@nusantaragroup.my', '2026-01-09', 'At Risk', '2026-08-29');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF016', 'RF016', 3, 'Omnichannel Plus', '2026-01-09', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0066', 'RF016', 'SUB_RF016', '2026-06-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0067', 'RF016', 'SUB_RF016', '2026-07-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0068', 'RF016', 'SUB_RF016', '2026-08-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0069', 'RF016', 'SUB_RF016', '2026-09-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0070', 'RF016', 'SUB_RF016', '2026-10-01', 85.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0071', 'RF016', 'SUB_RF016', '2026-11-01', 85.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF017', 'Pixel Print Shop', 'print@pixelshop.my', '2026-04-04', 'At Risk', '2026-09-11');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF017', 'RF017', 1, 'Micro Shop', '2026-04-04', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0072', 'RF017', 'SUB_RF017', '2026-06-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0073', 'RF017', 'SUB_RF017', '2026-07-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0074', 'RF017', 'SUB_RF017', '2026-08-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0075', 'RF017', 'SUB_RF017', '2026-09-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0076', 'RF017', 'SUB_RF017', '2026-10-01', 15.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0077', 'RF017', 'SUB_RF017', '2026-11-01', 15.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF018', 'Raya Florist & Gifts', 'orders@rayaflorist.my', '2026-06-12', 'At Risk', '2026-09-02');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF018', 'RF018', 2, 'Growth Store', '2026-06-12', NULL, 'Active');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0078', 'RF018', 'SUB_RF018', '2026-06-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0079', 'RF018', 'SUB_RF018', '2026-07-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0080', 'RF018', 'SUB_RF018', '2026-08-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0081', 'RF018', 'SUB_RF018', '2026-09-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0082', 'RF018', 'SUB_RF018', '2026-10-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0083', 'RF018', 'SUB_RF018', '2026-11-01', 35.00, 'Failed');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF019', 'Classic Tailor Shop', 'info@classictailor.my', '2025-08-20', 'Cancelled', '2026-06-18');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF019', 'RF019', 1, 'Micro Shop', '2025-08-20', '2026-06-18', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0084', 'RF019', 'SUB_RF019', '2026-06-01', 15.00, 'Paid');
INSERT INTO `client_customers` (`customer_id`, `customer_name`, `email`, `registration_date`, `status`, `last_login`) VALUES ('RF020', 'Metro Phone Repair', 'repairs@metrophone.my', '2026-02-11', 'Cancelled', '2026-07-24');
INSERT INTO `client_subscriptions` (`subscription_id`, `customer_id`, `plan_id`, `plan_name`, `start_date`, `end_date`, `status`) VALUES ('SUB_RF020', 'RF020', 2, 'Growth Store', '2026-02-11', '2026-07-24', 'Cancelled');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0085', 'RF020', 'SUB_RF020', '2026-06-01', 35.00, 'Paid');
INSERT INTO `client_payments` (`payment_id`, `customer_id`, `subscription_id`, `payment_date`, `amount`, `payment_status`) VALUES ('PAY_RF0086', 'RF020', 'SUB_RF020', '2026-07-01', 35.00, 'Paid');

