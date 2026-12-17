const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Use Railway persistent volume (/data) or custom DATA_DIR in cloud deployments; fallback to backend/ locally
const dataDir = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname;
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.resolve(dataDir, 'retainly.db');
const db = new Database(dbPath);

// Enable WAL mode and foreign keys for high performance and integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initSchema() {
  const schema = `
    -- 1. USERS
    CREATE TABLE IF NOT EXISTS USERS (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Business Owner',
      avatar_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. CUSTOMERS
    CREATE TABLE IF NOT EXISTS CUSTOMERS (
      customer_id TEXT PRIMARY KEY,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      registration_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive', 'At Risk', 'Cancelled')),
      FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE SET NULL
    );

    -- 3. SUBSCRIPTION_PLANS
    CREATE TABLE IF NOT EXISTS SUBSCRIPTION_PLANS (
      plan_id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_name TEXT NOT NULL,
      plan_type TEXT NOT NULL,
      monthly_price REAL NOT NULL,
      billing_cycle TEXT NOT NULL CHECK(billing_cycle IN ('Monthly', 'Annual')),
      description TEXT
    );

    -- 4. SUBSCRIPTIONS
    CREATE TABLE IF NOT EXISTS SUBSCRIPTIONS (
      subscription_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      plan_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      subscription_tenure INTEGER NOT NULL DEFAULT 1,
      subscription_status TEXT NOT NULL CHECK(subscription_status IN ('Active', 'Cancelled', 'Expired')),
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES SUBSCRIPTION_PLANS(plan_id)
    );

    -- 5. PAYMENTS
    CREATE TABLE IF NOT EXISTS PAYMENTS (
      payment_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      subscription_id TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_status TEXT NOT NULL CHECK(payment_status IN ('Paid', 'Failed', 'Pending')),
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE,
      FOREIGN KEY (subscription_id) REFERENCES SUBSCRIPTIONS(subscription_id) ON DELETE CASCADE
    );

    -- 6. USAGE_LOGS
    CREATE TABLE IF NOT EXISTS USAGE_LOGS (
      usage_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      usage_date TEXT NOT NULL,
      usage_frequency INTEGER NOT NULL DEFAULT 0,
      activity_level TEXT NOT NULL CHECK(activity_level IN ('High', 'Medium', 'Low', 'None')),
      engagement_score REAL NOT NULL DEFAULT 0.0,
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE
    );

    -- 7. CUSTOMER_SEGMENTS
    CREATE TABLE IF NOT EXISTS CUSTOMER_SEGMENTS (
      segment_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      segment_name TEXT NOT NULL CHECK(segment_name IN ('Loyal', 'Active', 'At Risk', 'Inactive', 'New')),
      segment_reason TEXT,
      calculated_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE
    );

    -- 8. PRICING_RECOMMENDATIONS
    CREATE TABLE IF NOT EXISTS PRICING_RECOMMENDATIONS (
      recommendation_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      segment_id TEXT,
      recommendation_type TEXT NOT NULL,
      discount_rate REAL NOT NULL DEFAULT 0.0,
      recommended_price REAL NOT NULL,
      rationale TEXT,
      status TEXT DEFAULT 'Pending',
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE,
      FOREIGN KEY (segment_id) REFERENCES CUSTOMER_SEGMENTS(segment_id) ON DELETE SET NULL
    );

    -- 9. REVENUE_SIMULATIONS
    CREATE TABLE IF NOT EXISTS REVENUE_SIMULATIONS (
      simulation_id TEXT PRIMARY KEY,
      recommendation_id TEXT,
      simulation_name TEXT,
      estimated_revenue REAL NOT NULL,
      estimated_retention_rate REAL NOT NULL,
      loyal_discount REAL DEFAULT 15.0,
      at_risk_discount REAL DEFAULT 25.0,
      new_user_discount REAL DEFAULT 10.0,
      win_back_discount REAL DEFAULT 30.0,
      base_price_adjustment REAL DEFAULT 0.0,
      baseline_revenue REAL DEFAULT 0.0,
      net_clv_impact REAL DEFAULT 0.0,
      leakage_prevented REAL DEFAULT 0.0,
      simulation_date TEXT NOT NULL,
      FOREIGN KEY (recommendation_id) REFERENCES PRICING_RECOMMENDATIONS(recommendation_id) ON DELETE CASCADE
    );

    -- 10. REPORTS
    CREATE TABLE IF NOT EXISTS REPORTS (
      report_id TEXT PRIMARY KEY,
      user_id INTEGER,
      report_type TEXT NOT NULL,
      generated_date TEXT NOT NULL,
      report_file_path TEXT,
      report_data TEXT,
      FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE SET NULL
    );

    -- 11. DATA_SOURCES (Single active connected external DB or CSV source)
    CREATE TABLE IF NOT EXISTS DATA_SOURCES (
      source_id TEXT PRIMARY KEY,
      source_name TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'MySQL',
      host TEXT DEFAULT 'localhost',
      port INTEGER DEFAULT 3306,
      database_name TEXT,
      username TEXT,
      password TEXT,
      ssl INTEGER DEFAULT 0,
      selected_tables TEXT,
      column_mappings TEXT,
      sync_frequency TEXT DEFAULT 'Real-Time (Every 30 Seconds)',
      sync_time TEXT DEFAULT '12:00 AM',
      import_mode TEXT DEFAULT 'Full Refresh (Replace & Sync)',
      status TEXT DEFAULT 'Connected',
      last_error TEXT,
      last_sync_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 12. SYSTEM_SETTINGS
    CREATE TABLE IF NOT EXISTS SYSTEM_SETTINGS (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT NOT NULL
    );

    -- 13. DECISION_AUDIT_LOGS (Auto-Apply & Manual Recommendation Execution Ledger)
    CREATE TABLE IF NOT EXISTS DECISION_AUDIT_LOGS (
      audit_id TEXT PRIMARY KEY,
      recommendation_id TEXT,
      customer_id TEXT NOT NULL,
      customer_name TEXT,
      plan_name TEXT,
      segment_name TEXT,
      recommendation_type TEXT NOT NULL,
      original_price REAL NOT NULL,
      discount_rate REAL NOT NULL,
      applied_price REAL NOT NULL,
      execution_mode TEXT NOT NULL CHECK(execution_mode IN ('Auto-Applied', 'Manually Applied', 'Skipped (Exceeds Cap)')),
      discount_cap REAL,
      trigger_source TEXT NOT NULL,
      rationale TEXT,
      decided_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE
    );

    -- 14. HELP_INQUIRIES (Client Help & Question History)
    CREATE TABLE IF NOT EXISTS HELP_INQUIRIES (
      inquiry_id TEXT PRIMARY KEY,
      user_id INTEGER,
      user_name TEXT,
      category TEXT DEFAULT 'General',
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      status TEXT DEFAULT 'Answered',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE SET NULL
    );

    -- INDEXES FOR SUB-5 SECOND PERFORMANCE
    CREATE INDEX IF NOT EXISTS idx_customers_status ON CUSTOMERS(status);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON SUBSCRIPTIONS(customer_id);
    CREATE INDEX IF NOT EXISTS idx_payments_customer ON PAYMENTS(customer_id);
    CREATE INDEX IF NOT EXISTS idx_usage_customer ON USAGE_LOGS(customer_id);
    CREATE INDEX IF NOT EXISTS idx_segments_customer ON CUSTOMER_SEGMENTS(customer_id);
    CREATE INDEX IF NOT EXISTS idx_recommendations_customer ON PRICING_RECOMMENDATIONS(customer_id);
    CREATE INDEX IF NOT EXISTS idx_audit_decided_at ON DECISION_AUDIT_LOGS(decided_at);
    CREATE INDEX IF NOT EXISTS idx_audit_customer ON DECISION_AUDIT_LOGS(customer_id);
  `;

  db.exec(schema);

  // Safe migrations for existing databases
  try {
    const userCols = db.prepare('PRAGMA table_info(USERS)').all().map(c => c.name);
    if (!userCols.includes('avatar_url')) {
      db.exec('ALTER TABLE USERS ADD COLUMN avatar_url TEXT');
    }

    const reportCols = db.prepare('PRAGMA table_info(REPORTS)').all().map(c => c.name);
    if (!reportCols.includes('report_data')) {
      db.exec('ALTER TABLE REPORTS ADD COLUMN report_data TEXT');
    }

    const dsCols = db.prepare('PRAGMA table_info(DATA_SOURCES)').all().map(c => c.name);
    if (dsCols.length > 0 && !dsCols.includes('last_error')) {
      db.exec('ALTER TABLE DATA_SOURCES ADD COLUMN last_error TEXT');
    }
  } catch (err) {
    console.error('Migration check warning:', err.message);
  }
}

module.exports = {
  db,
  initSchema,
  dataDir,
  dbPath
};
