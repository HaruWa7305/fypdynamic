const mysql = require('mysql2/promise');
const { db } = require('./database');
const { getKLTimestamp, getKLDate } = require('./timeUtils');
const { runAutoApplyEngine } = require('./automationEngine');

// ==========================================
// HELPERS: MYSQL CONNECTION & DISCOVERY
// ==========================================

function buildMysqlConfig(cfg) {
  const options = {
    host: (cfg.host || 'localhost').trim(),
    port: parseInt(cfg.port, 10) || 3306,
    user: (cfg.username || cfg.user || 'root').trim(),
    password: cfg.password !== undefined && cfg.password !== null ? String(cfg.password) : '',
    database: (cfg.dbName || cfg.database_name || cfg.database || '').trim(),
    connectTimeout: 6000,
    dateStrings: true // Return DATE/DATETIME cleanly as ISO strings
  };

  if (cfg.ssl === true || cfg.ssl === 1 || cfg.ssl === 'true') {
    options.ssl = { rejectUnauthorized: false };
  }

  return options;
}

function formatMysqlError(err, cfg) {
  const host = cfg.host || 'localhost';
  const port = cfg.port || 3306;
  const dbName = cfg.dbName || cfg.database_name || cfg.database || '';

  if (err.code === 'ECONNREFUSED') {
    return `Cannot connect to MySQL server at ${host}:${port}. Please ensure your MySQL service (XAMPP / MySQL Workbench / MySQL Server) is running.`;
  }
  if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    return `Access denied for MySQL user "${cfg.username || 'root'}". Please verify your username and password.`;
  }
  if (err.code === 'ER_BAD_DB_ERROR') {
    return `Database "${dbName}" does not exist on MySQL server ${host}:${port}.`;
  }
  if (err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
    return `Could not reach MySQL host "${host}:${port}" (${err.code}).`;
  }
  return err.message || 'Failed to connect to MySQL database';
}

function guessTableDescription(tableName) {
  const lower = tableName.toLowerCase();
  if (lower.includes('cust') || lower.includes('user') || lower.includes('client') && !lower.includes('sub') && !lower.includes('pay') && !lower.includes('plan')) {
    return 'Customer profiles & account records';
  }
  if (lower.includes('sub')) return 'Subscription records & tenure';
  if (lower.includes('pay') || lower.includes('trans') || lower.includes('bill') || lower.includes('invoice')) {
    return 'Payment & billing transactions';
  }
  if (lower.includes('plan') || lower.includes('tier') || lower.includes('package')) {
    return 'Subscription plan tiers & pricing';
  }
  if (lower.includes('usage') || lower.includes('log') || lower.includes('activity')) {
    return 'Product usage & activity telemetry';
  }
  return 'Operational database table';
}

function isLikelyRelevantTable(tableName) {
  const lower = tableName.toLowerCase();
  return /cust|user|client|sub|pay|plan|tier|usage|activity|log|member|order|invoice|account/.test(lower);
}

// Smart-match system fields to discovered MySQL columns
function inferSystemMappings(availableColumns) {
  const findMatch = (patterns, tablePreferenceRegex = null) => {
    let best = null;
    let bestScore = 0;

    for (const colObj of availableColumns) {
      const colLower = colObj.column.toLowerCase();
      const tblLower = colObj.table.toLowerCase();

      for (let i = 0; i < patterns.length; i++) {
        const { regex, baseScore } = patterns[i];
        if (regex.test(colLower)) {
          let score = baseScore;
          if (tablePreferenceRegex && tablePreferenceRegex.test(tblLower)) {
            score += 4;
          }
          score = Math.min(99, score);
          if (score > bestScore) {
            bestScore = score;
            best = { col: colObj.value, confidence: score, sample: colObj.sample || '-' };
          }
        }
      }
    }
    return best;
  };

  return {
    customerId: findMatch([
      { regex: /^customer_?id$/, baseScore: 98 },
      { regex: /^cust_?id$/, baseScore: 95 },
      { regex: /^user_?id$/, baseScore: 90 },
      { regex: /^id$/, baseScore: 84 }
    ], /cust|user/),

    customerName: findMatch([
      { regex: /^customer_?name$/, baseScore: 98 },
      { regex: /^full_?name$/, baseScore: 96 },
      { regex: /^name$/, baseScore: 92 },
      { regex: /^username$/, baseScore: 85 }
    ], /cust|user/),

    email: findMatch([
      { regex: /^email$/, baseScore: 99 },
      { regex: /^email_?address$/, baseScore: 97 },
      { regex: /email/, baseScore: 90 }
    ], /cust|user/),

    planName: findMatch([
      { regex: /^plan_?name$/, baseScore: 96 },
      { regex: /^tier(_name)?$/, baseScore: 92 },
      { regex: /^package(_name)?$/, baseScore: 90 },
      { regex: /^plan$/, baseScore: 88 }
    ], /plan|sub/),

    monthlyAmount: findMatch([
      { regex: /^monthly_?price$/, baseScore: 96 },
      { regex: /^price$/, baseScore: 90 },
      { regex: /^amount$/, baseScore: 88 },
      { regex: /^cost|fee|total$/, baseScore: 82 }
    ], /plan|pay|sub/),

    startDate: findMatch([
      { regex: /^start_?date$/, baseScore: 96 },
      { regex: /^registration_?date$/, baseScore: 93 },
      { regex: /^created_?at$/, baseScore: 87 },
      { regex: /date/, baseScore: 80 }
    ], /sub|cust/),

    status: findMatch([
      { regex: /^subscription_?status$/, baseScore: 95 },
      { regex: /^status$/, baseScore: 92 },
      { regex: /status|state/, baseScore: 85 }
    ], /cust|sub/),

    lastActiveDate: findMatch([
      { regex: /^last_?login$/, baseScore: 95 },
      { regex: /^usage_?date$/, baseScore: 94 },
      { regex: /^last_?active(_at)?$/, baseScore: 91 },
      { regex: /^updated_?at$/, baseScore: 81 }
    ], /cust|usage|log/),

    usageFrequency: findMatch([
      { regex: /^usage_?frequency$/, baseScore: 97 },
      { regex: /^login_?count$/, baseScore: 91 },
      { regex: /^activity_?count$/, baseScore: 88 },
      { regex: /freq/, baseScore: 84 }
    ], /usage|log/),

    paymentStatus: findMatch([
      { regex: /^payment_?status$/, baseScore: 97 },
      { regex: /^pay_?status$/, baseScore: 92 },
      { regex: /^billing_?status$/, baseScore: 90 }
    ], /pay|trans|bill/)
  };
}

