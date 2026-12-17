const bcrypt = require('bcryptjs');
const { db, initSchema } = require('./database');

async function seed() {
  console.log('Initializing database schema...');
  initSchema();

  console.log('Clearing existing data...');
  db.exec(`
    DROP TABLE IF EXISTS REPORTS;
    DROP TABLE IF EXISTS REVENUE_SIMULATIONS;
    DROP TABLE IF EXISTS PRICING_RECOMMENDATIONS;
    DROP TABLE IF EXISTS CUSTOMER_SEGMENTS;
    DROP TABLE IF EXISTS USAGE_LOGS;
    DROP TABLE IF EXISTS PAYMENTS;
    DROP TABLE IF EXISTS SUBSCRIPTIONS;
    DROP TABLE IF EXISTS SUBSCRIPTION_PLANS;
    DROP TABLE IF EXISTS CUSTOMERS;
    DROP TABLE IF EXISTS USERS;
  `);
  initSchema();

  console.log('Seeding Users...');
  const passwordHash = await bcrypt.hash('password123', 10);
  
  const insertUser = db.prepare(`
    INSERT INTO USERS (user_id, name, email, password_hash, role, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(1, 'Muhammad Nabil', 'bil@gmail.com', passwordHash, 'Business Owner', '2025-01-10 09:00:00');
  insertUser.run(2, 'Sarah Jenkins', 'sarah.j@retainly.io', passwordHash, 'Marketing Strategist', '2025-02-01 11:30:00');
  insertUser.run(3, 'Alex Rivera', 'alex.r@retainly.io', passwordHash, 'Product Manager', '2025-02-15 14:15:00');

  console.log('Seeding Subscription Plans...');
  const insertPlan = db.prepare(`
    INSERT INTO SUBSCRIPTION_PLANS (plan_id, plan_name, plan_type, monthly_price, billing_cycle, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertPlan.run(1, 'Basic', 'Standard Tier', 29.60, 'Monthly', 'Essential dynamic pricing telemetry and retention alerts for early-stage SaaS');
  insertPlan.run(2, 'Standard', 'Pro Tier', 59.80, 'Monthly', 'Full customer segmentation, churn prediction, and dynamic discount simulator');
  insertPlan.run(3, 'Premium', 'Enterprise Tier', 99.90, 'Monthly', 'Automated ML pricing recommendations, multi-tier cohort analytics, and priority integrations');

  console.log('Seeding 42 Realistic SaaS Customers...');
  const customerRawData = [
    { id: 'CUST001', name: 'Arif Hakimi', email: 'arif.hakimi@techmalaysia.my', reg: '2025-01-12', planId: 3, tenure: 22, status: 'Active', seg: 'Loyal', score: 94.5, act: 'High', freq: 112 },
    { id: 'CUST002', name: 'Siti Nurhaliza', email: 'siti.nurhaliza@creativeflow.com', reg: '2025-02-18', planId: 2, tenure: 20, status: 'Active', seg: 'Loyal', score: 91.0, act: 'High', freq: 95 },
    { id: 'CUST003', name: 'Daniel Lee', email: 'daniel.lee@fintechhub.sg', reg: '2025-03-05', planId: 3, tenure: 19, status: 'At Risk', seg: 'At Risk', score: 42.0, act: 'Low', freq: 18 },
    { id: 'CUST004', name: 'Amanda Brown', email: 'amanda.b@cloudscale.io', reg: '2025-04-10', planId: 1, tenure: 18, status: 'Active', seg: 'Active', score: 78.2, act: 'Medium', freq: 64 },
    { id: 'CUST005', name: 'Marcus Wong', email: 'marcus.wong@nexusai.co', reg: '2025-05-14', planId: 3, tenure: 17, status: 'Active', seg: 'Loyal', score: 96.8, act: 'High', freq: 128 },
    { id: 'CUST006', name: 'Farah Khan', email: 'farah.khan@ventureapex.com', reg: '2025-06-20', planId: 2, tenure: 16, status: 'At Risk', seg: 'At Risk', score: 38.5, act: 'Low', freq: 14 },
    { id: 'CUST007', name: 'Jason Tan', email: 'jason.tan@datawave.com.sg', reg: '2025-07-02', planId: 2, tenure: 15, status: 'Active', seg: 'Active', score: 82.4, act: 'High', freq: 88 },
    { id: 'CUST008', name: 'Aisyah Rahim', email: 'aisyah.r@borneoconsult.com', reg: '2025-07-19', planId: 1, tenure: 15, status: 'Active', seg: 'Active', score: 71.3, act: 'Medium', freq: 52 },
    { id: 'CUST009', name: 'Kevin Zhao', email: 'kevin.zhao@quantumsys.com', reg: '2025-08-01', planId: 3, tenure: 14, status: 'Active', seg: 'Loyal', score: 89.9, act: 'High', freq: 104 },
    { id: 'CUST010', name: 'Priya Sharma', email: 'priya.s@optima-retail.com', reg: '2025-08-15', planId: 2, tenure: 14, status: 'Cancelled', seg: 'Inactive', score: 12.0, act: 'None', freq: 2 },
    { id: 'CUST011', name: 'Chloe Bennett', email: 'chloe.bennett@peakdesign.au', reg: '2025-09-04', planId: 3, tenure: 13, status: 'Active', seg: 'Loyal', score: 92.1, act: 'High', freq: 110 },
    { id: 'CUST012', name: 'Ryan O\'Connor', email: 'ryan.oc@dublincode.ie', reg: '2025-09-22', planId: 1, tenure: 13, status: 'At Risk', seg: 'At Risk', score: 45.2, act: 'Low', freq: 21 },
    { id: 'CUST013', name: 'Nurul Huda', email: 'nurul.huda@myfintech.my', reg: '2025-10-10', planId: 2, tenure: 12, status: 'Active', seg: 'Active', score: 79.5, act: 'Medium', freq: 73 },
    { id: 'CUST014', name: 'Liam Chen', email: 'liam.chen@synthetix.hk', reg: '2025-10-25', planId: 3, tenure: 12, status: 'Active', seg: 'Loyal', score: 95.0, act: 'High', freq: 120 },
    { id: 'CUST015', name: 'Elena Rostova', email: 'elena.rostova@cyberguard.eu', reg: '2025-11-08', planId: 2, tenure: 11, status: 'Active', seg: 'Active', score: 84.0, act: 'High', freq: 86 },
    { id: 'CUST016', name: 'Tariq Mansoor', email: 'tariq.m@dubaiventures.ae', reg: '2025-11-20', planId: 3, tenure: 11, status: 'At Risk', seg: 'At Risk', score: 34.0, act: 'Low', freq: 11 },
    { id: 'CUST017', name: 'Jessica Miller', email: 'jmiller@stratosecom.com', reg: '2025-12-05', planId: 1, tenure: 10, status: 'Active', seg: 'Active', score: 68.4, act: 'Medium', freq: 48 },
    { id: 'CUST018', name: 'David Kim', email: 'david.kim@seoultech.kr', reg: '2025-12-18', planId: 3, tenure: 10, status: 'Active', seg: 'Loyal', score: 93.6, act: 'High', freq: 115 },
    { id: 'CUST019', name: 'Fatima Zahra', email: 'f.zahra@atlasanalytics.ma', reg: '2026-01-07', planId: 2, tenure: 9, status: 'Active', seg: 'Active', score: 76.5, act: 'Medium', freq: 68 },
    { id: 'CUST020', name: 'Adam Smith', email: 'adam.smith@highlanddata.uk', reg: '2026-01-22', planId: 1, tenure: 9, status: 'Cancelled', seg: 'Inactive', score: 8.5, act: 'None', freq: 0 },
    { id: 'CUST021', name: 'Ling Wei', email: 'ling.wei@shanghaisoft.cn', reg: '2026-02-03', planId: 3, tenure: 8, status: 'Active', seg: 'Loyal', score: 88.3, act: 'High', freq: 99 },
    { id: 'CUST022', name: 'Oliver Davies', email: 'oliver.d@manchestermedia.co.uk', reg: '2026-02-19', planId: 2, tenure: 8, status: 'Active', seg: 'Active', score: 74.0, act: 'Medium', freq: 61 },
    { id: 'CUST023', name: 'Sophia Martinez', email: 'smartinez@solarmarkets.es', reg: '2026-03-01', planId: 1, tenure: 7, status: 'At Risk', seg: 'At Risk', score: 41.5, act: 'Low', freq: 17 },
    { id: 'CUST024', name: 'Benjamin Taylor', email: 'btaylor@austinlogic.io', reg: '2026-03-15', planId: 3, tenure: 7, status: 'Active', seg: 'Active', score: 85.0, act: 'High', freq: 92 },
    { id: 'CUST025', name: 'Maya Patel', email: 'maya.patel@mumbaistartups.in', reg: '2026-04-02', planId: 2, tenure: 6, status: 'Active', seg: 'Active', score: 80.2, act: 'Medium', freq: 70 },
    { id: 'CUST026', name: 'Lucas Hernandez', email: 'lhernandez@saopaulotrade.br', reg: '2026-04-20', planId: 1, tenure: 6, status: 'Active', seg: 'Active', score: 65.0, act: 'Medium', freq: 44 },
    { id: 'CUST027', name: 'Zara Al-Mansoor', email: 'zara.m@qatarfintech.qa', reg: '2026-05-06', planId: 3, tenure: 5, status: 'Active', seg: 'Active', score: 86.4, act: 'High', freq: 90 },
    { id: 'CUST028', name: 'Henry Wilson', email: 'hwilson@torontosaas.ca', reg: '2026-05-23', planId: 2, tenure: 5, status: 'At Risk', seg: 'At Risk', score: 39.0, act: 'Low', freq: 15 },
    { id: 'CUST029', name: 'Aisha Abdullah', email: 'aisha.a@riyadhlogistics.sa', reg: '2026-06-04', planId: 1, tenure: 4, status: 'Active', seg: 'Active', score: 72.8, act: 'Medium', freq: 56 },
    { id: 'CUST030', name: 'Nathan Clark', email: 'nathan.c@bostondynamics.tech', reg: '2026-06-25', planId: 3, tenure: 4, status: 'Active', seg: 'Active', score: 83.1, act: 'High', freq: 85 },
    { id: 'CUST031', name: 'Hannah Scott', email: 'hscott@aucklandmedia.nz', reg: '2026-07-08', planId: 2, tenure: 3, status: 'Active', seg: 'Active', score: 77.0, act: 'Medium', freq: 62 },
    { id: 'CUST032', name: 'Samuel Green', email: 'samuel.green@nordicdata.se', reg: '2026-07-22', planId: 1, tenure: 3, status: 'Cancelled', seg: 'Inactive', score: 15.0, act: 'None', freq: 3 },
    { id: 'CUST033', name: 'Emily White', email: 'emily.white@chicagoanalytics.com', reg: '2026-08-05', planId: 3, tenure: 2, status: 'Active', seg: 'New', score: 87.5, act: 'High', freq: 79 },
    { id: 'CUST034', name: 'Dylan Evans', email: 'dylan.e@cardiffsystems.co.uk', reg: '2026-08-18', planId: 2, tenure: 2, status: 'Active', seg: 'New', score: 73.4, act: 'Medium', freq: 55 },
    { id: 'CUST035', name: 'Grace Kelly', email: 'gkelly@sydneydigital.com.au', reg: '2026-09-01', planId: 1, tenure: 1, status: 'Active', seg: 'New', score: 69.0, act: 'Medium', freq: 40 },
    { id: 'CUST036', name: 'Matthew King', email: 'mking@vancouverservices.ca', reg: '2026-09-12', planId: 3, tenure: 1, status: 'Active', seg: 'New', score: 88.0, act: 'High', freq: 82 },
    { id: 'CUST037', name: 'Olivia Lewis', email: 'olivia.lewis@berlinhub.de', reg: '2026-09-20', planId: 2, tenure: 1, status: 'At Risk', seg: 'At Risk', score: 32.5, act: 'Low', freq: 9 },
    { id: 'CUST038', name: 'Joshua Hall', email: 'jhall@amsterdamcloud.nl', reg: '2026-09-28', planId: 1, tenure: 1, status: 'Active', seg: 'New', score: 75.0, act: 'Medium', freq: 50 },
    { id: 'CUST039', name: 'Rebecca Moore', email: 'rmoore@tokyotech.jp', reg: '2026-10-05', planId: 3, tenure: 1, status: 'Active', seg: 'New', score: 92.5, act: 'High', freq: 94 },
    { id: 'CUST040', name: 'Christopher Harris', email: 'c.harris@melbourneapps.io', reg: '2026-10-12', planId: 2, tenure: 1, status: 'Active', seg: 'New', score: 70.0, act: 'Medium', freq: 45 },
    { id: 'CUST041', name: 'Zainab Qasim', email: 'zainab.q@karachitech.pk', reg: '2026-10-18', planId: 1, tenure: 1, status: 'Active', seg: 'New', score: 66.0, act: 'Medium', freq: 38 },
    { id: 'CUST042', name: 'Lucas Meyer', email: 'lucas.m@zurichfinance.ch', reg: '2026-10-22', planId: 3, tenure: 1, status: 'Active', seg: 'New', score: 85.0, act: 'High', freq: 81 }
  ];

  const planPrices = { 1: 29.60, 2: 59.80, 3: 99.90 };

  const insertCust = db.prepare(`
    INSERT INTO CUSTOMERS (customer_id, user_id, customer_name, email, registration_date, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertSub = db.prepare(`
    INSERT INTO SUBSCRIPTIONS (subscription_id, customer_id, plan_id, start_date, end_date, subscription_tenure, subscription_status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPayment = db.prepare(`
    INSERT INTO PAYMENTS (payment_id, customer_id, subscription_id, payment_date, amount, payment_status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertUsage = db.prepare(`
    INSERT INTO USAGE_LOGS (usage_id, customer_id, usage_date, usage_frequency, activity_level, engagement_score)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertSegment = db.prepare(`
    INSERT INTO CUSTOMER_SEGMENTS (segment_id, customer_id, segment_name, segment_reason, calculated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertRec = db.prepare(`
    INSERT INTO PRICING_RECOMMENDATIONS (recommendation_id, customer_id, segment_id, recommendation_type, discount_rate, recommended_price, rationale, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertSim = db.prepare(`
    INSERT INTO REVENUE_SIMULATIONS (simulation_id, recommendation_id, simulation_name, estimated_revenue, estimated_retention_rate, loyal_discount, at_risk_discount, new_user_discount, win_back_discount, base_price_adjustment, baseline_revenue, net_clv_impact, leakage_prevented, simulation_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const segmentReasons = {
    Loyal: 'Tenure > 12 months with continuous high engagement (>88) and uninterrupted payment track record',
    Active: 'Consistent platform utilization with positive feature consumption and healthy retention probability',
    'At Risk': 'Engagement dropped > 40% in last 30 days, or payment retry warnings detected; urgent intervention recommended',
    Inactive: 'Cancelled subscription or dormant activity for over 60 consecutive days',
    New: 'Onboarded within the last 90 days; strong activation metrics and initial adoption phase'
  };

  let recCount = 1;
  let simCount = 1;

  for (let i = 0; i < customerRawData.length; i++) {
    const c = customerRawData[i];
    const subId = `SUB${String(i + 1).padStart(3, '0')}`;
    const segId = `SEG${String(i + 1).padStart(3, '0')}`;
    const useId = `USE${String(i + 1).padStart(3, '0')}`;

    // 1. Insert Customer
    insertCust.run(c.id, 1, c.name, c.email, c.reg, c.status);

    // 2. Insert Subscription
    const subStatus = c.status === 'Cancelled' ? 'Cancelled' : 'Active';
    insertSub.run(subId, c.id, c.planId, c.reg, null, c.tenure, subStatus);

    // 3. Insert Payments (up to 3 recent payments per customer)
    const basePrice = planPrices[c.planId];
    const paymentMonths = Math.min(3, c.tenure);
    for (let p = 1; p <= paymentMonths; p++) {
      const payId = `PAY${String(i * 3 + p).padStart(4, '0')}`;
      const payDate = `2026-${String(11 - p).padStart(2, '0')}-05`;
      let payStatus = 'Paid';
      if (c.status === 'At Risk' && p === 1) payStatus = 'Failed';
      if (c.status === 'Cancelled' && p === 1) payStatus = 'Failed';
      insertPayment.run(payId, c.id, subId, payDate, basePrice, payStatus);
    }

    // 4. Insert Usage Log
    insertUsage.run(useId, c.id, '2026-10-25', c.freq, c.act, c.score);

    // 5. Insert Customer Segment
    const reason = segmentReasons[c.seg] || 'Standard algorithmic customer classification';
    insertSegment.run(segId, c.id, c.seg, reason, '2026-10-26 04:00:00');

    // 6. Pricing Recommendations & Simulations
    if (c.seg === 'At Risk') {
      const recId = `REC${String(recCount++).padStart(3, '0')}`;
      const discount = 0.25; // 25% retention discount
      const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
      const rationale = 'Usage score dropped below 40% with churn warning. 25% temporary retention relief recovers subscription and halts churn.';
      insertRec.run(recId, c.id, segId, 'Retention Incentive', discount, recPrice, rationale, 'Pending', '2026-10-27 10:15:00');

      const simId = `SIM${String(simCount++).padStart(3, '0')}`;
      const estRev = parseFloat((recPrice * 12).toFixed(2));
      insertSim.run(simId, recId, 'At-Risk Churn Mitigation Simulation', estRev, 84.5, 15, 25, 10, 30, 0, basePrice * 12, 142.50, 48.20, '2026-10-27 10:15:30');
    } else if (c.seg === 'Loyal') {
      const recId = `REC${String(recCount++).padStart(3, '0')}`;
      const discount = 0.15; // 15% loyalty VIP lock-in
      const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
      const rationale = 'Long-standing high engagement subscriber (>12 mo). 15% VIP annual commitment lock-in maximizes CLV and prevents future price sensitivity.';
      insertRec.run(recId, c.id, segId, 'Loyalty Reward', discount, recPrice, rationale, 'Pending', '2026-10-27 11:30:00');

      const simId = `SIM${String(simCount++).padStart(3, '0')}`;
      const estRev = parseFloat((recPrice * 12).toFixed(2));
      insertSim.run(simId, recId, 'VIP Annual Lock-In Simulation', estRev, 96.2, 15, 25, 10, 30, 0, basePrice * 12, 280.40, 92.10, '2026-10-27 11:30:45');
    } else if (c.seg === 'New') {
      const recId = `REC${String(recCount++).padStart(3, '0')}`;
      const discount = 0.10; // 10% welcome offer
      const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
      const rationale = 'Early adoption phase (<2 mo tenure). 10% renewal incentive cements platform habit loop and promotes first-quarter retention.';
      insertRec.run(recId, c.id, segId, 'Welcome Offer', discount, recPrice, rationale, 'Pending', '2026-10-27 14:00:00');

      const simId = `SIM${String(simCount++).padStart(3, '0')}`;
      const estRev = parseFloat((recPrice * 12).toFixed(2));
      insertSim.run(simId, recId, 'New User Habit Formation Model', estRev, 89.0, 15, 25, 10, 30, 0, basePrice * 12, 88.00, 24.50, '2026-10-27 14:00:15');
    } else if (c.seg === 'Inactive') {
      const recId = `REC${String(recCount++).padStart(3, '0')}`;
      const discount = 0.30; // 30% win-back
      const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
      const rationale = 'Dormant or cancelled subscriber. 30% win-back promotional rate incentivizes immediate platform reactivation.';
      insertRec.run(recId, c.id, segId, 'Win-Back Campaign', discount, recPrice, rationale, 'Pending', '2026-10-27 16:00:00');

      const simId = `SIM${String(simCount++).padStart(3, '0')}`;
      const estRev = parseFloat((recPrice * 12).toFixed(2));
      insertSim.run(simId, recId, 'Win-Back Reactivation Campaign', estRev, 62.0, 15, 25, 10, 30, 0, basePrice * 12, 190.00, 75.00, '2026-10-27 16:00:30');
    } else if (c.status === 'Active' && i % 3 === 0) {
      const recId = `REC${String(recCount++).padStart(3, '0')}`;
      const discount = 0.10; // 10% loyalty lock-in
      const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
      const rationale = 'Growth cohort subscriber. 10% annual commitment incentive secures uninterrupted multi-month subscription.';
      insertRec.run(recId, c.id, segId, 'Loyalty Reward', discount, recPrice, rationale, 'Pending', '2026-10-27 15:45:00');

      const simId = `SIM${String(simCount++).padStart(3, '0')}`;
      const estRev = parseFloat((recPrice * 12).toFixed(2));
      insertSim.run(simId, recId, 'Annual Lock-In Elasticity Forecast', estRev, 91.8, 15, 25, 10, 30, 0, basePrice * 12, 110.00, 36.00, '2026-10-27 15:45:20');
    }
  }

  // 10. Seed Reports
  console.log('Seeding Reports...');
  const insertReport = db.prepare(`
    INSERT INTO REPORTS (report_id, user_id, report_type, generated_date, report_file_path)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertReport.run('REP001', 1, 'Monthly Churn & Retention Executive Brief', '2026-10-01 08:00:00', '/reports/monthly_retention_oct2026.pdf');
  insertReport.run('REP002', 1, 'Dynamic Pricing Sensitivity & Elasticity Simulation', '2026-10-15 14:20:00', '/reports/pricing_sensitivity_q4.pdf');
  insertReport.run('REP003', 1, 'Cohort Segmentation & At-Risk Intervention Matrix', '2026-10-22 17:00:00', '/reports/cohort_segmentation_intervention.pdf');
  insertReport.run('REP004', 1, 'Customer Lifetime Value (LTV) Forecast 2026-2027', '2026-10-26 11:45:00', '/reports/ltv_forecast_2027.pdf');

  console.log('Database seeding successfully finished!');
}

async function seedIfEmpty() {
  initSchema();
  const userCount = db.prepare('SELECT COUNT(*) as c FROM USERS').get().c;
  if (userCount === 0) {
    console.log('Empty Retainly database detected — seeding initial users and portfolio...');
    await seed();
  }
}

if (require.main === module) {
  seed().catch(err => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
}

module.exports = {
  seed,
  seedIfEmpty
};
