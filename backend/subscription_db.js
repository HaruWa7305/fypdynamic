const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const clientDbPath = path.resolve(__dirname, 'subscription_db.db');
const clientDb = new Database(clientDbPath);

// Enable WAL mode and foreign keys
clientDb.pragma('journal_mode = WAL');
clientDb.pragma('foreign_keys = ON');

function initClientDatabase() {
  const schema = `
    -- Raw Operational Tables in Simulated Client SaaS Database (subscription_db)
    CREATE TABLE IF NOT EXISTS client_plans (
      plan_id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_name TEXT NOT NULL UNIQUE,
      monthly_price REAL NOT NULL,
      billing_cycle TEXT NOT NULL DEFAULT 'Monthly',
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS client_customers (
      customer_id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      registration_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      last_login TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS client_subscriptions (
      subscription_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      plan_id INTEGER NOT NULL,
      plan_name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      status TEXT NOT NULL DEFAULT 'Active',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES client_customers(customer_id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES client_plans(plan_id)
    );

    CREATE TABLE IF NOT EXISTS client_payments (
      payment_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      subscription_id TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES client_customers(customer_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_client_cust_status ON client_customers(status);
    CREATE INDEX IF NOT EXISTS idx_client_cust_updated ON client_customers(updated_at);
  `;

  clientDb.exec(schema);

  // Seed default plans if empty
  const planCount = clientDb.prepare('SELECT COUNT(*) as count FROM client_plans').get().count;
  if (planCount === 0) {
    const insertPlan = clientDb.prepare(`
      INSERT INTO client_plans (plan_id, plan_name, monthly_price, billing_cycle, description)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertPlan.run(1, 'Basic', 29.60, 'Monthly', 'Core starter tools for early stage SaaS');
    insertPlan.run(2, 'Standard', 59.80, 'Monthly', 'Comprehensive automation for growing SaaS teams');
    insertPlan.run(3, 'Premium', 99.90, 'Monthly', 'Enterprise analytics, priority SLA and unlimited seats');
  }

  // Seed default customers from main retainly.db if client_customers is empty
  const custCount = clientDb.prepare('SELECT COUNT(*) as count FROM client_customers').get().count;
  if (custCount === 0) {
    seedInitialClientRecords();
  }
}

function seedInitialClientRecords() {
  const insertCustomer = clientDb.prepare(`
    INSERT OR REPLACE INTO client_customers 
      (customer_id, customer_name, email, registration_date, status, last_login, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  const insertSub = clientDb.prepare(`
    INSERT OR REPLACE INTO client_subscriptions 
      (subscription_id, customer_id, plan_id, plan_name, start_date, end_date, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  const insertPay = clientDb.prepare(`
    INSERT OR REPLACE INTO client_payments 
      (payment_id, customer_id, subscription_id, payment_date, amount, payment_status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  // Initial seed dataset (42 initial customers)
  const initialCustomers = [
    { id: 'CUST001', name: 'Farah Khan', email: 'farah.khan@zenithcorp.my', reg: '2025-06-12', status: 'At Risk', lastLogin: '2026-10-06', planId: 3, plan: 'Premium', price: 99.90, start: '2025-06-12', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST002', name: 'Arif Hakimi', email: 'arif.hakimi@malayatech.com', reg: '2025-01-15', status: 'Active', lastLogin: '2026-10-27', planId: 3, plan: 'Premium', price: 99.90, start: '2025-01-15', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST003', name: 'Olivia Lewis', email: 'olivia.lewis@lumina-cloud.io', reg: '2025-08-03', status: 'At Risk', lastLogin: '2026-10-08', planId: 2, plan: 'Standard', price: 59.80, start: '2025-08-03', subStatus: 'Active', payStatus: 'Failed' },
    { id: 'CUST004', name: 'Chen Wei Ming', email: 'chen.wm@sinotech.sg', reg: '2024-11-20', status: 'Active', lastLogin: '2026-10-28', planId: 3, plan: 'Premium', price: 99.90, start: '2024-11-20', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST005', name: 'Amira Rosli', email: 'amira.r@borneoconsult.com', reg: '2025-03-10', status: 'Active', lastLogin: '2026-10-25', planId: 1, plan: 'Basic', price: 29.60, start: '2025-03-10', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST006', name: 'David Vance', email: 'david.vance@apex-analytics.com', reg: '2025-04-18', status: 'Active', lastLogin: '2026-10-26', planId: 2, plan: 'Standard', price: 59.80, start: '2025-04-18', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST007', name: 'Nurul Huda', email: 'nurul.huda@selangordigital.my', reg: '2025-02-05', status: 'Active', lastLogin: '2026-10-24', planId: 1, plan: 'Basic', price: 29.60, start: '2025-02-05', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST008', name: 'Marcus Sterling', email: 'marcus@sterlingmedia.uk', reg: '2024-10-14', status: 'Active', lastLogin: '2026-10-27', planId: 3, plan: 'Premium', price: 99.90, start: '2024-10-14', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST009', name: 'Siti Sarah', email: 'siti.sarah@kl-ventures.com', reg: '2025-07-22', status: 'At Risk', lastLogin: '2026-10-09', planId: 2, plan: 'Standard', price: 59.80, start: '2025-07-22', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST010', name: 'Priya Sharma', email: 'priya.s@optima-retail.com', reg: '2024-08-30', status: 'Cancelled', lastLogin: '2026-09-15', planId: 2, plan: 'Standard', price: 59.80, start: '2024-08-30', subStatus: 'Cancelled', payStatus: 'Paid' },
    { id: 'CUST011', name: 'Jason Becker', email: 'jason.b@becker-labs.de', reg: '2025-05-19', status: 'Active', lastLogin: '2026-10-26', planId: 3, plan: 'Premium', price: 99.90, start: '2025-05-19', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST012', name: 'Zainab Qasim', email: 'zainab.q@emirates-fin.ae', reg: '2025-09-01', status: 'Active', lastLogin: '2026-10-27', planId: 1, plan: 'Basic', price: 29.60, start: '2025-09-01', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST013', name: 'Lucas Meyer', email: 'lucas.m@nordic-saas.se', reg: '2024-12-04', status: 'Active', lastLogin: '2026-10-25', planId: 2, plan: 'Standard', price: 59.80, start: '2024-12-04', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST014', name: 'Aisyah Binti Osman', email: 'aisyah.o@penang-tech.my', reg: '2025-06-29', status: 'Active', lastLogin: '2026-10-28', planId: 1, plan: 'Basic', price: 29.60, start: '2025-06-29', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST015', name: 'Liam O\'Connor', email: 'liam@dublin-ventures.ie', reg: '2025-01-20', status: 'Active', lastLogin: '2026-10-23', planId: 3, plan: 'Premium', price: 99.90, start: '2025-01-20', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST016', name: 'Fatimah Az-Zahra', email: 'fatimah@perak-biotech.my', reg: '2025-08-14', status: 'At Risk', lastLogin: '2026-10-07', planId: 2, plan: 'Standard', price: 59.80, start: '2025-08-14', subStatus: 'Active', payStatus: 'Failed' },
    { id: 'CUST017', name: 'Mateo Rossi', email: 'mateo.rossi@milan-cloud.it', reg: '2025-04-02', status: 'Active', lastLogin: '2026-10-27', planId: 2, plan: 'Standard', price: 59.80, start: '2025-04-02', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST018', name: 'Tan Kah Sheng', email: 'ks.tan@johor-logistics.com', reg: '2024-09-11', status: 'Active', lastLogin: '2026-10-26', planId: 3, plan: 'Premium', price: 99.90, start: '2024-09-11', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST019', name: 'Hannah Wright', email: 'hannah.w@sydney-growth.au', reg: '2025-07-09', status: 'Active', lastLogin: '2026-10-24', planId: 1, plan: 'Basic', price: 29.60, start: '2025-07-09', subStatus: 'Active', payStatus: 'Paid' },
    { id: 'CUST020', name: 'Syed Muzaffar', email: 'syed.m@kedah-agro.my', reg: '2024-07-19', status: 'Cancelled', lastLogin: '2026-08-20', planId: 1, plan: 'Basic', price: 29.60, start: '2024-07-19', subStatus: 'Cancelled', payStatus: 'Paid' }
  ];

  const seedTx = clientDb.transaction(() => {
    initialCustomers.forEach((c, idx) => {
      insertCustomer.run(c.id, c.name, c.email, c.reg, c.status, c.lastLogin);
      insertSub.run(`SUB${String(idx + 1).padStart(3, '0')}`, c.id, c.planId, c.plan, c.start, null, c.subStatus);
      insertPay.run(`PAY${String(idx + 1).padStart(3, '0')}`, c.id, `SUB${String(idx + 1).padStart(3, '0')}`, '2026-10-01', c.price, c.payStatus);
    });
  });

  seedTx();
}

// Stats & Metadata for external connection verification
function getClientDbStats() {
  const customerCount = clientDb.prepare('SELECT COUNT(*) as c FROM client_customers').get().c;
  const subscriptionCount = clientDb.prepare('SELECT COUNT(*) as c FROM client_subscriptions').get().c;
  const paymentCount = clientDb.prepare('SELECT COUNT(*) as c FROM client_payments').get().c;
  const planCount = clientDb.prepare('SELECT COUNT(*) as c FROM client_plans').get().c;

  return {
    database: 'subscription_db',
    host: 'localhost',
    port: 3306,
    engine: 'MySQL 8.0.36 Compatible (Simulated Live Tablespace)',
    status: 'Online',
    tables: [
      { name: 'client_customers', description: 'Customer profiles & login timestamps', rowCount: customerCount, target: 'CUSTOMERS' },
      { name: 'client_subscriptions', description: 'Active & past subscription commitments', rowCount: subscriptionCount, target: 'SUBSCRIPTIONS' },
      { name: 'client_payments', description: 'Real-time billing & transaction settlements', rowCount: paymentCount, target: 'PAYMENTS' },
      { name: 'client_plans', description: 'SaaS product tier pricing definitions', rowCount: planCount, target: 'SUBSCRIPTION_PLANS' }
    ],
    totalRows: customerCount + subscriptionCount + paymentCount + planCount
  };
}

// Fetch operational records to sync
function getAllClientRecords() {
  const customers = clientDb.prepare(`
    SELECT 
      cc.customer_id,
      cc.customer_name,
      cc.email,
      cc.registration_date,
      cc.status as customer_status,
      cc.last_login,
      cc.updated_at as customer_updated_at,
      cs.subscription_id,
      cs.plan_id,
      cs.plan_name,
      cs.start_date,
      cs.end_date,
      cs.status as subscription_status,
      cp.monthly_price,
      cp.billing_cycle,
      pm.payment_id,
      pm.amount as last_payment_amount,
      pm.payment_status as last_payment_status,
      pm.payment_date as last_payment_date
    FROM client_customers cc
    LEFT JOIN client_subscriptions cs ON cc.customer_id = cs.customer_id
    LEFT JOIN client_plans cp ON cs.plan_id = cp.plan_id
    LEFT JOIN (
      SELECT customer_id, payment_id, amount, payment_status, payment_date
      FROM client_payments
      ORDER BY payment_date DESC, rowid DESC
    ) pm ON cc.customer_id = pm.customer_id
    GROUP BY cc.customer_id
  `).all();

  return customers;
}

// SIMULATOR MUTATION FUNCTIONS (For the Live Demo buttons)

// 1. Simulate New SaaS Subscriber
function simulateNewSubscriber() {
  const names = [
    'Marcus Vance', 'Sofia Al-Mansoor', 'Julian Cheng', 'Elena Rostova', 
    'Aarav Patel', 'Chloe Deschanel', 'Tariq Ibrahim', 'Maya Lin'
  ];
  const domains = ['techcorp.io', 'hypergrowth.ai', 'cloudpulse.co', 'nexus-saas.org', 'zenithscale.dev'];
  const plans = [
    { id: 1, name: 'Basic', price: 29.60 },
    { id: 2, name: 'Standard', price: 59.80 },
    { id: 3, name: 'Premium', price: 99.90 }
  ];

  const randIdx = Math.floor(Math.random() * names.length);
  const name = names[randIdx];
  const emailName = name.toLowerCase().replace(/[^a-z]/g, '.');
  const domain = domains[Math.floor(Math.random() * domains.length)];
  const email = `${emailName}_${Date.now().toString().slice(-4)}@${domain}`;

  // Generate unique ID
  const count = clientDb.prepare('SELECT COUNT(*) as c FROM client_customers').get().c;
  const custId = `CUST${String(count + 1).padStart(3, '0')}`;
  const subId = `SUB${String(count + 1).padStart(3, '0')}`;
  const payId = `PAY${String(Date.now()).slice(-6)}`;
  
  const chosenPlan = plans[Math.floor(Math.random() * plans.length)];
  const today = new Date().toISOString().split('T')[0];

  const insertCust = clientDb.prepare(`
    INSERT INTO client_customers (customer_id, customer_name, email, registration_date, status, last_login, updated_at)
    VALUES (?, ?, ?, ?, 'Active', ?, CURRENT_TIMESTAMP)
  `);

  const insertSub = clientDb.prepare(`
    INSERT INTO client_subscriptions (subscription_id, customer_id, plan_id, plan_name, start_date, end_date, status, updated_at)
    VALUES (?, ?, ?, ?, ?, NULL, 'Active', CURRENT_TIMESTAMP)
  `);

  const insertPay = clientDb.prepare(`
    INSERT INTO client_payments (payment_id, customer_id, subscription_id, payment_date, amount, payment_status, updated_at)
    VALUES (?, ?, ?, ?, ?, 'Paid', CURRENT_TIMESTAMP)
  `);

  const tx = clientDb.transaction(() => {
    insertCust.run(custId, name, email, today, today);
    insertSub.run(subId, custId, chosenPlan.id, chosenPlan.name, today);
    insertPay.run(payId, custId, subId, today, chosenPlan.price);
  });

  tx();

  return {
    customer_id: custId,
    customer_name: name,
    email,
    plan_name: chosenPlan.name,
    monthly_price: chosenPlan.price,
    start_date: today,
    status: 'Active',
    event: 'customer.created'
  };
}

// 2. Simulate High Usage Spike (Promotes Active to Loyal)
function simulateUsageSpike(targetCustomerId = null) {
  let target = null;
  if (targetCustomerId) {
    target = clientDb.prepare('SELECT * FROM client_customers WHERE customer_id = ?').get(targetCustomerId);
  }
  if (!target) {
    // Pick an Active customer
    target = clientDb.prepare("SELECT * FROM client_customers WHERE status = 'Active' ORDER BY RANDOM() LIMIT 1").get();
  }
  if (!target) {
    target = clientDb.prepare("SELECT * FROM client_customers LIMIT 1").get();
  }

  const today = new Date().toISOString().split('T')[0];
  clientDb.prepare(`
    UPDATE client_customers 
    SET last_login = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE customer_id = ?
  `).run(today, target.customer_id);

  return {
    customer_id: target.customer_id,
    customer_name: target.customer_name,
    email: target.email,
    usage_frequency: 65,
    activity_level: 'High',
    last_login: today,
    event: 'usage.logged'
  };
}

// 3. Simulate 20-Day Inactivity Drop (Drops to At Risk)
function simulateInactivityDrop(targetCustomerId = null) {
  let target = null;
  if (targetCustomerId) {
    target = clientDb.prepare('SELECT * FROM client_customers WHERE customer_id = ?').get(targetCustomerId);
  }
  if (!target) {
    target = clientDb.prepare("SELECT * FROM client_customers WHERE status = 'Active' ORDER BY registration_date ASC LIMIT 1").get();
  }
  if (!target) {
    target = clientDb.prepare("SELECT * FROM client_customers LIMIT 1").get();
  }

  // Set last login to 22 days ago
  const date22DaysAgo = new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  clientDb.prepare(`
    UPDATE client_customers 
    SET status = 'At Risk', last_login = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE customer_id = ?
  `).run(date22DaysAgo, target.customer_id);

  return {
    customer_id: target.customer_id,
    customer_name: target.customer_name,
    email: target.email,
    days_inactive: 22,
    last_login: date22DaysAgo,
    status: 'At Risk',
    event: 'inactivity.detected'
  };
}

// 4. Simulate Payment Failure (Triggers Churn Risk)
function simulatePaymentFailure(targetCustomerId = null) {
  let target = null;
  if (targetCustomerId) {
    target = clientDb.prepare('SELECT * FROM client_customers WHERE customer_id = ?').get(targetCustomerId);
  }
  if (!target) {
    target = clientDb.prepare("SELECT * FROM client_customers WHERE status != 'Cancelled' ORDER BY RANDOM() LIMIT 1").get();
  }
  if (!target) {
    target = clientDb.prepare("SELECT * FROM client_customers LIMIT 1").get();
  }

  const sub = clientDb.prepare('SELECT * FROM client_subscriptions WHERE customer_id = ? LIMIT 1').get(target.customer_id);
  const plan = sub ? clientDb.prepare('SELECT * FROM client_plans WHERE plan_id = ?').get(sub.plan_id) : { monthly_price: 59.80 };

  const today = new Date().toISOString().split('T')[0];
  const payId = `PAY${String(Date.now()).slice(-6)}`;

  // Insert a failed payment
  clientDb.prepare(`
    INSERT INTO client_payments (payment_id, customer_id, subscription_id, payment_date, amount, payment_status, updated_at)
    VALUES (?, ?, ?, ?, ?, 'Failed', CURRENT_TIMESTAMP)
  `).run(payId, target.customer_id, sub ? sub.subscription_id : 'SUB001', today, plan.monthly_price);

  clientDb.prepare(`
    UPDATE client_customers 
    SET status = 'At Risk', updated_at = CURRENT_TIMESTAMP 
    WHERE customer_id = ?
  `).run(target.customer_id);

  return {
    customer_id: target.customer_id,
    customer_name: target.customer_name,
    email: target.email,
    payment_id: payId,
    amount: plan.monthly_price,
    payment_status: 'Failed',
    status: 'At Risk',
    event: 'payment.failed'
  };
}

// Initialize on module import
initClientDatabase();

module.exports = {
  clientDb,
  initClientDatabase,
  getClientDbStats,
  getAllClientRecords,
  simulateNewSubscriber,
  simulateUsageSpike,
  simulateInactivityDrop,
  simulatePaymentFailure
};