// ==========================================
// TEST CONNECTION & DISCOVER MYSQL SCHEMA
// ==========================================
async function testMysqlConnection(config) {
  const start = Date.now();
  const mysqlCfg = buildMysqlConfig(config);
  if (!mysqlCfg.database) {
    throw new Error('Database Name is required');
  }

  let conn;
  try {
    conn = await mysql.createConnection(mysqlCfg);
    const [verRows] = await conn.query('SELECT VERSION() AS version');
    const version = verRows?.[0]?.version ? `MySQL ${verRows[0].version}` : 'MySQL Server';

    const [rawTables] = await conn.query('SHOW TABLES');
    const tableNames = rawTables.map(r => Object.values(r)[0]);

    const tables = [];
    const availableColumns = [];

    for (const tableName of tableNames) {
      const escapedTable = conn.escapeId(tableName);
      const [[countRow]] = await conn.query(`SELECT COUNT(*) AS cnt FROM ${escapedTable}`);
      const [cols] = await conn.query(`SHOW COLUMNS FROM ${escapedTable}`);
      const [samples] = await conn.query(`SELECT * FROM ${escapedTable} LIMIT 3`);

      const colNames = cols.map(c => c.Field);
      colNames.forEach((colName) => {
        const sampleVals = samples
          .map(s => s[colName])
          .filter(v => v !== null && v !== undefined && v !== '')
          .slice(0, 2)
          .map(v => String(v))
          .join(', ');

        availableColumns.push({
          value: `${tableName}.${colName}`,
          table: tableName,
          column: colName,
          label: `${tableName}.${colName}`,
          sample: sampleVals || '—'
        });
      });

      tables.push({
        name: tableName,
        description: guessTableDescription(tableName),
        rowCount: Number(countRow?.cnt || 0),
        columns: colNames,
        selectedByDefault: isLikelyRelevantTable(tableName)
      });
    }

    const suggestedMappings = inferSystemMappings(availableColumns);
    const latency = `${Date.now() - start}ms`;

    return {
      success: true,
      message: `Successfully connected to MySQL database "${mysqlCfg.database}" at ${mysqlCfg.host}:${mysqlCfg.port}!`,
      latency,
      sslActive: !!mysqlCfg.ssl,
      serverVersion: version,
      database: mysqlCfg.database,
      tables,
      availableColumns,
      suggestedMappings
    };
  } catch (err) {
    throw new Error(formatMysqlError(err, config));
  } finally {
    if (conn) {
      await conn.end().catch(() => {});
    }
  }
}

// ==========================================
// NORMALIZATION & SCORING ENGINE (SHARED)
// ==========================================
function calculateBehavioralMetrics(record) {
  const now = new Date();
  const todayKL = getKLDate(now);
  const startDate = new Date(record.startDate || record.registrationDate || todayKL);
  const endDate = record.endDate ? new Date(record.endDate) : now;

  let tenureMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
  if (isNaN(tenureMonths) || tenureMonths < 1) tenureMonths = 1;

  // Determine normalized activity level & frequency
  const freq = record.usageFrequency != null ? Number(record.usageFrequency) : null;

  // Days since last active
  const lastDate = record.lastActiveDate ? new Date(record.lastActiveDate) : null;
  const diffDays = lastDate && !isNaN(lastDate.getTime())
    ? Math.max(0, Math.round((now.getTime() - lastDate.getTime()) / (1000 * 3600 * 24)))
    : 3;

  const statusLower = String(record.status || 'Active').toLowerCase();
  const isCancelled = statusLower.includes('cancel') || statusLower.includes('expir') || statusLower === 'inactive';
  const hasFailedPayment = (record.failedPaymentsCount > 0) || String(record.latestPaymentStatus || '').toLowerCase() === 'failed';

  // Infer missing frequency or activity_level cleanly from available signals
  let effectiveFreq = freq;
  let activityLevel = record.activityLevel || null;

  if (effectiveFreq === null || isNaN(effectiveFreq)) {
    if (isCancelled) effectiveFreq = 2;
    else if (hasFailedPayment || diffDays > 20 || statusLower.includes('risk')) effectiveFreq = 14;
    else if (diffDays <= 3 && tenureMonths >= 10) effectiveFreq = 98;
    else if (diffDays <= 7) effectiveFreq = 64;
    else effectiveFreq = 35;
  }

  if (!activityLevel) {
    if (isCancelled || effectiveFreq <= 5) activityLevel = 'None';
    else if (effectiveFreq >= 75) activityLevel = 'High';
    else if (effectiveFreq >= 35) activityLevel = 'Medium';
    else activityLevel = 'Low';
  }

  // Exact same normalized 4-factor behavioral formula used in /api/segmentation/recalculate
  const freqScore = Math.min(100, Math.max(0, (effectiveFreq / 120) * 100));
  let actScore = 70;
  if (activityLevel === 'High') actScore = 95;
  else if (activityLevel === 'Medium') actScore = 70;
  else if (activityLevel === 'Low') actScore = 38;
  else if (activityLevel === 'None') actScore = 5;

  const blendedActivity = (freqScore * 0.6) + (actScore * 0.4);

  let recencyScore = 100;
  if (diffDays > 30) recencyScore = 10;
  else if (diffDays > 14) recencyScore = 40;
  else if (diffDays > 7) recencyScore = 70;

  const paymentScore = hasFailedPayment ? 25 : 100;
  const tenureScore = Math.min(100, (tenureMonths / 24) * 100);

  let engagementScore = (blendedActivity * 0.40) + (tenureScore * 0.30) + (recencyScore * 0.20) + (paymentScore * 0.10);
  if (isCancelled) {
    engagementScore = Math.min(engagementScore, 15.0);
  }
  engagementScore = Math.min(100, Math.max(0, parseFloat(engagementScore.toFixed(1))));

  // Classify Customer Segment (Rule-based Tenure + Engagement Score aligned)
  let segmentName = 'Active';
  let segmentReason = `Tenure ${tenureMonths} months with steady engagement score (${engagementScore}%)`;

  if (isCancelled || engagementScore === 0) {
    segmentName = 'Inactive';
    segmentReason = 'Cancelled/expired subscription or zero recorded engagement';
  } else if (engagementScore < 40 || statusLower.includes('risk') || hasFailedPayment) {
    segmentName = 'At Risk';
    segmentReason = hasFailedPayment
      ? `Payment issue flagged & engagement score at ${engagementScore}%`
      : `Engagement score dropped below 40% (${engagementScore}%); elevated churn risk`;
  } else if (tenureMonths >= 12 && engagementScore >= 70 && !hasFailedPayment) {
    segmentName = 'Loyal';
    segmentReason = `Tenure >= 12 months (${tenureMonths} mo) with high engagement (${engagementScore}%)`;
  } else {
    segmentName = 'Active';
    segmentReason = `Tenure ${tenureMonths} months with engagement score ${engagementScore}%`;
  }

  // Normalize Customer status to valid DB CHECK constraint values ('Active', 'Inactive', 'At Risk', 'Cancelled')
  let normalizedCustomerStatus = 'Active';
  if (statusLower.includes('cancel') || statusLower.includes('expir')) normalizedCustomerStatus = 'Cancelled';
  else if (statusLower === 'inactive') normalizedCustomerStatus = 'Inactive';
  else if (statusLower.includes('risk') || segmentName === 'At Risk') normalizedCustomerStatus = 'At Risk';

  // Build Personalized Dynamic Pricing Recommendation
  const price = parseFloat(record.monthlyPrice) || 59.80;
  let recType = 'Loyalty Reward';
  let discount = 0.10;
  let rationale = '';
  let estRetention = 91.0;

  if (segmentName === 'Loyal') {
    recType = 'Loyalty Reward';
    discount = 0.15;
    rationale = 'Long-standing subscriber (>=12 mo tenure). 15% VIP commitment rate maximizes lifetime value.';
    estRetention = 96.5;
  } else if (tenureMonths <= 2) {
    recType = 'Welcome Offer';
    discount = 0.10;
    rationale = 'Early onboarding lifecycle (<=2 mo tenure). 10% renewal incentive encourages early retention.';
    estRetention = 89.2;
  } else if (segmentName === 'At Risk') {
    recType = 'Retention Incentive';
    discount = 0.25;
    rationale = 'Lowered engagement or billing risk detected. 25% targeted retention discount helps prevent cancellation.';
    estRetention = 84.0;
  } else if (segmentName === 'Inactive') {
    recType = 'Win-Back Campaign';
    discount = 0.30;
    rationale = 'Dormant or cancelled account. 30% reactivation offer incentivizes returning to active plan.';
    estRetention = 64.5;
  } else {
    recType = 'Loyalty Reward';
    discount = 0.10;
    rationale = 'Healthy active subscriber. 10% annual lock-in offer deepens long-term retention.';
    estRetention = 92.0;
  }

  const recommendedPrice = parseFloat((price * (1 - discount)).toFixed(2));

  return {
    tenureMonths,
    effectiveFreq: Math.round(effectiveFreq),
    activityLevel,
    engagementScore,
    usageDate: record.lastActiveDate || getKLDate(now),
    segmentName,
    segmentReason,
    normalizedCustomerStatus,
    subscriptionStatus: normalizedCustomerStatus === 'Cancelled' ? 'Cancelled' : 'Active',
    recommendation: {
      type: recType,
      discount,
      recommendedPrice,
      rationale,
      estRetention,
      estRevenue: parseFloat((recommendedPrice * 12).toFixed(2))
    }
  };
}

// ==========================================
// COMMIT UNIFIED RECORDS INTO RETAINLY DB
// ==========================================
function commitUnifiedRecords({ records, plans = [], sourceMeta, replaceAll = false }) {
  let inserted = 0;
  let updated = 0;
  const nowStr = getKLTimestamp();

  // Deduplicate / normalize plans catalog
  const planMap = new Map();
  plans.forEach(p => {
    if (p.plan_name) {
      const key = String(p.plan_name).trim().toLowerCase();
      if (!planMap.has(key)) {
        planMap.set(key, {
          plan_name: String(p.plan_name).trim(),
          plan_type: p.plan_type || `${String(p.plan_name).trim()} Tier`,
          monthly_price: parseFloat(p.monthly_price) || 59.80,
          billing_cycle: p.billing_cycle === 'Annual' ? 'Annual' : 'Monthly',
          description: p.description || `${String(p.plan_name).trim()} subscription plan`
        });
      }
    }
  });

  // Also ensure any plan referenced by customer records exists in planMap
  records.forEach(r => {
    const pName = String(r.planName || 'Standard').trim();
    const key = pName.toLowerCase();
    if (!planMap.has(key)) {
      const fallbackPrice = r.monthlyPrice || (key.includes('basic') ? 29.60 : key.includes('prem') ? 99.90 : 59.80);
      planMap.set(key, {
        plan_name: pName,
        plan_type: `${pName} Tier`,
        monthly_price: parseFloat(fallbackPrice) || 59.80,
        billing_cycle: 'Monthly',
        description: `${pName} subscription plan`
      });
    }
  });

  const tx = db.transaction(() => {
    if (replaceAll) {
      db.prepare('DELETE FROM DECISION_AUDIT_LOGS').run();
      db.prepare('DELETE FROM REVENUE_SIMULATIONS').run();
      db.prepare('DELETE FROM PRICING_RECOMMENDATIONS').run();
      db.prepare('DELETE FROM CUSTOMER_SEGMENTS').run();
      db.prepare('DELETE FROM USAGE_LOGS').run();
      db.prepare('DELETE FROM PAYMENTS').run();
      db.prepare('DELETE FROM SUBSCRIPTIONS').run();
      db.prepare('DELETE FROM SUBSCRIPTION_PLANS').run();
      db.prepare('DELETE FROM CUSTOMERS').run();
    }

    // Insert or ensure SUBSCRIPTION_PLANS and build name -> plan_id lookup
    const dbPlanIds = new Map();
    const existingPlans = db.prepare('SELECT plan_id, plan_name FROM SUBSCRIPTION_PLANS').all();
    existingPlans.forEach(ep => dbPlanIds.set(ep.plan_name.toLowerCase(), ep.plan_id));

    const insertPlanStmt = db.prepare(`
      INSERT INTO SUBSCRIPTION_PLANS (plan_name, plan_type, monthly_price, billing_cycle, description)
      VALUES (?, ?, ?, ?, ?)
    `);
    const updatePlanStmt = db.prepare(`
      UPDATE SUBSCRIPTION_PLANS SET monthly_price = ?, billing_cycle = ? WHERE plan_id = ?
    `);

    for (const [key, p] of planMap.entries()) {
      if (dbPlanIds.has(key)) {
        updatePlanStmt.run(p.monthly_price, p.billing_cycle, dbPlanIds.get(key));
      } else {
        const info = insertPlanStmt.run(p.plan_name, p.plan_type, p.monthly_price, p.billing_cycle, p.description);
        dbPlanIds.set(key, info.lastInsertRowid);
      }
    }

    // Remove records in retainly DB that were deleted from source during incremental sync
    if (!replaceAll && records.length > 0) {
      const sourceIds = new Set(records.map(r => String(r.customerId)));
      const localIds = db.prepare('SELECT customer_id FROM CUSTOMERS').all().map(x => x.customer_id);
      const delCust = db.prepare('DELETE FROM CUSTOMERS WHERE customer_id = ?');
      localIds.forEach(lid => {
        if (!sourceIds.has(String(lid))) {
          delCust.run(lid);
        }
      });
    }

    // Process each customer record
    records.forEach((rec, idx) => {
      const custId = String(rec.customerId || `CUST${String(idx + 1).padStart(3, '0')}`);
      const planKey = String(rec.planName || 'Standard').trim().toLowerCase();
      const planId = dbPlanIds.get(planKey) || Array.from(dbPlanIds.values())[0] || 1;
      const planPrice = planMap.get(planKey)?.monthly_price || parseFloat(rec.monthlyPrice) || 59.80;

      const metrics = calculateBehavioralMetrics({ ...rec, monthlyPrice: planPrice });

      // 1. Upsert CUSTOMERS
      const existingCust = db.prepare('SELECT customer_id FROM CUSTOMERS WHERE customer_id = ?').get(custId);
      const custName = rec.customerName || (rec.email ? rec.email.split('@')[0].replace(/[._-]/g, ' ') : custId);
      const regDate = rec.registrationDate || rec.startDate || nowStr.split(' ')[0];

      if (!existingCust) {
        db.prepare(`
          INSERT INTO CUSTOMERS (customer_id, user_id, customer_name, email, registration_date, status)
          VALUES (?, 1, ?, ?, ?, ?)
        `).run(custId, custName, rec.email || `${custId.toLowerCase()}@client.com`, regDate, metrics.normalizedCustomerStatus);
        inserted++;
      } else {
        db.prepare(`
          UPDATE CUSTOMERS SET customer_name = ?, email = ?, status = ? WHERE customer_id = ?
        `).run(custName, rec.email || `${custId.toLowerCase()}@client.com`, metrics.normalizedCustomerStatus, custId);
        updated++;
      }

      // 2. Upsert SUBSCRIPTIONS
      const existingSub = db.prepare('SELECT subscription_id FROM SUBSCRIPTIONS WHERE customer_id = ?').get(custId);
      const subId = existingSub ? existingSub.subscription_id : (rec.subscriptionId || `SUB_${custId}`);
      if (!existingSub) {
        db.prepare(`
          INSERT INTO SUBSCRIPTIONS (subscription_id, customer_id, plan_id, start_date, end_date, subscription_tenure, subscription_status)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subId, custId, planId, rec.startDate || regDate, rec.endDate || null, metrics.tenureMonths, metrics.subscriptionStatus);
      } else {
        db.prepare(`
          UPDATE SUBSCRIPTIONS SET plan_id = ?, subscription_tenure = ?, subscription_status = ? WHERE subscription_id = ?
        `).run(planId, metrics.tenureMonths, metrics.subscriptionStatus, subId);
      }

      // 3. Upsert PAYMENTS
      const custPayments = rec.payments && rec.payments.length > 0
        ? rec.payments
        : [{
            payment_id: `PAY_${custId}`,
            payment_date: rec.paymentDate || nowStr.split(' ')[0],
            amount: planPrice,
            payment_status: rec.latestPaymentStatus || 'Paid'
          }];

      custPayments.forEach((p, pIdx) => {
        const payId = String(p.payment_id || `PAY_${custId}_${pIdx + 1}`);
        const pStatusRaw = String(p.payment_status || 'Paid').toLowerCase();
        const pStatus = pStatusRaw.includes('fail') ? 'Failed' : pStatusRaw.includes('pend') ? 'Pending' : 'Paid';
        const pAmount = parseFloat(p.amount) || planPrice;
        const pDate = p.payment_date || nowStr.split(' ')[0];

        const existingPay = db.prepare('SELECT payment_id FROM PAYMENTS WHERE payment_id = ?').get(payId);
        if (!existingPay) {
          db.prepare(`
            INSERT INTO PAYMENTS (payment_id, customer_id, subscription_id, payment_date, amount, payment_status)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(payId, custId, subId, pDate, pAmount, pStatus);
        } else {
          db.prepare(`
            UPDATE PAYMENTS SET payment_date = ?, amount = ?, payment_status = ? WHERE payment_id = ?
          `).run(pDate, pAmount, pStatus, payId);
        }
      });

      // 4. Upsert USAGE_LOGS
      const existingUsage = db.prepare('SELECT usage_id FROM USAGE_LOGS WHERE customer_id = ?').get(custId);
      if (!existingUsage) {
        db.prepare(`
          INSERT INTO USAGE_LOGS (usage_id, customer_id, usage_date, usage_frequency, activity_level, engagement_score)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(`USG_${custId}`, custId, metrics.usageDate, metrics.effectiveFreq, metrics.activityLevel, metrics.engagementScore);
      } else {
        db.prepare(`
          UPDATE USAGE_LOGS SET usage_date = ?, usage_frequency = ?, activity_level = ?, engagement_score = ? WHERE customer_id = ?
        `).run(metrics.usageDate, metrics.effectiveFreq, metrics.activityLevel, metrics.engagementScore, custId);
      }

      // 5. Upsert CUSTOMER_SEGMENTS
      const existingSeg = db.prepare('SELECT segment_id FROM CUSTOMER_SEGMENTS WHERE customer_id = ?').get(custId);
      const segId = existingSeg ? existingSeg.segment_id : `SEG_${custId}`;
      if (!existingSeg) {
        db.prepare(`
          INSERT INTO CUSTOMER_SEGMENTS (segment_id, customer_id, segment_name, segment_reason, calculated_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(segId, custId, metrics.segmentName, metrics.segmentReason, nowStr);
      } else {
        db.prepare(`
          UPDATE CUSTOMER_SEGMENTS SET segment_name = ?, segment_reason = ?, calculated_at = ? WHERE segment_id = ?
        `).run(metrics.segmentName, metrics.segmentReason, nowStr, segId);
      }

      // 6. Upsert PRICING_RECOMMENDATIONS + REVENUE_SIMULATIONS (Preserve 'Applied' status unless full refresh)
      const existingRec = db.prepare('SELECT recommendation_id, status FROM PRICING_RECOMMENDATIONS WHERE customer_id = ?').get(custId);
      if (!existingRec) {
        const recId = `REC_${custId}`;
        db.prepare(`
          INSERT INTO PRICING_RECOMMENDATIONS (recommendation_id, customer_id, segment_id, recommendation_type, discount_rate, recommended_price, rationale, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
        `).run(recId, custId, segId, metrics.recommendation.type, metrics.recommendation.discount, metrics.recommendation.recommendedPrice, metrics.recommendation.rationale, nowStr);

        db.prepare(`
          INSERT OR REPLACE INTO REVENUE_SIMULATIONS (simulation_id, recommendation_id, simulation_name, estimated_revenue, estimated_retention_rate, simulation_date)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(`SIM_${custId}`, recId, `${metrics.recommendation.type} Forecast`, metrics.recommendation.estRevenue, metrics.recommendation.estRetention, nowStr);
      } else if (existingRec.status !== 'Applied') {
        db.prepare(`
          UPDATE PRICING_RECOMMENDATIONS 
          SET segment_id = ?, recommendation_type = ?, discount_rate = ?, recommended_price = ?, rationale = ?, created_at = ?
          WHERE recommendation_id = ?
        `).run(segId, metrics.recommendation.type, metrics.recommendation.discount, metrics.recommendation.recommendedPrice, metrics.recommendation.rationale, nowStr, existingRec.recommendation_id);
      }
    });

    // Save single active source in DATA_SOURCES
    if (sourceMeta) {
      db.prepare('DELETE FROM DATA_SOURCES').run();
      db.prepare(`
        INSERT INTO DATA_SOURCES (
          source_id, source_name, source_type, host, port, database_name, username, password,
          ssl, selected_tables, column_mappings, sync_frequency, sync_time, import_mode,
          status, last_error, last_sync_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Connected', NULL, ?, ?)
      `).run(
        sourceMeta.source_id || 'ACTIVE_SOURCE',
        sourceMeta.source_name,
        sourceMeta.source_type || 'MySQL',
        sourceMeta.host || 'localhost',
        parseInt(sourceMeta.port, 10) || 3306,
        sourceMeta.database_name || '',
        sourceMeta.username || '',
        sourceMeta.password || '',
        sourceMeta.ssl ? 1 : 0,
        JSON.stringify(sourceMeta.selected_tables || []),
        JSON.stringify(sourceMeta.column_mappings || {}),
        sourceMeta.sync_frequency || 'Real-Time (Every 30 Seconds)',
        sourceMeta.sync_time || '12:00 AM',
        sourceMeta.import_mode || 'Full Refresh (Replace & Sync)',
        nowStr,
        nowStr
      );
    }
  });

  tx();

  const triggerLabel = sourceMeta?.source_type === 'CSV'
    ? `CSV Import (${sourceMeta.database_name || sourceMeta.source_name})`
    : `MySQL Sync (${sourceMeta?.database_name || 'Client DB'})`;
  const autoApplySummary = runAutoApplyEngine({ triggerSource: triggerLabel });

  return {
    success: true,
    processedCount: records.length,
    inserted,
    updated,
    plansCount: planMap.size,
    syncedAt: nowStr,
    autoApplySummary
  };
}

// ==========================================
// MYSQL FULL & REAL-TIME SYNC EXTRACTOR
// ==========================================
async function syncFromMysqlConfig(config, { selectedTables = [], columnMappings = {}, replaceAll = false } = {}) {
  const mysqlCfg = buildMysqlConfig(config);
  if (!mysqlCfg.database) {
    throw new Error('Database Name is required');
  }

  let conn;
  try {
    conn = await mysql.createConnection(mysqlCfg);

    // Get all tables in client MySQL database
    const [rawTables] = await conn.query('SHOW TABLES');
    const allTables = rawTables.map(r => Object.values(r)[0]);

    const tablesToRead = selectedTables && selectedTables.length > 0
      ? selectedTables.filter(t => allTables.includes(t))
      : allTables.filter(isLikelyRelevantTable);

    const effectiveTables = tablesToRead.length > 0 ? tablesToRead : allTables;
    if (effectiveTables.length === 0) {
      throw new Error(`No tables found inside MySQL database "${mysqlCfg.database}".`);
    }

    // Fetch table contents into memory maps
    const tableData = {};
    for (const tName of effectiveTables) {
      const [rows] = await conn.query(`SELECT * FROM ${conn.escapeId(tName)}`);
      tableData[tName] = rows;
    }

    // Helper to extract table/column from mapping string ("table.col" or "col")
    const parseMapping = (val) => {
      if (!val || typeof val !== 'string') return { table: null, col: null };
      if (val.includes('.')) {
        const [tbl, ...rest] = val.split('.');
        return { table: tbl, col: rest.join('.') };
      }
      return { table: null, col: val };
    };

    // Identify primary customer table
    const idMap = parseMapping(columnMappings.customerId);
    let primaryCustTable = effectiveTables.find(t => /cust|user|client|member|account/i.test(t) && !/sub|pay|log|usage|plan/i.test(t));
    if (!primaryCustTable && idMap.table && effectiveTables.includes(idMap.table)) {
      primaryCustTable = idMap.table;
    }
    if (!primaryCustTable) primaryCustTable = effectiveTables[0];

    // Identify auxiliary tables
    const plansTable = effectiveTables.find(t => t !== primaryCustTable && /plan|tier|package|product/i.test(t));
    const subsTable = effectiveTables.find(t => t !== primaryCustTable && /sub|membership|contract/i.test(t));
    const paymentsTable = effectiveTables.find(t => t !== primaryCustTable && /pay|trans|bill|invoice/i.test(t));
    const usageTable = effectiveTables.find(t => t !== primaryCustTable && /usage|log|activity|event/i.test(t));

    // Build plans list and lookup maps
    const discoveredPlans = [];
    const plansById = new Map();
    const plansByName = new Map();

    if (plansTable && tableData[plansTable]) {
      tableData[plansTable].forEach(pr => {
        const pId = pr.plan_id ?? pr.id;
        const pName = pr.plan_name ?? pr.name ?? pr.tier ?? pr.package_name ?? `Plan ${pId}`;
        const pPrice = parseFloat(pr.monthly_price ?? pr.price ?? pr.amount ?? 59.80);
        const planObj = {
          plan_id: pId,
          plan_name: pName,
          plan_type: pr.plan_type || `${pName} Tier`,
          monthly_price: pPrice,
          billing_cycle: pr.billing_cycle || 'Monthly',
          description: pr.description || ''
        };
        discoveredPlans.push(planObj);
        if (pId !== undefined) plansById.set(String(pId), planObj);
        plansByName.set(String(pName).toLowerCase(), planObj);
      });
    }

    // Index helper for customer_id foreign keys
    const getRowCustKey = (row) => {
      if (!row) return null;
      const val = row.customer_id ?? row.cust_id ?? row.user_id ?? row.client_id ?? row.member_id ?? row.id;
      return val !== undefined && val !== null ? String(val) : null;
    };

    const subsByCust = new Map();
    if (subsTable && tableData[subsTable]) {
      tableData[subsTable].forEach(sr => {
        const k = getRowCustKey(sr);
        if (k) subsByCust.set(k, sr);
      });
    }

    const paymentsByCust = new Map();
    if (paymentsTable && tableData[paymentsTable]) {
      tableData[paymentsTable].forEach(pr => {
        const k = getRowCustKey(pr);
        if (k) {
          if (!paymentsByCust.has(k)) paymentsByCust.set(k, []);
          paymentsByCust.get(k).push(pr);
        }
      });
    }

    const usageByCust = new Map();
    if (usageTable && tableData[usageTable]) {
      tableData[usageTable].forEach(ur => {
        const k = getRowCustKey(ur);
        if (k) usageByCust.set(k, ur);
      });
    }

    // Build unified records
    const primaryRows = tableData[primaryCustTable] || [];
    const records = primaryRows.map((cRow, idx) => {
      const idCol = idMap.table === primaryCustTable && idMap.col ? idMap.col : null;
      const custId = String(
        (idCol ? cRow[idCol] : null) ??
        cRow.customer_id ?? cRow.cust_id ?? cRow.user_id ?? cRow.id ?? `CUST${String(idx + 1).padStart(3, '0')}`
      );

      const subRow = subsByCust.get(custId) || {};
      const payRows = paymentsByCust.get(custId) || [];
      const sortedPays = [...payRows].sort((a, b) => String(b.payment_date || '').localeCompare(String(a.payment_date || '')));
      const latestPay = sortedPays[0] || {};
      const usageRow = usageByCust.get(custId) || {};

      // Plan lookup via subRow or direct cRow
      const subPlanId = subRow.plan_id ?? cRow.plan_id;
      const linkedPlan = (subPlanId !== undefined ? plansById.get(String(subPlanId)) : null) ||
        (subRow.plan_name ? plansByName.get(String(subRow.plan_name).toLowerCase()) : null) ||
        (cRow.plan_name ? plansByName.get(String(cRow.plan_name).toLowerCase()) : null);

      const readMappedOrFallback = (mappingKey, aliases) => {
        const m = parseMapping(columnMappings[mappingKey]);
        if (m.col) {
          if (m.table === primaryCustTable && cRow[m.col] !== undefined) return cRow[m.col];
          if (m.table === subsTable && subRow[m.col] !== undefined) return subRow[m.col];
          if (m.table === plansTable && linkedPlan && linkedPlan[m.col] !== undefined) return linkedPlan[m.col];
          if (m.table === paymentsTable && latestPay[m.col] !== undefined) return latestPay[m.col];
          if (m.table === usageTable && usageRow[m.col] !== undefined) return usageRow[m.col];
          // Check column name directly across rows
          for (const obj of [cRow, subRow, latestPay, usageRow]) {
            if (obj && obj[m.col] !== undefined) return obj[m.col];
          }
        }
        for (const obj of [cRow, subRow, linkedPlan, latestPay, usageRow]) {
          if (!obj) continue;
          for (const alias of aliases) {
            if (obj[alias] !== undefined && obj[alias] !== null && obj[alias] !== '') return obj[alias];
          }
        }
        return null;
      };

      const emailVal = readMappedOrFallback('email', ['email', 'email_address', 'user_email']);
      const nameVal = readMappedOrFallback('customerName', ['customer_name', 'full_name', 'name', 'username']);
      const planNameVal = readMappedOrFallback('planName', ['plan_name', 'tier', 'package_name', 'plan']) || linkedPlan?.plan_name || 'Standard';
      const amountVal = readMappedOrFallback('monthlyAmount', ['monthly_price', 'amount', 'price', 'cost', 'fee']) ?? linkedPlan?.monthly_price;
      const startDateVal = readMappedOrFallback('startDate', ['start_date', 'registration_date', 'created_at', 'joined_at']);
      const statusVal = readMappedOrFallback('status', ['status', 'subscription_status', 'account_status']) || 'Active';
      const lastActiveVal = readMappedOrFallback('lastActiveDate', ['last_login', 'usage_date', 'last_active_at', 'last_active']);
      const usageFreqVal = readMappedOrFallback('usageFrequency', ['usage_frequency', 'login_count', 'activity_count']);
      const payStatusVal = readMappedOrFallback('paymentStatus', ['payment_status', 'pay_status', 'billing_status']);

      const failedCount = payRows.filter(p => String(p.payment_status || '').toLowerCase().includes('fail')).length;

      return {
        customerId: custId,
        customerName: nameVal,
        email: emailVal || `${custId.toLowerCase()}@client.com`,
        registrationDate: cRow.registration_date || startDateVal,
        startDate: startDateVal,
        endDate: subRow.end_date || cRow.end_date || null,
        status: statusVal,
        subscriptionId: subRow.subscription_id || null,
        planName: planNameVal,
        monthlyPrice: amountVal ? parseFloat(amountVal) : 59.80,
        lastActiveDate: lastActiveVal,
        usageFrequency: usageFreqVal != null ? Number(usageFreqVal) : null,
        activityLevel: usageRow.activity_level || null,
        latestPaymentStatus: payStatusVal || latestPay.payment_status || 'Paid',
        paymentDate: latestPay.payment_date || null,
        failedPaymentsCount: failedCount,
        payments: payRows.map((pr, pIdx) => ({
          payment_id: pr.payment_id || pr.id || `PAY_${custId}_${pIdx + 1}`,
          payment_date: pr.payment_date || pr.created_at || getKLDate(),
          amount: parseFloat(pr.amount ?? pr.total ?? amountVal) || 59.80,
          payment_status: pr.payment_status || pr.status || 'Paid'
        }))
      };
    });

    const sourceMeta = {
      source_id: 'ACTIVE_MYSQL_SOURCE',
      source_name: `${mysqlCfg.database} (${mysqlCfg.host}:${mysqlCfg.port})`,
      source_type: 'MySQL',
      host: mysqlCfg.host,
      port: mysqlCfg.port,
      database_name: mysqlCfg.database,
      username: mysqlCfg.user,
      password: mysqlCfg.password,
      ssl: !!mysqlCfg.ssl,
      selected_tables: effectiveTables,
      column_mappings: columnMappings,
      sync_frequency: config.syncFrequency || 'Real-Time (Every 30 Seconds)',
      sync_time: config.syncTime || '12:00 AM',
      import_mode: config.importMode || (replaceAll ? 'Full Refresh (Replace & Sync)' : 'Sync Updates & New Records')
    };

    const result = commitUnifiedRecords({
      records,
      plans: discoveredPlans,
      sourceMeta,
      replaceAll
    });

    return {
      ...result,
      database: mysqlCfg.database,
      tablesSynced: effectiveTables
    };
  } catch (err) {
    throw new Error(formatMysqlError(err, config));
  } finally {
    if (conn) {
      await conn.end().catch(() => {});
    }
  }
}

// ==========================================
// CSV BATCH INGESTION ENGINE
// ==========================================
function ingestCsvData({ filename, rows = [], columnMappings = {}, importMode = 'Full overwrite' }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('CSV file contains no customer rows to import.');
  }

  const getVal = (row, mappedCol, aliases) => {
    if (mappedCol && row[mappedCol] !== undefined && row[mappedCol] !== '') return row[mappedCol];
    for (const a of aliases) {
      if (row[a] !== undefined && row[a] !== '') return row[a];
    }
    return null;
  };

  const records = rows.map((row, idx) => {
    const custId = String(getVal(row, columnMappings.customerId, ['customer_id', 'id', 'Customer ID', 'cust_id']) || `CSV_${String(idx + 1).padStart(3, '0')}`);
    const planNameRaw = String(getVal(row, columnMappings.planName, ['plan_name', 'plan', 'Plan', 'tier']) || 'Standard');
    const cleanPlanName = planNameRaw.replace(/\s*\([^)]*\)/g, '').trim() || 'Standard';

    const rawPrice = getVal(row, columnMappings.monthlyAmount, ['amount', 'monthly_price', 'price', 'Monthly Price']);
    let parsedPrice = rawPrice ? parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) : NaN;
    if (isNaN(parsedPrice)) {
      const m = planNameRaw.match(/([0-9]+(?:\.[0-9]+)?)/);
      parsedPrice = m ? parseFloat(m[1]) : (cleanPlanName.toLowerCase().includes('basic') ? 29.60 : cleanPlanName.toLowerCase().includes('prem') ? 99.90 : 59.80);
    }

    return {
      customerId: custId,
      customerName: getVal(row, columnMappings.customerName, ['customer_name', 'name', 'Name', 'full_name']) || custId,
      email: getVal(row, columnMappings.email, ['email', 'Email', 'email_address']) || `${custId.toLowerCase()}@customer.com`,
      startDate: getVal(row, columnMappings.startDate, ['start_date', 'registration_date', 'created_at']),
      status: getVal(row, columnMappings.status, ['status', 'Status', 'subscription_status']) || 'Active',
      lastActiveDate: getVal(row, columnMappings.lastActiveDate, ['last_login', 'usage_date', 'last_active']),
      planName: cleanPlanName,
      monthlyPrice: parsedPrice,
      latestPaymentStatus: getVal(row, null, ['payment_status', 'Payment Status']) || 'Paid'
    };
  });

  const replaceAll = String(importMode).toLowerCase().includes('overwrite') || String(importMode).toLowerCase().includes('full');

  const result = commitUnifiedRecords({
    records,
    plans: [],
    sourceMeta: {
      source_id: 'ACTIVE_CSV_SOURCE',
      source_name: filename || 'uploaded_customers.csv',
      source_type: 'CSV',
      host: 'Local Upload',
      port: 0,
      database_name: filename || 'uploaded_customers.csv',
      username: 'Manual Import',
      password: '',
      ssl: false,
      selected_tables: ['CUSTOMERS', 'SUBSCRIPTIONS'],
      column_mappings: columnMappings,
      sync_frequency: 'Manual',
      sync_time: '-',
      import_mode: importMode
    },
    replaceAll
  });

  return {
    ...result,
    filename: filename || 'uploaded_customers.csv',
    totalRowsImported: records.length,
    columnsMapped: Object.keys(columnMappings).length || 7,
    schemaTableTarget: 'CUSTOMERS & SUBSCRIPTIONS'
  };
}

// ==========================================
// REAL-TIME BACKGROUND SYNC POLLING
// ==========================================
let syncIntervalTimer = null;

async function runActiveSourceSync(replaceAll = false) {
  const source = db.prepare("SELECT * FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1").get();
  if (!source) {
    throw new Error('No external MySQL database is currently connected. Please connect a MySQL database first.');
  }
  if (source.source_type !== 'MySQL') {
    throw new Error(`Current active source (${source.source_name}) is a CSV import. Connect a MySQL database to enable live database syncing.`);
  }

  let selectedTables = [];
  let columnMappings = {};
  try { selectedTables = JSON.parse(source.selected_tables || '[]'); } catch (e) {}
  try { columnMappings = JSON.parse(source.column_mappings || '{}'); } catch (e) {}

  try {
    const result = await syncFromMysqlConfig({
      host: source.host,
      port: source.port,
      dbName: source.database_name,
      username: source.username,
      password: source.password,
      ssl: !!source.ssl,
      syncFrequency: source.sync_frequency,
      syncTime: source.sync_time,
      importMode: source.import_mode
    }, { selectedTables, columnMappings, replaceAll });

    return result;
  } catch (err) {
    db.prepare('UPDATE DATA_SOURCES SET status = ?, last_error = ? WHERE source_id = ?')
      .run('Connection Error', err.message, source.source_id);
    throw err;
  }
}

function startBackgroundSync() {
  if (syncIntervalTimer) return;

  syncIntervalTimer = setInterval(async () => {
    try {
      const source = db.prepare("SELECT * FROM DATA_SOURCES WHERE source_type = 'MySQL' ORDER BY last_sync_at DESC LIMIT 1").get();
      if (source && source.sync_frequency && source.sync_frequency.toLowerCase().includes('real-time')) {
        await runActiveSourceSync(false);
      }
    } catch (err) {
      // Quietly handle connection unavailable errors without crashing backend
      console.warn('[Real-Time Sync] Waiting for client MySQL connection:', err.message);
    }
  }, 30000);
}

function disconnectActiveSource() {
  const existing = db.prepare('SELECT source_id, source_name, source_type, database_name FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1').get() || null;

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM DATA_SOURCES').run();
    db.prepare('DELETE FROM DECISION_AUDIT_LOGS').run();
    db.prepare('DELETE FROM PAYMENTS').run();
    db.prepare('DELETE FROM USAGE_LOGS').run();
    db.prepare('DELETE FROM REVENUE_SIMULATIONS').run();
    db.prepare('DELETE FROM PRICING_RECOMMENDATIONS').run();
    db.prepare('DELETE FROM CUSTOMER_SEGMENTS').run();
    db.prepare('DELETE FROM SUBSCRIPTIONS').run();
    db.prepare('DELETE FROM SUBSCRIPTION_PLANS').run();
    db.prepare('DELETE FROM CUSTOMERS').run();
  });
  tx();

  return existing;
}

module.exports = {
  testMysqlConnection,
  syncFromMysqlConfig,
  ingestCsvData,
  runActiveSourceSync,
  disconnectActiveSource,
  startBackgroundSync
};
