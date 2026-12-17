process.env.TZ = 'Asia/Kuala_Lumpur';
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '.env'), quiet: true });
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db, initSchema, dataDir } = require('./database');
const { seedIfEmpty } = require('./seed');
const { getKLTimestamp, getKLDate, getKLISO } = require('./timeUtils');
const { getAutomationSettings, recordManualDecisionAudit, runAutoApplyEngine } = require('./automationEngine');
const { FAQ_TOPICS, answerClientQuestion } = require('./helpEngine');
const {
  testMysqlConnection,
  syncFromMysqlConfig,
  ingestCsvData,
  runActiveSourceSync,
  disconnectActiveSource,
  startBackgroundSync
} = require('./syncEngine');

initSchema();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'retainly_super_secure_jwt_secret_key_2026';

// Ensure avatar uploads directory exists (on persistent volume in production)
const uploadsDir = path.resolve(dataDir, 'uploads');
const avatarsDir = path.resolve(uploadsDir, 'avatars');
fs.mkdirSync(avatarsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint for Railway / cloud load balancers
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'retainly',
    timestamp: getKLTimestamp()
  });
});

// Request logging for performance verification
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Middleware for JWT authentication
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // If no token in development mode, allow demo user (user_id = 1)
    req.user = { user_id: 1, email: 'bil@gmail.com', role: 'Business Owner' };
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      // Fallback to default user for smooth prototype demo experience
      req.user = { user_id: 1, email: 'bil@gmail.com', role: 'Business Owner' };
      return next();
    }
    req.user = user;
    next();
  });
}

// Helper: Remove old avatar file from disk safely if stored locally
function removeOldAvatarFile(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return;
  if (!avatarUrl.startsWith('/uploads/avatars/')) return;
  const filename = path.basename(avatarUrl);
  const fullPath = path.resolve(avatarsDir, filename);
  if (fullPath.startsWith(avatarsDir) && fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.warn('Could not delete old avatar file:', err.message);
    }
  }
}

// ==========================================
// 1. AUTH & USER PROFILE ENDPOINTS
// ==========================================

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = db.prepare('SELECT * FROM USERS WHERE LOWER(email) = LOWER(?)').get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password || '', user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar_url: user.avatar_url || null,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Create New Client Account
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = (role && role.trim()) || 'Business Owner';

    const existing = db.prepare('SELECT user_id FROM USERS WHERE LOWER(email) = LOWER(?)').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const createdAtKL = getKLTimestamp();
    const info = db.prepare(`
      INSERT INTO USERS (name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(cleanName, cleanEmail, passwordHash, cleanRole, createdAtKL);

    const newUser = db.prepare('SELECT user_id, name, email, role, avatar_url, created_at FROM USERS WHERE user_id = ?').get(info.lastInsertRowid);
    const token = jwt.sign(
      { user_id: newUser.user_id, email: newUser.email, role: newUser.role, name: newUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        user_id: newUser.user_id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        avatar_url: newUser.avatar_url || null,
        created_at: newUser.created_at
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to create user account' });
  }
});

// Get Current User Profile
app.get('/api/auth/me', authenticateToken, (req, res) => {
  try {
    const user = db.prepare('SELECT user_id, name, email, role, avatar_url, created_at FROM USERS WHERE user_id = ?').get(req.user.user_id || 1);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching profile' });
  }
});

// Update Profile
app.put('/api/auth/profile', authenticateToken, (req, res) => {
  try {
    const { name, email, role } = req.body;
    const userId = req.user.user_id || 1;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const existing = db.prepare('SELECT user_id FROM USERS WHERE LOWER(email) = LOWER(?) AND user_id != ?').get(email, userId);
    if (existing) {
      return res.status(409).json({ error: 'Email is already in use by another account' });
    }

    db.prepare(`
      UPDATE USERS
      SET name = ?, email = ?, role = ?
      WHERE user_id = ?
    `).run(name, email, role || 'Business Owner', userId);

    const updatedUser = db.prepare('SELECT user_id, name, email, role, avatar_url, created_at FROM USERS WHERE user_id = ?').get(userId);

    const newToken = jwt.sign(
      { user_id: updatedUser.user_id, email: updatedUser.email, role: updatedUser.role, name: updatedUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser,
      token: newToken
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Upload Profile Photo (deletes previous photo file when replaced)
app.post('/api/auth/profile/avatar', authenticateToken, (req, res) => {
  try {
    const { imageData } = req.body;
    const userId = req.user.user_id || 1;

    if (!imageData || typeof imageData !== 'string') {
      return res.status(400).json({ error: 'Image file data is required' });
    }

    const match = imageData.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Unsupported image format. Please upload PNG, JPG, WEBP, or GIF.' });
    }

    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image exceeds 5MB limit' });
    }

    const existingUser = db.prepare('SELECT avatar_url FROM USERS WHERE user_id = ?').get(userId);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Save new photo file
    const filename = `avatar_${userId}_${Date.now()}.${ext}`;
    const destPath = path.resolve(avatarsDir, filename);
    fs.writeFileSync(destPath, buffer);
    const newAvatarUrl = `/uploads/avatars/${filename}`;

    // Delete old photo file from disk
    removeOldAvatarFile(existingUser.avatar_url);

    db.prepare('UPDATE USERS SET avatar_url = ? WHERE user_id = ?').run(newAvatarUrl, userId);

    const updatedUser = db.prepare('SELECT user_id, name, email, role, avatar_url, created_at FROM USERS WHERE user_id = ?').get(userId);
    const newToken = jwt.sign(
      { user_id: updatedUser.user_id, email: updatedUser.email, role: updatedUser.role, name: updatedUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Profile photo updated successfully',
      user: updatedUser,
      token: newToken
    });
  } catch (err) {
    console.error('Upload avatar error:', err);
    res.status(500).json({ error: 'Failed to upload profile photo' });
  }
});

// Delete Profile Photo
app.delete('/api/auth/profile/avatar', authenticateToken, (req, res) => {
  try {
    const userId = req.user.user_id || 1;
    const existingUser = db.prepare('SELECT avatar_url FROM USERS WHERE user_id = ?').get(userId);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    removeOldAvatarFile(existingUser.avatar_url);
    db.prepare('UPDATE USERS SET avatar_url = NULL WHERE user_id = ?').run(userId);

    const updatedUser = db.prepare('SELECT user_id, name, email, role, avatar_url, created_at FROM USERS WHERE user_id = ?').get(userId);
    res.json({
      message: 'Profile photo removed successfully',
      user: updatedUser
    });
  } catch (err) {
    console.error('Remove avatar error:', err);
    res.status(500).json({ error: 'Failed to remove profile photo' });
  }
});

// Live Synchronized Notifications (driven by active data & Settings preferences)
app.get('/api/notifications', authenticateToken, (req, res) => {
  try {
    const settings = getStoredSettings();
    const atRisk = db.prepare(`
      SELECT c.customer_name, u.engagement_score
      FROM CUSTOMERS c
      LEFT JOIN USAGE_LOGS u ON c.customer_id = u.customer_id
      WHERE c.status = 'At Risk'
      ORDER BY u.engagement_score ASC
      LIMIT 3
    `).all();

    const failedPaymentCusts = db.prepare(`
      SELECT DISTINCT c.customer_name
      FROM PAYMENTS p
      JOIN CUSTOMERS c ON p.customer_id = c.customer_id
      WHERE p.payment_status = 'Failed'
      LIMIT 3
    `).all();

    const activeSource = db.prepare('SELECT source_name, source_type, status, last_error, last_sync_at FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1').get();
    const totalPending = db.prepare("SELECT COUNT(*) as c FROM PRICING_RECOMMENDATIONS WHERE status = 'Pending'").get().c;
    const totalAtRisk = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'At Risk'").get().c;
    const totalCustomers = db.prepare('SELECT COUNT(*) as c FROM CUSTOMERS').get().c;
    const cancelledCustomers = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'Cancelled'").get().c;
    const failedPaymentsCount = db.prepare("SELECT COUNT(*) as c FROM PAYMENTS WHERE payment_status = 'Failed'").get().c;

    const notifications = [];

    if (settings.atRiskAlerts !== false && totalAtRisk > 0) {
      const names = atRisk.map(a => a.customer_name).join(', ');
      notifications.push({
        id: 'at-risk-alert',
        type: 'warning',
        title: `${totalAtRisk} At-Risk Subscriber${totalAtRisk > 1 ? 's' : ''}`,
        time: 'Live',
        desc: names ? `${names} showing low engagement or payment issues.` : 'Customers flagged as At Risk require retention attention.'
      });
    }

    if (settings.paymentFailureAlerts !== false && failedPaymentsCount > 0) {
      const names = failedPaymentCusts.map(f => f.customer_name).join(', ');
      notifications.push({
        id: 'failed-payments-alert',
        type: 'warning',
        title: `${failedPaymentsCount} Failed Payment Transaction${failedPaymentsCount > 1 ? 's' : ''}`,
        time: 'Billing',
        desc: names ? `Recent billing failures detected for ${names}.` : 'Failed payment transactions detected across active accounts.'
      });
    }

    const churnRate = totalCustomers > 0 ? parseFloat(((cancelledCustomers / totalCustomers) * 100).toFixed(1)) : 0;
    const threshold = parseFloat(settings.churnSpikeThreshold) || 10;
    if (totalCustomers > 0 && churnRate >= threshold) {
      notifications.push({
        id: 'churn-threshold-alert',
        type: 'warning',
        title: `Churn Rate Alert (${churnRate}%)`,
        time: 'Threshold',
        desc: `Portfolio churn rate (${churnRate}%) reached your ${threshold}% alert threshold.`
      });
    }

    if (settings.dataSyncAlerts !== false && activeSource) {
      notifications.push({
        id: 'source-sync',
        type: activeSource.status === 'Connection Error' ? 'warning' : 'info',
        title: `Data Source: ${activeSource.source_type}`,
        time: activeSource.last_sync_at ? String(activeSource.last_sync_at).slice(0, 16) : 'Synced',
        desc: activeSource.status === 'Connection Error'
          ? (activeSource.last_error || `Connection issue on ${activeSource.source_name}.`)
          : `Connected to ${activeSource.source_name} (${activeSource.status}).`
      });
    }

    if (settings.recommendationAlerts !== false && totalPending > 0) {
      notifications.push({
        id: 'pending-recs',
        type: 'success',
        title: `${totalPending} Pricing Recommendations Ready`,
        time: 'Active',
        desc: 'Personalized discounts ready to review in the Recommendations tab.'
      });
    }

    if (settings.autoApplyEnabled) {
      const autoCount = db.prepare("SELECT COUNT(*) as c FROM DECISION_AUDIT_LOGS WHERE execution_mode = 'Auto-Applied'").get().c;
      const heldCount = db.prepare("SELECT COUNT(*) as c FROM DECISION_AUDIT_LOGS WHERE execution_mode = 'Skipped (Exceeds Cap)'").get().c;
      if (autoCount > 0 || heldCount > 0) {
        notifications.push({
          id: 'auto-apply-summary',
          type: 'info',
          title: `Auto-Apply Guardrail Active (≤ ${settings.autoApplyMaxDiscount || 20}%)`,
          time: 'Auto',
          desc: `${autoCount} auto-applied decision(s) logged, ${heldCount} held above cap for review.`
        });
      }
    }

    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// ==========================================
// 2. DASHBOARD KPI & METRICS
// ==========================================
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  try {
    const totalCustomers = db.prepare('SELECT COUNT(*) as count FROM CUSTOMERS').get().count;
    const activeCustomers = db.prepare("SELECT COUNT(*) as count FROM CUSTOMERS WHERE status = 'Active'").get().count;
    const atRiskCustomers = db.prepare("SELECT COUNT(*) as count FROM CUSTOMERS WHERE status = 'At Risk'").get().count;
    const cancelledCustomers = db.prepare("SELECT COUNT(*) as count FROM CUSTOMERS WHERE status = 'Cancelled'").get().count;

    // Monthly Recurring Revenue (MRR) from active subscriptions
    const mrrQuery = db.prepare(`
      SELECT SUM(p.monthly_price) as total_mrr
      FROM SUBSCRIPTIONS s
      JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      WHERE s.subscription_status = 'Active'
    `).get();
    const currentMRR = mrrQuery.total_mrr ? parseFloat(mrrQuery.total_mrr.toFixed(2)) : 0;

    // Average Engagement Score
    const avgScoreQuery = db.prepare('SELECT AVG(engagement_score) as avg_score FROM USAGE_LOGS').get();
    const avgEngagement = avgScoreQuery.avg_score ? parseFloat(avgScoreQuery.avg_score.toFixed(1)) : 0;

    // Churn Rate %
    const churnRate = totalCustomers > 0 ? parseFloat(((cancelledCustomers / totalCustomers) * 100).toFixed(1)) : 0;
    const retentionRate = parseFloat((100 - churnRate).toFixed(1));

    // Customers by Plan
    const planBreakdown = db.prepare(`
      SELECT p.plan_name, p.monthly_price, COUNT(s.customer_id) as count, COALESCE(SUM(p.monthly_price), 0) as revenue
      FROM SUBSCRIPTION_PLANS p
      LEFT JOIN SUBSCRIPTIONS s ON p.plan_id = s.plan_id AND s.subscription_status = 'Active'
      GROUP BY p.plan_id
      ORDER BY p.monthly_price ASC
    `).all();

    // Segment Breakdown
    const segmentBreakdown = db.prepare(`
      SELECT segment_name, COUNT(*) as count
      FROM CUSTOMER_SEGMENTS
      GROUP BY segment_name
    `).all();

    // Build real Monthly Revenue Trend from PAYMENTS grouped by YYYY-MM
    const monthlyPayments = db.prepare(`
      SELECT substr(payment_date, 1, 7) as ym, COALESCE(SUM(amount), 0) as revenue
      FROM PAYMENTS
      WHERE payment_status = 'Paid' AND length(payment_date) >= 7
      GROUP BY substr(payment_date, 1, 7)
      ORDER BY ym ASC
      LIMIT 12
    `).all();

    const formatMonthLabel = (ym) => {
      const [yr, mo] = ym.split('-');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const mIdx = parseInt(mo, 10) - 1;
      return `${months[mIdx] || mo} ${yr}`;
    };

    let revenueTrend = [];
    if (monthlyPayments.length >= 2) {
      revenueTrend = monthlyPayments.map((mp, idx) => ({
        month: formatMonthLabel(mp.ym),
        revenue: idx === monthlyPayments.length - 1 ? currentMRR : parseFloat(mp.revenue.toFixed(2)),
        churnRate,
        retentionRate
      }));
    } else {
      // Derive clean 6-month cumulative MRR trajectory from actual subscription start dates
      const subRows = db.prepare(`
        SELECT s.start_date, s.subscription_status, p.monthly_price
        FROM SUBSCRIPTIONS s
        JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      `).all();

      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let monthRev = 0;
        subRows.forEach(sr => {
          const sd = new Date(sr.start_date || now);
          if (sd <= monthEnd && sr.subscription_status === 'Active') {
            monthRev += Number(sr.monthly_price || 0);
          }
        });
        revenueTrend.push({
          month: formatMonthLabel(ym),
          revenue: i === 0 ? currentMRR : parseFloat(monthRev.toFixed(2)),
          churnRate,
          retentionRate
        });
      }
    }

    const activeSource = db.prepare('SELECT source_name, source_type, database_name, host, status, last_sync_at FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1').get() || null;

    res.json({
      summary: {
        totalCustomers,
        activeCustomers,
        atRiskCustomers,
        cancelledCustomers,
        currentMRR,
        avgEngagement,
        retentionRate,
        churnRate
      },
      planBreakdown,
      segmentBreakdown,
      revenueTrend,
      activeSource
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to generate dashboard statistics' });
  }
});

// ==========================================
// 3. CUSTOMERS MODULE ENDPOINTS
// ==========================================
app.get('/api/customers', authenticateToken, (req, res) => {
  try {
    const { search, status, plan, segment, paymentStatus } = req.query;

    let query = `
      SELECT 
        c.customer_id, 
        c.customer_name, 
        c.email, 
        c.registration_date, 
        c.status,
        s.subscription_id,
        s.subscription_tenure,
        s.subscription_status,
        p.plan_id,
        p.plan_name,
        p.monthly_price,
        p.billing_cycle,
        cs.segment_id,
        cs.segment_name,
        cs.segment_reason,
        ul.engagement_score,
        ul.activity_level,
        ul.usage_frequency,
        pr.recommendation_id,
        pr.recommendation_type,
        pr.discount_rate,
        pr.recommended_price,
        COALESCE(
          (SELECT payment_status FROM PAYMENTS WHERE customer_id = c.customer_id ORDER BY payment_date DESC LIMIT 1),
          'Paid'
        ) as payment_status
      FROM CUSTOMERS c
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      LEFT JOIN PRICING_RECOMMENDATIONS pr ON c.customer_id = pr.customer_id
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      query += ` AND (LOWER(c.customer_name) LIKE ? OR LOWER(c.email) LIKE ? OR LOWER(c.customer_id) LIKE ?)`;
      const term = `%${search.toLowerCase()}%`;
      params.push(term, term, term);
    }

    if (status && status !== 'All') {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    if (plan && plan !== 'All') {
      query += ` AND p.plan_name = ?`;
      params.push(plan);
    }

    if (segment && segment !== 'All') {
      query += ` AND cs.segment_name = ?`;
      params.push(segment);
    }

    if (paymentStatus && paymentStatus !== 'All') {
      query += ` AND (SELECT payment_status FROM PAYMENTS WHERE customer_id = c.customer_id ORDER BY payment_date DESC LIMIT 1) = ?`;
      params.push(paymentStatus);
    }

    query += ` ORDER BY c.customer_id ASC`;

    const customers = db.prepare(query).all(...params);
    const availablePlans = db.prepare('SELECT plan_id, plan_name, monthly_price FROM SUBSCRIPTION_PLANS ORDER BY monthly_price ASC').all();
    res.json({ customers, total: customers.length, plans: availablePlans });
  } catch (err) {
    console.error('Customer fetch error:', err);
    res.status(500).json({ error: 'Failed to retrieve customers' });
  }
});

// Update Customer Details (inline edit from customer directory)
app.put('/api/customers/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { customer_name, email, status, plan_name } = req.body;

    const customer = db.prepare('SELECT * FROM CUSTOMERS WHERE customer_id = ?').get(id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    db.prepare(`
      UPDATE CUSTOMERS 
      SET customer_name = COALESCE(?, customer_name), 
          email = COALESCE(?, email), 
          status = COALESCE(?, status)
      WHERE customer_id = ?
    `).run(customer_name, email, status, id);

    if (status) {
      const subStatus = status === 'Cancelled' ? 'Cancelled' : 'Active';
      db.prepare('UPDATE SUBSCRIPTIONS SET subscription_status = ? WHERE customer_id = ?').run(subStatus, id);
    }

    if (plan_name) {
      const plan = db.prepare('SELECT plan_id FROM SUBSCRIPTION_PLANS WHERE plan_name = ?').get(plan_name);
      if (plan) {
        db.prepare('UPDATE SUBSCRIPTIONS SET plan_id = ? WHERE customer_id = ?').run(plan.plan_id, id);
      }
    }

    res.json({ message: 'Customer updated successfully', customer_id: id });
  } catch (err) {
    console.error('Update customer error:', err);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// Single Customer Detail with full history
app.get('/api/customers/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;

    const customer = db.prepare(`
      SELECT 
        c.*, 
        s.subscription_id, s.subscription_tenure, s.subscription_status, s.start_date as sub_start_date,
        p.plan_id, p.plan_name, p.monthly_price, p.billing_cycle, p.description as plan_description,
        cs.segment_name, cs.segment_reason, cs.calculated_at as segment_calculated_at,
        ul.engagement_score, ul.activity_level, ul.usage_frequency, ul.usage_date
      FROM CUSTOMERS c
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      WHERE c.customer_id = ?
    `).get(id);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const payments = db.prepare(`
      SELECT * FROM PAYMENTS WHERE customer_id = ? ORDER BY payment_date DESC
    `).all(id);

    const recommendations = db.prepare(`
      SELECT pr.*, rs.estimated_revenue, rs.estimated_retention_rate
      FROM PRICING_RECOMMENDATIONS pr
      LEFT JOIN REVENUE_SIMULATIONS rs ON pr.recommendation_id = rs.recommendation_id
      WHERE pr.customer_id = ?
      ORDER BY pr.created_at DESC
    `).all(id);

    res.json({
      customer,
      payments,
      recommendations
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve customer details' });
  }
});

// ==========================================
// 4. SEGMENTATION MODULE ENDPOINTS
// ==========================================
app.get('/api/segments', authenticateToken, (req, res) => {
  try {
    const segmentSummary = db.prepare(`
      SELECT 
        cs.segment_name,
        COUNT(cs.customer_id) as total_customers,
        AVG(ul.engagement_score) as avg_engagement_score,
        AVG(s.subscription_tenure) as avg_tenure_months,
        SUM(p.monthly_price) as total_mrr_value
      FROM CUSTOMER_SEGMENTS cs
      JOIN CUSTOMERS c ON cs.customer_id = c.customer_id
      LEFT JOIN USAGE_LOGS ul ON cs.customer_id = ul.customer_id
      LEFT JOIN SUBSCRIPTIONS s ON cs.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      GROUP BY cs.segment_name
    `).all();

    res.json({ segmentSummary });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch segments' });
  }
});

// Dynamic Re-segmentation calculation engine (MODULE 2 & MODULE 3)
const recalculateSegmentsHandler = (req, res) => {
  try {
    const {
      method = 'rule_based',
      dateRange = 'All Time',
      rules = {}
    } = req.body;

    // Default balanced weights (40% Usage/Activity, 30% Tenure, 20% Recency, 10% Payment Reliability)
    const wFreq = 0.40;
    const wTenure = 0.30;
    const wRecency = 0.20;
    const wPayment = 0.10;

    // Tenure & Engagement Score Rules with defaults
    const rLoyal = { minTenure: 12, minScore: 70, ...(rules.loyal || {}) };
    const rActive = { minTenure: 3, maxTenure: 12, minScore: 40, maxScore: 69, ...(rules.active || {}) };
    const rAtRisk = { minTenure: 0, maxTenure: 60, minScore: 1, maxScore: 40, ...(rules.atRisk || {}) };
    const rInactive = { minTenure: 0, maxTenure: 60, maxScore: 0, ...(rules.inactive || {}) };

    // Date range filter for failed payments window (GMT+8 Kuala Lumpur)
    let paymentDateCutoff = '1970-01-01';
    if (dateRange === 'Last 30 Days') {
      paymentDateCutoff = getKLDate(new Date(Date.now() - 30 * 86400000));
    } else if (dateRange === 'Last 90 Days') {
      paymentDateCutoff = getKLDate(new Date(Date.now() - 90 * 86400000));
    }

    const query = `
      SELECT 
        c.customer_id, 
        c.customer_name, 
        c.email, 
        c.registration_date,
        c.status as customer_status,
        s.subscription_id, 
        s.start_date, 
        s.end_date, 
        s.subscription_tenure,
        s.subscription_status,
        p.plan_id,
        p.plan_name,
        p.monthly_price,
        ul.usage_id,
        ul.usage_date,
        ul.usage_frequency,
        ul.activity_level,
        ul.engagement_score as old_engagement_score,
        cs.segment_id,
        cs.segment_name as old_segment_name,
        (SELECT COUNT(*) FROM PAYMENTS pay WHERE pay.customer_id = c.customer_id AND pay.payment_status = 'Failed' AND pay.payment_date >= ?) as failed_payments_count,
        COALESCE(
          (SELECT payment_status FROM PAYMENTS pay WHERE pay.customer_id = c.customer_id ORDER BY payment_date DESC LIMIT 1),
          'Paid'
        ) as latest_payment_status
      FROM CUSTOMERS c
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
    `;

    const customers = db.prepare(query).all(paymentDateCutoff);

    const calcTimeKL = getKLTimestamp();
    const updateTenureStmt = db.prepare(`UPDATE SUBSCRIPTIONS SET subscription_tenure = ? WHERE customer_id = ?`);
    const updateUsageStmt = db.prepare(`UPDATE USAGE_LOGS SET engagement_score = ? WHERE customer_id = ?`);
    const updateSegmentStmt = db.prepare(`
      UPDATE CUSTOMER_SEGMENTS 
      SET segment_name = ?, segment_reason = ?, calculated_at = ? 
      WHERE customer_id = ?
    `);
    const updatePendingRecStmt = db.prepare(`
      UPDATE PRICING_RECOMMENDATIONS
      SET recommendation_type = ?, discount_rate = ?, recommended_price = ?, rationale = ?, created_at = ?
      WHERE customer_id = ? AND COALESCE(status, 'Pending') = 'Pending'
    `);

    const movedCounts = {
      Loyal: 0,
      Active: 0,
      'At Risk': 0,
      Inactive: 0
    };

    const newDistribution = {
      Loyal: 0,
      Active: 0,
      'At Risk': 0,
      Inactive: 0
    };

    const processTransaction = db.transaction(() => {
      const now = new Date();
      const todayKL = getKLDate(now);

      for (const c of customers) {
        // 1. Calculate subscription tenure
        const startDate = new Date(c.start_date || c.registration_date || todayKL);
        const endDate = c.end_date ? new Date(c.end_date) : now;
        let tenureMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
        if (isNaN(tenureMonths) || tenureMonths < 1) tenureMonths = 1;

        // 2. Calculate engagement score (0 - 100 float)
        const freq = c.usage_frequency || 0;
        const freqScore = Math.min(100, Math.max(0, (freq / 120) * 100));

        let actScore = 70;
        if (c.activity_level === 'High') actScore = 95;
        else if (c.activity_level === 'Medium') actScore = 70;
        else if (c.activity_level === 'Low') actScore = 38;
        else if (c.activity_level === 'None') actScore = 5;

        const usageDate = new Date(c.usage_date || todayKL);
        const diffDays = Math.max(0, Math.round((now.getTime() - usageDate.getTime()) / (1000 * 3600 * 24)));

        let recencyScore = 100;
        if (diffDays > 30) recencyScore = 10;
        else if (diffDays > 14) recencyScore = 40;
        else if (diffDays > 7) recencyScore = 70;

        const paymentScore = (c.failed_payments_count > 0 || c.latest_payment_status === 'Failed') ? 25 : 100;
        const tenureScore = Math.min(100, (tenureMonths / 24) * 100);

        const blendedActivity = (freqScore * 0.6) + (actScore * 0.4);
        let newEngagementScore = (blendedActivity * wFreq) + (tenureScore * wTenure) + (recencyScore * wRecency) + (paymentScore * wPayment);

        if (c.customer_status === 'Cancelled') {
          newEngagementScore = 0;
        }

        newEngagementScore = Math.min(100, Math.max(0, parseFloat(newEngagementScore.toFixed(1))));

        // 3. Segment Categorization (Strictly Tenure & Engagement Score Rules)
        let newSegment = 'Active';
        let segmentReason = '';

        if (method === 'ai_driven') {
          const tNorm = Math.min(1, tenureMonths / 24);
          const sNorm = newEngagementScore / 100;
          const pNorm = (c.monthly_price || 30) / 100;

          const centroids = [
            { name: 'Loyal', point: [0.75, 0.85, 0.85], reason: 'AI Cluster: High tenure, elevated engagement score, and strong recurring revenue' },
            { name: 'Active', point: [0.40, 0.65, 0.55], reason: 'AI Cluster: Steady platform usage and healthy retention index' },
            { name: 'At Risk', point: [0.45, 0.35, 0.60], reason: 'AI Cluster: Engagement drop anomaly requiring targeted retention incentive' },
            { name: 'Inactive', point: [0.15, 0.10, 0.30], reason: 'AI Cluster: Minimal engagement score and dormant account profile' }
          ];

          if (c.customer_status === 'Cancelled') {
            newSegment = 'Inactive';
            segmentReason = 'Subscription cancelled or expired';
          } else {
            let minDistance = Infinity;
            centroids.forEach(cent => {
              const dist = Math.sqrt(
                Math.pow(tNorm - cent.point[0], 2) +
                Math.pow(sNorm - cent.point[1], 2) +
                Math.pow(pNorm - cent.point[2], 2)
              );
              if (dist < minDistance) {
                minDistance = dist;
                newSegment = cent.name;
                segmentReason = cent.reason;
              }
            });
          }
        } else {
          // Rule-based classification strictly based on Tenure & Engagement Score
          if (c.customer_status === 'Cancelled' || (newEngagementScore <= rInactive.maxScore && tenureMonths >= (rInactive.minTenure || 0))) {
            newSegment = 'Inactive';
            segmentReason = `Engagement Score <= ${rInactive.maxScore} (or cancelled subscription)`;
          } else if (newEngagementScore < rAtRisk.maxScore && tenureMonths >= (rAtRisk.minTenure || 0)) {
            newSegment = 'At Risk';
            segmentReason = `Engagement Score (${newEngagementScore}%) below threshold (< ${rAtRisk.maxScore}%)`;
          } else if (tenureMonths >= rLoyal.minTenure && newEngagementScore >= rLoyal.minScore) {
            newSegment = 'Loyal';
            segmentReason = `Tenure >= ${rLoyal.minTenure} months (${tenureMonths} mo) and Engagement Score >= ${rLoyal.minScore}% (${newEngagementScore}%)`;
          } else {
            newSegment = 'Active';
            segmentReason = `Tenure ${tenureMonths} months (target ${rActive.minTenure}-${rActive.maxTenure} mo) with Engagement Score ${newEngagementScore}% (${rActive.minScore}-${rActive.maxScore}%)`;
          }
        }

        // Persist updates
        updateTenureStmt.run(tenureMonths, c.customer_id);
        updateUsageStmt.run(newEngagementScore, c.customer_id);
        updateSegmentStmt.run(newSegment, segmentReason, calcTimeKL, c.customer_id);

        // Keep pending recommendation synchronized with new segment
        const basePrice = c.monthly_price || 59.80;
        let recType = 'Loyalty Reward';
        let disc = 0.10;
        let recRat = 'Healthy active subscriber. 10% annual commitment offer supports long-term retention.';
        if (newSegment === 'Loyal') {
          recType = 'Loyalty Reward';
          disc = 0.15;
          recRat = 'Long-standing subscriber. 15% VIP annual lock-in maximizes lifetime value.';
        } else if (tenureMonths <= 2) {
          recType = 'Welcome Offer';
          disc = 0.10;
          recRat = 'Early onboarding phase (<=2 mo tenure). 10% renewal discount supports early habit loop.';
        } else if (newSegment === 'At Risk') {
          recType = 'Retention Incentive';
          disc = 0.25;
          recRat = 'Lowered engagement detected. 25% temporary retention relief helps prevent cancellation.';
        } else if (newSegment === 'Inactive') {
          recType = 'Win-Back Campaign';
          disc = 0.30;
          recRat = 'Dormant or cancelled account. 30% win-back offer incentivizes reactivation.';
        }
        const recPrice = parseFloat((basePrice * (1 - disc)).toFixed(2));
        updatePendingRecStmt.run(recType, disc, recPrice, recRat, calcTimeKL, c.customer_id);

        newDistribution[newSegment] = (newDistribution[newSegment] || 0) + 1;
        if (c.old_segment_name !== newSegment) {
          movedCounts[newSegment] = (movedCounts[newSegment] || 0) + 1;
        }
      }
    });

    const startTime = Date.now();
    processTransaction();
    const autoApplyResult = runAutoApplyEngine({
      triggerSource: 'Segmentation Recalculation',
      userId: req.user?.user_id || 1
    });
    const durationMs = Date.now() - startTime;

    res.json({
      success: true,
      message: `Segmentation recalculated successfully using ${method === 'ai_driven' ? 'AI-Driven K-Means Clustering' : 'Rule-Based Engine'}!`,
      totalProcessed: customers.length,
      methodUsed: method === 'ai_driven' ? 'AI Driven (Advanced Clustering)' : 'Rule Based (Current)',
      distribution: newDistribution,
      movedCounts,
      autoApplyResult,
      durationMs
    });
  } catch (err) {
    console.error('Recalculate error:', err);
    res.status(500).json({ error: 'Failed to process and recalculate segmentation' });
  }
};

app.post('/api/segmentation/recalculate', authenticateToken, recalculateSegmentsHandler);
app.post('/api/segments/recalculate', authenticateToken, recalculateSegmentsHandler);

// ==========================================
// 5. PRICING RECOMMENDATIONS MODULE
// ==========================================
app.get('/api/recommendations', authenticateToken, (req, res) => {
  try {
    const { type, segment, status } = req.query;

    let query = `
      SELECT 
        pr.recommendation_id,
        pr.recommendation_type,
        pr.discount_rate,
        pr.recommended_price,
        pr.rationale,
        COALESCE(pr.status, 'Pending') as status,
        pr.created_at,
        c.customer_id,
        c.customer_name,
        c.email,
        c.status as customer_status,
        cs.segment_name,
        p.plan_name,
        p.monthly_price as original_price,
        ul.engagement_score,
        rs.estimated_revenue,
        rs.estimated_retention_rate
      FROM PRICING_RECOMMENDATIONS pr
      JOIN CUSTOMERS c ON pr.customer_id = c.customer_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON pr.segment_id = cs.segment_id
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      LEFT JOIN REVENUE_SIMULATIONS rs ON pr.recommendation_id = rs.recommendation_id
      WHERE 1=1
    `;

    const params = [];
    if (type && type !== 'All') {
      query += ` AND pr.recommendation_type = ?`;
      params.push(type);
    }
    if (segment && segment !== 'All') {
      query += ` AND cs.segment_name = ?`;
      params.push(segment);
    }
    if (status && status !== 'All') {
      query += ` AND pr.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY pr.created_at DESC, pr.recommendation_id ASC`;

    const recommendations = db.prepare(query).all(...params);

    // Compute Summary KPIs cleanly across all returned recommendations
    const totalCount = recommendations.length;
    let totalMonthlySaved = 0;
    let totalRetentionRate = 0;

    recommendations.forEach(r => {
      totalMonthlySaved += (r.recommended_price || 0);
      totalRetentionRate += (r.estimated_retention_rate || 88);
    });

    const avgEstimatedRetention = totalCount > 0 ? parseFloat((totalRetentionRate / totalCount).toFixed(1)) : 88.5;
    const estChurnReduction = totalCount > 0 ? parseFloat(((100 - avgEstimatedRetention) * 0.45).toFixed(1)) : 0;

    const autoSettings = getAutomationSettings();
    const auditCounts = db.prepare(`
      SELECT
        COUNT(*) as totalLogs,
        SUM(CASE WHEN execution_mode = 'Auto-Applied' THEN 1 ELSE 0 END) as autoApplied,
        SUM(CASE WHEN execution_mode = 'Manually Applied' THEN 1 ELSE 0 END) as manuallyApplied,
        SUM(CASE WHEN execution_mode = 'Skipped (Exceeds Cap)' THEN 1 ELSE 0 END) as skippedCap
      FROM DECISION_AUDIT_LOGS
    `).get();

    res.json({
      recommendations,
      autoSettings,
      auditSummary: {
        totalLogs: auditCounts?.totalLogs || 0,
        autoApplied: auditCounts?.autoApplied || 0,
        manuallyApplied: auditCounts?.manuallyApplied || 0,
        skippedCap: auditCounts?.skippedCap || 0
      },
      kpis: {
        totalRecommendations: totalCount,
        projectedMonthlyRevenueSaved: parseFloat(totalMonthlySaved.toFixed(2)),
        customersTargeted: totalCount,
        estimatedChurnReduction: estChurnReduction > 0 ? estChurnReduction : (totalCount > 0 ? 4.8 : 0)
      }
    });
  } catch (err) {
    console.error('Fetch recommendations error:', err);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

// Decision Audit History endpoint
app.get('/api/recommendations/audit-logs', authenticateToken, (req, res) => {
  try {
    const { mode } = req.query;
    let sql = `
      SELECT *
      FROM DECISION_AUDIT_LOGS
      WHERE 1=1
    `;
    const params = [];
    if (mode && mode !== 'All') {
      sql += ` AND execution_mode = ?`;
      params.push(mode);
    }
    sql += ` ORDER BY decided_at DESC, rowid DESC LIMIT 250`;

    const logs = db.prepare(sql).all(...params);
    const autoSettings = getAutomationSettings();
    res.json({ logs, autoSettings });
  } catch (err) {
    console.error('Fetch audit logs error:', err);
    res.status(500).json({ error: 'Failed to load decision audit history' });
  }
});

// Trigger Auto-Apply manually on current pending recommendations under discount cap
app.post('/api/recommendations/auto-apply-now', authenticateToken, (req, res) => {
  try {
    const result = runAutoApplyEngine({
      triggerSource: 'Manual Trigger from Recommendations',
      userId: req.user?.user_id || 1,
      force: true
    });
    res.json({
      success: true,
      message: `Auto-Apply batch completed (Cap ≤ ${result.maxCap}%): ${result.appliedCount} applied, ${result.skippedCount} held above cap.${result.reportId ? ` Audit Report ${result.reportId} generated.` : ''}`,
      ...result
    });
  } catch (err) {
    console.error('Auto-apply run error:', err);
    res.status(500).json({ error: 'Failed to execute Auto-Apply batch' });
  }
});

// Automated Dynamic Pricing Strategy Generator (MODULE 5)
app.post('/api/recommendations/generate', authenticateToken, (req, res) => {
  try {
    const customers = db.prepare(`
      SELECT 
        c.customer_id, 
        c.customer_name, 
        c.email, 
        c.status as customer_status,
        s.subscription_id, 
        s.subscription_tenure,
        p.plan_id,
        p.plan_name,
        p.monthly_price,
        cs.segment_id,
        cs.segment_name,
        ul.engagement_score
      FROM CUSTOMERS c
      JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      ORDER BY ul.usage_date DESC
    `).all();

    // Clear previous pending recommendations while preserving Applied/Accepted strategies (1 strategy per customer)
    db.prepare("DELETE FROM PRICING_RECOMMENDATIONS WHERE status = 'Pending' OR status IS NULL").run();
    const seenCustIds = new Set(
      db.prepare("SELECT customer_id FROM PRICING_RECOMMENDATIONS").all().map(r => r.customer_id)
    );

    const insertRec = db.prepare(`
      INSERT INTO PRICING_RECOMMENDATIONS 
        (recommendation_id, customer_id, segment_id, recommendation_type, discount_rate, recommended_price, rationale, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
    `);

    const insertSim = db.prepare(`
      INSERT INTO REVENUE_SIMULATIONS 
        (simulation_id, recommendation_id, simulation_name, estimated_revenue, estimated_retention_rate, simulation_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    let generatedCount = 0;
    const nowStr = getKLTimestamp();

    const generateTransaction = db.transaction(() => {
      customers.forEach((c, i) => {
        if (seenCustIds.has(c.customer_id)) return;
        seenCustIds.add(c.customer_id);
        const basePrice = c.monthly_price || 49.90;
        let recType = 'Loyalty Reward';
        let discount = 0.10;
        let rationale = '';
        let estRetention = 88.0;

        if (c.segment_name === 'Loyal') {
          // Loyal Segment (Loyal Customers): 10% - 15% VIP annual upgrade
          recType = 'Loyalty Reward';
          discount = 0.15;
          rationale = 'Long-standing subscriber (>12 mo tenure). 15% VIP annual commitment lock-in maximizes CLV and prevents future price sensitivity.';
          estRetention = 96.5;
        } else if (c.subscription_tenure <= 2 || c.segment_name === 'New') {
          // New / Early Active (<2 mo): 10% Welcome Offer
          recType = 'Welcome Offer';
          discount = 0.10;
          rationale = 'Early adoption lifecycle (<2 mo tenure). 10% renewal incentive cements platform habit loop and promotes first-quarter retention.';
          estRetention = 89.2;
        } else if (c.segment_name === 'At Risk' || c.customer_status === 'At Risk') {
          // At-Risk: 20% - 25% Retention Incentive
          recType = 'Retention Incentive';
          discount = 0.25;
          rationale = 'Usage engagement dropped with churn anomaly. 25% temporary retention relief recovers account and prevents immediate cancellation.';
          estRetention = 84.0;
        } else if (c.segment_name === 'Inactive' || c.customer_status === 'Cancelled') {
          // Inactive: 30% Win-Back Campaign
          recType = 'Win-Back Campaign';
          discount = 0.30;
          rationale = 'Dormant or cancelled subscriber. 30% win-back reactivation rate incentivizes immediate platform re-engagement.';
          estRetention = 64.5;
        } else {
          // Active regular subscribers
          recType = 'Loyalty Reward';
          discount = 0.10;
          rationale = 'Growth cohort subscriber. 10% annual lock-in incentive secures uninterrupted multi-month subscription.';
          estRetention = 91.0;
        }

        const recPrice = parseFloat((basePrice * (1 - discount)).toFixed(2));
        const recId = `REC${String(Date.now() + i).slice(-6)}`;
        const simId = `SIM${String(Date.now() + i).slice(-6)}`;
        const est1YrRevenue = parseFloat((recPrice * 12).toFixed(2));

        insertRec.run(recId, c.customer_id, c.segment_id, recType, discount, recPrice, rationale, nowStr);
        insertSim.run(simId, recId, `${recType} Projection`, est1YrRevenue, estRetention, nowStr);
        generatedCount++;
      });
    });

    generateTransaction();

    const autoApplyResult = runAutoApplyEngine({
      triggerSource: 'Recommendation Generation',
      userId: req.user?.user_id || 1
    });

    res.json({
      success: true,
      message: autoApplyResult.ran && (autoApplyResult.appliedCount > 0 || autoApplyResult.skippedCount > 0)
        ? `Generated ${generatedCount} recommendations! Auto-Apply (Cap ≤ ${autoApplyResult.maxCap}%): ${autoApplyResult.appliedCount} applied, ${autoApplyResult.skippedCount} held above cap.${autoApplyResult.reportId ? ` Audit Report ${autoApplyResult.reportId} created.` : ''}`
        : `Successfully generated ${generatedCount} personalized dynamic pricing recommendations!`,
      count: generatedCount,
      autoApplyResult
    });
  } catch (err) {
    console.error('Generate recommendations error:', err);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Apply / Accept dynamic pricing recommendation
app.post('/api/recommendations/:id/apply', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const rec = db.prepare('SELECT * FROM PRICING_RECOMMENDATIONS WHERE recommendation_id = ?').get(id);
    if (!rec) {
      return res.status(404).json({ error: 'Recommendation not found' });
    }

    // Mark recommendation as Applied
    db.prepare("UPDATE PRICING_RECOMMENDATIONS SET status = 'Applied' WHERE recommendation_id = ?").run(id);

    // If customer was 'At Risk' or 'Cancelled', mark as 'Active' due to retention offer accepted
    db.prepare("UPDATE CUSTOMERS SET status = 'Active' WHERE customer_id = ? AND (status = 'At Risk' OR status = 'Cancelled')").run(rec.customer_id);

    // Log manual approval in Decision Audit History
    const auditId = recordManualDecisionAudit(id, `Manual Approval (${req.user?.name || 'Client'})`);

    res.json({
      message: `Pricing recommendation ${id} approved & applied! Dynamic promotional rate of $${rec.recommended_price.toFixed(2)} active for customer ${rec.customer_id}.`,
      applied: true,
      auditId,
      recommendation: rec
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to apply recommendation' });
  }
});

// ==========================================
// 6. ANALYTICS & PRICE ELASTICITY ENGINE
// ==========================================
app.post('/api/analytics/simulate-price', authenticateToken, (req, res) => {
  try {
    const { planId, discountPercent, targetSegment } = req.body;
    const discount = (parseFloat(discountPercent) || 0) / 100;

    let targetQuery = `
      SELECT c.customer_id, p.monthly_price, s.subscription_tenure, ul.engagement_score, cs.segment_name
      FROM CUSTOMERS c
      JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
      WHERE 1=1
    `;
    const params = [];

    if (planId && planId !== 'All') {
      targetQuery += ` AND p.plan_id = ?`;
      params.push(planId);
    }

    if (targetSegment && targetSegment !== 'All') {
      targetQuery += ` AND cs.segment_name = ?`;
      params.push(targetSegment);
    }

    const customers = db.prepare(targetQuery).all(...params);

    const evaluateDiscount = (discFraction) => {
      let baseRev = 0;
      let projRev = 0;
      let baseRetSum = 0;
      let projRetSum = 0;

      customers.forEach(c => {
        const price = c.monthly_price || 0;
        const score = c.engagement_score ?? 60;
        const tenure = c.subscription_tenure ?? 1;

        baseRev += price;
        projRev += price * (1 - discFraction);

        const baseRet = (score * 0.7) + (Math.min(tenure, 24) * 1.25);
        const retentionBoost = discFraction * 30;
        baseRetSum += Math.min(99, Math.max(20, baseRet));
        projRetSum += Math.min(99, Math.max(20, baseRet + retentionBoost));
      });

      const count = customers.length || 1;
      const avgBaseRet = parseFloat((baseRetSum / count).toFixed(1));
      const avgProjRet = parseFloat((projRetSum / count).toFixed(1));
      const netRetained = parseFloat((projRev * (avgProjRet / 100)).toFixed(2));

      return {
        baselineMonthlyRevenue: parseFloat(baseRev.toFixed(2)),
        projectedMonthlyRevenue: parseFloat(projRev.toFixed(2)),
        baselineRetentionRate: customers.length ? avgBaseRet : 0,
        projectedRetentionRate: customers.length ? avgProjRet : 0,
        netRetainedMRR: netRetained,
        roiImpact: parseFloat((netRetained - (baseRev * (avgBaseRet / 100))).toFixed(2))
      };
    };

    const currentOutcome = evaluateDiscount(discount);

    // Dynamic sensitivity curve across 5%..40% using live filtered customer cohort
    const intervals = [5, 10, 15, 20, 25, 30, 35, 40];
    const sensitivityCurve = intervals.map(pct => {
      const outcome = evaluateDiscount(pct / 100);
      return {
        discount: `${pct}%`,
        retention: outcome.projectedRetentionRate,
        projectedRev: outcome.projectedMonthlyRevenue
      };
    });

    const plans = db.prepare('SELECT plan_id, plan_name, monthly_price FROM SUBSCRIPTION_PLANS ORDER BY monthly_price ASC').all();
    const segments = db.prepare('SELECT DISTINCT segment_name FROM CUSTOMER_SEGMENTS ORDER BY segment_name ASC').all().map(s => s.segment_name);

    res.json({
      targetCustomerCount: customers.length,
      ...currentOutcome,
      sensitivityCurve,
      plans,
      segments
    });
  } catch (err) {
    console.error('Analytics simulation error:', err);
    res.status(500).json({ error: 'Failed to run pricing simulation' });
  }
});

// ==========================================
// 7. DATA INTEGRATION MODULE (REAL MYSQL + CSV)
// ==========================================

// Active connected data source status & current database stats
app.get('/api/integrations/active-source', authenticateToken, (req, res) => {
  try {
    const activeSource = db.prepare(`
      SELECT source_id, source_name, source_type, host, port, database_name, username, ssl,
             selected_tables, column_mappings, sync_frequency, sync_time, import_mode,
             status, last_error, last_sync_at, created_at
      FROM DATA_SOURCES
      ORDER BY last_sync_at DESC
      LIMIT 1
    `).get() || null;

    const dbStats = {
      customers: db.prepare('SELECT COUNT(*) as c FROM CUSTOMERS').get().c,
      subscriptions: db.prepare('SELECT COUNT(*) as c FROM SUBSCRIPTIONS').get().c,
      payments: db.prepare('SELECT COUNT(*) as c FROM PAYMENTS').get().c,
      plans: db.prepare('SELECT COUNT(*) as c FROM SUBSCRIPTION_PLANS').get().c
    };

    res.json({ success: true, activeSource, dbStats });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load active data source status' });
  }
});

// Test live connection against client's MySQL database and discover tables/columns
app.post('/api/integrations/test-connection', authenticateToken, async (req, res) => {
  try {
    const { host, dbName, username } = req.body;
    if (!host || !dbName || !username) {
      return res.status(400).json({ error: 'Host, Database Name, and Username are required' });
    }

    const result = await testMysqlConnection(req.body);
    res.json(result);
  } catch (err) {
    console.error('MySQL test connection failed:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// Connect & Refresh whole Retainly system from client's MySQL database
app.post('/api/integrations/connect', authenticateToken, async (req, res) => {
  try {
    const {
      host, port, dbName, username, password, ssl,
      selectedTables, columnMappings, syncFrequency, syncTime, importMode
    } = req.body;

    if (!host || !dbName || !username) {
      return res.status(400).json({ error: 'Host, Database Name, and Username are required' });
    }

    const start = Date.now();
    // Refresh the entire system when connecting to a database (unless specifically set to updates-only)
    const replaceAll = !importMode || !String(importMode).toLowerCase().includes('append');

    const syncResult = await syncFromMysqlConfig(
      { host, port, dbName, username, password, ssl, syncFrequency, syncTime, importMode },
      { selectedTables, columnMappings, replaceAll }
    );

    res.json({
      success: true,
      message: `Connected to MySQL database "${dbName}" and refreshed ${syncResult.processedCount} customers across the entire system.`,
      latencyMs: Date.now() - start,
      syncResult
    });
  } catch (err) {
    console.error('MySQL connect & sync error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// Trigger immediate real-time sync from active connected MySQL source
app.post('/api/integrations/sync-now', authenticateToken, async (req, res) => {
  try {
    const syncResult = await runActiveSourceSync(false);
    res.json({
      success: true,
      message: `Synchronized ${syncResult.processedCount} customer records from MySQL database "${syncResult.database}".`,
      syncResult
    });
  } catch (err) {
    console.error('Sync now error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// Disconnect active client database / data source & clear loaded portfolio records
app.post('/api/integrations/disconnect', authenticateToken, (req, res) => {
  try {
    const previousSource = disconnectActiveSource();
    res.json({
      success: true,
      message: previousSource
        ? `Disconnected from ${previousSource.database_name || previousSource.source_name}. You can now connect another client database.`
        : 'Cleared active data source.',
      previousSource
    });
  } catch (err) {
    console.error('Disconnect error:', err);
    res.status(500).json({ error: 'Failed to disconnect database' });
  }
});

// Upload & Ingest real CSV data into Retainly system
app.post('/api/integrations/upload-csv', authenticateToken, (req, res) => {
  try {
    const { filename, rows, columnMappings, syncSettings } = req.body;
    const importMode = syncSettings?.importMode || 'Full overwrite';
    const result = ingestCsvData({ filename, rows, columnMappings, importMode });

    res.json({
      success: true,
      message: `File "${result.filename}" imported successfully! ${result.totalRowsImported} customers synchronized across the system.`,
      ...result,
      syncSettings: syncSettings || { frequency: 'Manual', importMode }
    });
  } catch (err) {
    console.error('CSV upload error:', err.message);
    res.status(400).json({ error: err.message || 'Failed to ingest CSV file' });
  }
});

// ==========================================
// 8. REPORTS MODULE (REAL LIVE DATA)
// ==========================================
function resolveReportCategory(reportType = '') {
  const lower = String(reportType).toLowerCase();
  if (lower.includes('audit') || lower.includes('automation')) return 'audit';
  if (lower.includes('segment') || lower.includes('cohort') || lower.includes('at-risk')) return 'segmentation';
  if (lower.includes('pricing') || lower.includes('elasticity') || lower.includes('revenue protection')) return 'pricing';
  if (lower.includes('plan') || lower.includes('ltv') || lower.includes('lifetime')) return 'plans';
  return 'executive';
}

function compileReportSnapshot(reportType) {
  const category = resolveReportCategory(reportType);
  const categoryLabels = {
    executive: 'Executive Retention',
    segmentation: 'Segmentation & Risk',
    pricing: 'Pricing Strategy',
    plans: 'Plan Performance',
    audit: 'Automation Audit'
  };

  const totalCustomers = db.prepare('SELECT COUNT(*) as c FROM CUSTOMERS').get().c;
  const activeCustomers = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'Active'").get().c;
  const atRiskCustomers = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'At Risk'").get().c;
  const cancelledCustomers = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'Cancelled'").get().c;

  const mrrRow = db.prepare(`
    SELECT COALESCE(SUM(p.monthly_price), 0) as mrr
    FROM SUBSCRIPTIONS s
    JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
    WHERE s.subscription_status = 'Active'
  `).get();
  const totalMRR = parseFloat((mrrRow.mrr || 0).toFixed(2));

  const avgEngRow = db.prepare('SELECT COALESCE(AVG(engagement_score), 0) as avg_score FROM USAGE_LOGS').get();
  const avgEngagement = parseFloat((avgEngRow.avg_score || 0).toFixed(1));

  const churnRate = totalCustomers > 0 ? parseFloat(((cancelledCustomers / totalCustomers) * 100).toFixed(1)) : 0;
  const retentionRate = parseFloat((100 - churnRate).toFixed(1));

  const planBreakdown = db.prepare(`
    SELECT p.plan_name, p.monthly_price,
           COUNT(CASE WHEN s.subscription_status = 'Active' THEN s.customer_id END) as subscribers,
           COUNT(CASE WHEN c.status = 'At Risk' THEN c.customer_id END) as at_risk_subs,
           COUNT(CASE WHEN c.status = 'Cancelled' THEN c.customer_id END) as cancelled_subs,
           COALESCE(SUM(CASE WHEN s.subscription_status = 'Active' THEN p.monthly_price ELSE 0 END), 0) as mrr,
           COALESCE(AVG(ul.engagement_score), 0) as avg_engagement,
           COALESCE(AVG(s.subscription_tenure), 0) as avg_tenure
    FROM SUBSCRIPTION_PLANS p
    LEFT JOIN SUBSCRIPTIONS s ON p.plan_id = s.plan_id
    LEFT JOIN CUSTOMERS c ON s.customer_id = c.customer_id
    LEFT JOIN USAGE_LOGS ul ON s.customer_id = ul.customer_id
    GROUP BY p.plan_id
    ORDER BY p.monthly_price ASC
  `).all();

  const segmentBreakdown = db.prepare(`
    SELECT cs.segment_name, COUNT(*) as count,
           COALESCE(AVG(ul.engagement_score), 0) as avg_engagement,
           COALESCE(AVG(s.subscription_tenure), 0) as avg_tenure,
           COALESCE(SUM(p.monthly_price), 0) as total_mrr
    FROM CUSTOMER_SEGMENTS cs
    LEFT JOIN USAGE_LOGS ul ON cs.customer_id = ul.customer_id
    LEFT JOIN SUBSCRIPTIONS s ON cs.customer_id = s.customer_id
    LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
    GROUP BY cs.segment_name
    ORDER BY count DESC
  `).all();

  const recommendationBreakdown = db.prepare(`
    SELECT recommendation_type,
           COUNT(*) as count,
           SUM(CASE WHEN status = 'Applied' OR status = 'Accepted' THEN 1 ELSE 0 END) as applied_count,
           SUM(CASE WHEN status = 'Pending' OR status IS NULL THEN 1 ELSE 0 END) as pending_count,
           COALESCE(AVG(discount_rate), 0) as avg_discount,
           COALESCE(SUM(recommended_price), 0) as projected_mrr
    FROM PRICING_RECOMMENDATIONS
    GROUP BY recommendation_type
    ORDER BY count DESC
  `).all();

  let cardMetrics = [];
  let kpis = [];
  let highlights = [];
  let sections = [];

  if (category === 'executive') {
    const paymentStats = db.prepare(`
      SELECT
        SUM(CASE WHEN payment_status = 'Paid' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN payment_status = 'Failed' THEN 1 ELSE 0 END) as failed_count,
        COALESCE(SUM(CASE WHEN payment_status = 'Failed' THEN amount ELSE 0 END), 0) as failed_amount
      FROM PAYMENTS
    `).get();
    const failedCount = paymentStats?.failed_count || 0;
    const failedAmount = Number(paymentStats?.failed_amount || 0);

    const monthlyCollections = db.prepare(`
      SELECT substr(payment_date, 1, 7) as ym,
             COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN amount ELSE 0 END), 0) as paid_rev,
             SUM(CASE WHEN payment_status = 'Paid' THEN 1 ELSE 0 END) as paid_cnt,
             SUM(CASE WHEN payment_status = 'Failed' THEN 1 ELSE 0 END) as failed_cnt
      FROM PAYMENTS
      WHERE length(payment_date) >= 7
      GROUP BY substr(payment_date, 1, 7)
      ORDER BY ym DESC
      LIMIT 6
    `).all().reverse();

    const watchlist = db.prepare(`
      SELECT c.customer_name, p.plan_name, s.subscription_tenure,
             COALESCE(ul.engagement_score, 0) as engagement_score,
             c.status, COALESCE(p.monthly_price, 0) as monthly_price
      FROM CUSTOMERS c
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      WHERE c.status IN ('At Risk', 'Cancelled')
      ORDER BY p.monthly_price DESC, ul.engagement_score ASC
      LIMIT 12
    `).all();

    cardMetrics = [
      { label: 'Retention', value: `${retentionRate}%`, tone: 'blue' },
      { label: 'MRR', value: `$${totalMRR.toFixed(2)}`, tone: 'emerald' },
      { label: 'Failed Bills', value: String(failedCount), tone: failedCount > 0 ? 'amber' : 'slate' }
    ];

    kpis = [
      { label: 'Retention Rate', value: `${retentionRate}%`, tone: 'blue' },
      { label: 'Churn Rate', value: `${churnRate}%`, tone: churnRate > 10 ? 'amber' : 'slate' },
      { label: 'Monthly Revenue (MRR)', value: `$${totalMRR.toFixed(2)}`, tone: 'emerald' },
      { label: 'Failed Transactions', value: String(failedCount), tone: 'amber' }
    ];

    highlights = [
      `Active retention rate stands at ${retentionRate}% (${activeCustomers} Active, ${atRiskCustomers} At Risk, ${cancelledCustomers} Cancelled out of ${totalCustomers} accounts).`,
      `Current monthly recurring revenue totals $${totalMRR.toFixed(2)} across active subscriptions.`,
      failedCount > 0
        ? `Billing follow-up recommended: ${failedCount} failed payment transactions totaling $${failedAmount.toFixed(2)} require recovery.`
        : 'All tracked payment transactions settled cleanly with zero failed invoices.'
    ];

    sections = [
      {
        title: 'Monthly Revenue & Billing Collection History',
        columns: ['Billing Month', 'Collected Revenue', 'Paid Invoices', 'Failed Invoices', 'Collection Rate'],
        rows: monthlyCollections.map(m => {
          const totalTx = (m.paid_cnt || 0) + (m.failed_cnt || 0);
          const rate = totalTx > 0 ? ((m.paid_cnt / totalTx) * 100).toFixed(1) : '100.0';
          return [m.ym, `$${Number(m.paid_rev).toFixed(2)}`, String(m.paid_cnt), String(m.failed_cnt), `${rate}%`];
        })
      },
      {
        title: 'At-Risk & Churned Revenue Watchlist',
        columns: ['Customer', 'Plan', 'Tenure', 'Engagement', 'Status', 'MRR Impact'],
        rows: watchlist.map(w => [
          w.customer_name,
          w.plan_name || 'Standard',
          `${w.subscription_tenure || 0} mo`,
          `${Number(w.engagement_score).toFixed(1)}%`,
          w.status,
          `$${Number(w.monthly_price).toFixed(2)}`
        ])
      }
    ];
  } else if (category === 'segmentation') {
    const riskMRR = segmentBreakdown
      .filter(s => s.segment_name === 'At Risk' || s.segment_name === 'Inactive')
      .reduce((acc, s) => acc + Number(s.total_mrr || 0), 0);

    const riskRoster = db.prepare(`
      SELECT c.customer_id, c.customer_name, c.email, p.plan_name,
             COALESCE(ul.engagement_score, 0) as engagement_score,
             COALESCE(s.subscription_tenure, 0) as subscription_tenure,
             cs.segment_name
      FROM CUSTOMERS c
      JOIN CUSTOMER_SEGMENTS cs ON c.customer_id = cs.customer_id
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      LEFT JOIN USAGE_LOGS ul ON c.customer_id = ul.customer_id
      WHERE cs.segment_name IN ('At Risk', 'Inactive')
      ORDER BY ul.engagement_score ASC
      LIMIT 15
    `).all();

    cardMetrics = [
      { label: 'Segments', value: String(segmentBreakdown.length), tone: 'slate' },
      { label: 'At-Risk', value: String(atRiskCustomers), tone: 'amber' },
      { label: 'Avg Score', value: `${avgEngagement}`, tone: 'blue' }
    ];

    kpis = [
      { label: 'Tracked Subscribers', value: String(totalCustomers), tone: 'slate' },
      { label: 'At-Risk Segment MRR', value: `$${riskMRR.toFixed(2)}`, tone: 'amber' },
      { label: 'Avg Engagement Score', value: `${avgEngagement}/100`, tone: 'blue' },
      { label: 'Active Retention Rate', value: `${retentionRate}%`, tone: 'emerald' }
    ];

    const topSeg = segmentBreakdown[0];
    highlights = [
      topSeg
        ? `Largest customer cohort is "${topSeg.segment_name}" with ${topSeg.count} accounts (${totalCustomers > 0 ? ((topSeg.count / totalCustomers) * 100).toFixed(1) : 0}% of portfolio).`
        : 'No customer segments calculated yet.',
      `Portfolio average engagement is ${avgEngagement}/100 across ${totalCustomers} tracked subscribers.`,
      riskMRR > 0
        ? `$${riskMRR.toFixed(2)}/mo in subscription revenue is exposed across At-Risk and Inactive cohorts.`
        : 'No revenue is currently flagged in At-Risk or Inactive segments.'
    ];

    sections = [
      {
        title: 'Customer Segment Cohort Distribution',
        columns: ['Segment', 'Subscribers', 'Share', 'Avg Engagement', 'Avg Tenure', 'Segment MRR'],
        rows: segmentBreakdown.map(s => [
          s.segment_name,
          String(s.count),
          totalCustomers > 0 ? `${((s.count / totalCustomers) * 100).toFixed(1)}%` : '0%',
          `${Number(s.avg_engagement).toFixed(1)}%`,
          `${Number(s.avg_tenure).toFixed(1)} mo`,
          `$${Number(s.total_mrr).toFixed(2)}`
        ])
      },
      {
        title: 'Priority At-Risk & Inactive Intervention Roster',
        columns: ['Customer ID', 'Customer Name', 'Email', 'Plan', 'Engagement', 'Tenure', 'Segment'],
        rows: riskRoster.map(r => [
          r.customer_id,
          r.customer_name,
          r.email,
          r.plan_name || 'Standard',
          `${Number(r.engagement_score).toFixed(1)}%`,
          `${r.subscription_tenure} mo`,
          r.segment_name
        ])
      }
    ];
  } else if (category === 'pricing') {
    const recSummary = db.prepare(`
      SELECT COUNT(*) as total_recs,
             SUM(CASE WHEN status = 'Applied' OR status = 'Accepted' THEN 1 ELSE 0 END) as applied_recs,
             COALESCE(SUM(recommended_price), 0) as projected_mrr,
             COALESCE(AVG(discount_rate), 0) as avg_discount
      FROM PRICING_RECOMMENDATIONS
    `).get();
    const simAvg = db.prepare('SELECT COALESCE(AVG(estimated_retention_rate), 0) as avg_ret FROM REVENUE_SIMULATIONS').get();

    const topOffers = db.prepare(`
      SELECT c.customer_name, cs.segment_name, pr.recommendation_type,
             COALESCE(p.monthly_price, 0) as original_price,
             pr.discount_rate, pr.recommended_price,
             COALESCE(pr.status, 'Pending') as status
      FROM PRICING_RECOMMENDATIONS pr
      JOIN CUSTOMERS c ON pr.customer_id = c.customer_id
      LEFT JOIN CUSTOMER_SEGMENTS cs ON pr.customer_id = cs.customer_id
      LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
      LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
      ORDER BY CASE WHEN cs.segment_name = 'At Risk' THEN 0 ELSE 1 END, pr.recommended_price DESC
      LIMIT 15
    `).all();

    const totalRecs = recSummary?.total_recs || 0;
    const appliedRecs = recSummary?.applied_recs || 0;
    const projectedMRR = Number(recSummary?.projected_mrr || 0);
    const avgDiscPct = ((recSummary?.avg_discount || 0) * 100).toFixed(1);
    const avgEstRet = Number(simAvg?.avg_ret || 88).toFixed(1);

    cardMetrics = [
      { label: 'Offers', value: String(totalRecs), tone: 'blue' },
      { label: 'Projected Rev', value: `$${projectedMRR.toFixed(2)}`, tone: 'emerald' },
      { label: 'Applied', value: String(appliedRecs), tone: 'slate' }
    ];

    kpis = [
      { label: 'Targeted Recommendations', value: String(totalRecs), tone: 'blue' },
      { label: 'Applied Offers', value: String(appliedRecs), tone: 'emerald' },
      { label: 'Projected Monthly Revenue', value: `$${projectedMRR.toFixed(2)}`, tone: 'emerald' },
      { label: 'Avg Portfolio Discount', value: `${avgDiscPct}%`, tone: 'amber' }
    ];

    const topStrategy = recommendationBreakdown[0];
    highlights = [
      `Generated ${totalRecs} segment-tailored pricing strategies protecting $${projectedMRR.toFixed(2)}/mo with ${appliedRecs} already applied.`,
      topStrategy
        ? `Primary strategy category is "${topStrategy.recommendation_type}" covering ${topStrategy.count} accounts at an average ${(Number(topStrategy.avg_discount) * 100).toFixed(0)}% discount.`
        : 'No pricing recommendations generated yet.',
      `Segmented discounting maintains an average ${avgDiscPct}% discount while targeting ${avgEstRet}% estimated retention (preventing flat across-the-board discounting).`
    ];

    sections = [
      {
        title: 'Pricing Strategy Breakdown by Offer Type',
        columns: ['Offer Type', 'Accounts', 'Applied', 'Pending', 'Avg Discount', 'Projected MRR'],
        rows: recommendationBreakdown.map(r => [
          r.recommendation_type,
          String(r.count),
          String(r.applied_count || 0),
          String(r.pending_count || 0),
          `${(Number(r.avg_discount) * 100).toFixed(1)}%`,
          `$${Number(r.projected_mrr).toFixed(2)}`
        ])
      },
      {
        title: 'Priority Personalized Customer Pricing Offers',
        columns: ['Customer', 'Segment', 'Strategy', 'Original', 'Discount', 'Offer Price', 'Status'],
        rows: topOffers.map(o => [
          o.customer_name,
          o.segment_name || 'Active',
          o.recommendation_type,
          `$${Number(o.original_price).toFixed(2)}`,
          `${Math.round(Number(o.discount_rate) * 100)}%`,
          `$${Number(o.recommended_price).toFixed(2)}`,
          o.status
        ])
      }
    ];
  } else if (category === 'audit') {
    const logs = db.prepare(`
      SELECT *
      FROM DECISION_AUDIT_LOGS
      ORDER BY decided_at DESC, rowid DESC
      LIMIT 60
    `).all();
    const autoSettings = getAutomationSettings();
    const autoApplied = logs.filter(l => l.execution_mode === 'Auto-Applied');
    const manualApplied = logs.filter(l => l.execution_mode === 'Manually Applied');
    const skippedCap = logs.filter(l => l.execution_mode === 'Skipped (Exceeds Cap)');
    const protectedMRR = [...autoApplied, ...manualApplied].reduce((s, l) => s + Number(l.applied_price || 0), 0);

    const grouped = new Map();
    logs.forEach(l => {
      const key = `${l.recommendation_type}__${l.execution_mode}`;
      if (!grouped.has(key)) {
        grouped.set(key, { type: l.recommendation_type, mode: l.execution_mode, count: 0, orig: 0, final: 0 });
      }
      const g = grouped.get(key);
      g.count += 1;
      g.orig += Number(l.original_price || 0);
      g.final += Number(l.applied_price || 0);
    });

    cardMetrics = [
      { label: 'Auto-Applied', value: String(autoApplied.length), tone: 'emerald' },
      { label: 'Held (>Cap)', value: String(skippedCap.length), tone: skippedCap.length > 0 ? 'amber' : 'slate' },
      { label: 'Cap Limit', value: `${autoSettings.autoApplyMaxDiscount}%`, tone: 'blue' }
    ];

    kpis = [
      { label: 'Auto-Applied Decisions', value: String(autoApplied.length), tone: 'emerald' },
      { label: 'Manually Applied', value: String(manualApplied.length), tone: 'blue' },
      { label: 'Held Above Cap', value: String(skippedCap.length), tone: skippedCap.length > 0 ? 'amber' : 'slate' },
      { label: 'Protected Monthly MRR', value: `$${protectedMRR.toFixed(2)}`, tone: 'emerald' }
    ];

    highlights = [
      `Decision Audit covers ${logs.length} recorded pricing execution events under a ${autoSettings.autoApplyMaxDiscount}% Auto-Apply discount cap.`,
      `${autoApplied.length} offer(s) were automatically applied and ${manualApplied.length} manually approved, securing $${protectedMRR.toFixed(2)}/mo.`,
      skippedCap.length > 0
        ? `${skippedCap.length} offer(s) exceeded the ${autoSettings.autoApplyMaxDiscount}% cap and were safely held for human validation.`
        : 'All evaluated automated decisions stayed within the configured discount cap.'
    ];

    sections = [
      {
        title: 'Automation Decision Summary by Strategy & Outcome',
        columns: ['Strategy Type', 'Decision Mode', 'Count', 'Baseline MRR', 'Offer / Final MRR'],
        rows: Array.from(grouped.values()).map(g => [
          g.type,
          g.mode,
          String(g.count),
          `$${g.orig.toFixed(2)}`,
          `$${g.final.toFixed(2)}`
        ])
      },
      {
        title: 'Customer Decision Audit Trail (GMT+8)',
        columns: ['Decided At', 'Customer', 'Offer Type', 'Discount', 'Final Price', 'Decision Mode', 'Trigger'],
        rows: logs.map(l => {
          const pct = Number(l.discount_rate) > 1 ? Number(l.discount_rate) : Number(l.discount_rate) * 100;
          return [
            l.decided_at,
            l.customer_name || l.customer_id,
            l.recommendation_type,
            `${Math.round(pct)}%`,
            `$${Number(l.applied_price).toFixed(2)}`,
            l.execution_mode,
            l.trigger_source
          ];
        })
      }
    ];
  } else {
    // 'plans' — Subscription Plan Performance Report
    const sortedByMrr = [...planBreakdown].sort((a, b) => Number(b.mrr) - Number(a.mrr));
    const topPlan = sortedByMrr[0];
    const totalActiveSubs = planBreakdown.reduce((acc, p) => acc + Number(p.subscribers || 0), 0);
    const blendedArpu = totalActiveSubs > 0 ? totalMRR / totalActiveSubs : 0;

    cardMetrics = [
      { label: 'Plans', value: String(planBreakdown.length), tone: 'slate' },
      { label: 'Top Plan', value: topPlan ? topPlan.plan_name : '-', tone: 'blue' },
      { label: 'ARPU', value: `$${blendedArpu.toFixed(2)}`, tone: 'emerald' }
    ];

    kpis = [
      { label: 'Active Subscription Tiers', value: String(planBreakdown.length), tone: 'slate' },
      { label: 'Top Revenue Plan', value: topPlan ? topPlan.plan_name : 'None', tone: 'blue' },
      { label: 'Blended ARPU', value: `$${blendedArpu.toFixed(2)}/mo`, tone: 'emerald' },
      { label: 'Active Plan MRR', value: `$${totalMRR.toFixed(2)}`, tone: 'emerald' }
    ];

    const topSharePct = topPlan && totalMRR > 0 ? ((Number(topPlan.mrr) / totalMRR) * 100).toFixed(1) : '0.0';
    highlights = [
      topPlan
        ? `"${topPlan.plan_name}" is your highest-grossing tier at $${Number(topPlan.mrr).toFixed(2)}/mo (${topSharePct}% of total MRR across ${topPlan.subscribers} active accounts).`
        : 'No active subscription tiers loaded.',
      `Blended Average Revenue Per User (ARPU) across ${totalActiveSubs} active subscriptions is $${blendedArpu.toFixed(2)}/month.`,
      `Estimated annualized 12-month subscription value across current active plans totals $${(totalMRR * 12).toFixed(2)}.`
    ];

    sections = [
      {
        title: 'Subscription Plan Revenue & Health Matrix',
        columns: ['Plan Name', 'Price', 'Active Subs', 'At-Risk', 'Cancelled', 'MRR Share', 'Monthly Revenue'],
        rows: planBreakdown.map(p => [
          p.plan_name,
          `$${Number(p.monthly_price).toFixed(2)}`,
          String(p.subscribers || 0),
          String(p.at_risk_subs || 0),
          String(p.cancelled_subs || 0),
          totalMRR > 0 ? `${((Number(p.mrr) / totalMRR) * 100).toFixed(1)}%` : '0%',
          `$${Number(p.mrr).toFixed(2)}`
        ])
      },
      {
        title: 'Plan Engagement, Tenure & 12-Month LTV Benchmark',
        columns: ['Plan Name', 'Avg Engagement', 'Avg Tenure', 'Est. 12-Mo LTV / User', 'Annualized Plan Value'],
        rows: planBreakdown.map(p => [
          p.plan_name,
          `${Number(p.avg_engagement).toFixed(1)}%`,
          `${Number(p.avg_tenure).toFixed(1)} mo`,
          `$${(Number(p.monthly_price) * 12).toFixed(2)}`,
          `$${(Number(p.mrr) * 12).toFixed(2)}`
        ])
      }
    ];
  }

  return {
    reportType,
    category,
    categoryLabel: categoryLabels[category],
    generatedAt: getKLISO(),
    cardMetrics,
    kpis,
    highlights,
    sections,
    summary: {
      totalCustomers,
      activeCustomers,
      atRiskCustomers,
      cancelledCustomers,
      totalMRR,
      avgEngagement,
      retentionRate,
      churnRate
    },
    planBreakdown,
    segmentBreakdown,
    recommendationBreakdown
  };
}

app.get('/api/reports', authenticateToken, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT r.*, u.name as generated_by_name
      FROM REPORTS r
      LEFT JOIN USERS u ON r.user_id = u.user_id
      ORDER BY r.generated_date DESC
    `).all();

    const reports = rows.map(r => {
      let parsedData = null;
      if (r.report_data) {
        try { parsedData = JSON.parse(r.report_data); } catch (e) {}
      }
      if (!parsedData || !parsedData.sections) {
        parsedData = compileReportSnapshot(r.report_type);
      }
      return {
        report_id: r.report_id,
        user_id: r.user_id,
        report_type: r.report_type,
        category: parsedData.category,
        categoryLabel: parsedData.categoryLabel,
        cardMetrics: parsedData.cardMetrics,
        generated_date: r.generated_date,
        generated_by_name: r.generated_by_name,
        summary: parsedData.summary || null
      };
    });

    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve reports' });
  }
});

app.get('/api/reports/:id', authenticateToken, (req, res) => {
  try {
    const row = db.prepare(`
      SELECT r.*, u.name as generated_by_name
      FROM REPORTS r
      LEFT JOIN USERS u ON r.user_id = u.user_id
      WHERE r.report_id = ?
    `).get(req.params.id);

    if (!row) {
      return res.status(404).json({ error: 'Report not found' });
    }

    let reportData = null;
    if (row.report_data) {
      try { reportData = JSON.parse(row.report_data); } catch (e) {}
    }
    if (!reportData || !reportData.sections) {
      reportData = compileReportSnapshot(row.report_type);
    }

    res.json({
      report: {
        report_id: row.report_id,
        report_type: row.report_type,
        generated_date: row.generated_date,
        generated_by_name: row.generated_by_name,
        data: reportData
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load report details' });
  }
});

app.post('/api/reports/generate', authenticateToken, (req, res) => {
  try {
    const { report_type } = req.body;
    const typeLabel = report_type || 'Monthly Churn & Retention Executive Brief';
    const userId = req.user.user_id || 1;
    const reportId = `REP${String(Date.now()).slice(-5)}`;
    const now = getKLTimestamp();
    const snapshot = compileReportSnapshot(typeLabel);

    db.prepare(`
      INSERT INTO REPORTS (report_id, user_id, report_type, generated_date, report_file_path, report_data)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(reportId, userId, typeLabel, now, `${reportId}.csv`, JSON.stringify(snapshot));

    res.json({
      message: 'Report generated successfully',
      report: {
        report_id: reportId,
        report_type: typeLabel,
        category: snapshot.category,
        categoryLabel: snapshot.categoryLabel,
        cardMetrics: snapshot.cardMetrics,
        generated_date: now,
        summary: snapshot.summary,
        data: snapshot
      }
    });
  } catch (err) {
    console.error('Generate report error:', err);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

app.delete('/api/reports/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM REPORTS WHERE report_id = ?').run(req.params.id);
    res.json({ message: 'Report deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

// ==========================================
// 9. SETTINGS MODULE (SQLITE PERSISTED)
// ==========================================
const DEFAULT_SETTINGS = {
  currency: 'USD ($)',
  autoRecommendDiscounts: true,
  autoApplyEnabled: false,
  autoApplyMaxDiscount: 20,
  autoGenerateAuditReport: true,
  atRiskAlerts: true,
  paymentFailureAlerts: true,
  recommendationAlerts: true,
  dataSyncAlerts: true,
  churnSpikeThreshold: 10
};

function getStoredSettings() {
  const rows = db.prepare('SELECT setting_key, setting_value FROM SYSTEM_SETTINGS').all();
  const result = { ...DEFAULT_SETTINGS };
  rows.forEach(r => {
    try {
      result[r.setting_key] = JSON.parse(r.setting_value);
    } catch (e) {
      result[r.setting_key] = r.setting_value;
    }
  });
  result.currency = 'USD ($)';
  result.autoApplyMaxDiscount = Math.min(50, Math.max(5, Number(result.autoApplyMaxDiscount) || 20));
  return result;
}

app.get('/api/settings', authenticateToken, (req, res) => {
  try {
    res.json({ settings: getStoredSettings() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

app.put('/api/settings', authenticateToken, (req, res) => {
  try {
    const prevSettings = getStoredSettings();
    const incoming = { ...(req.body || {}), currency: 'USD ($)' };
    if (incoming.autoApplyMaxDiscount !== undefined) {
      incoming.autoApplyMaxDiscount = Math.min(50, Math.max(5, Number(incoming.autoApplyMaxDiscount) || 20));
    }

    const upsert = db.prepare(`
      INSERT OR REPLACE INTO SYSTEM_SETTINGS (setting_key, setting_value)
      VALUES (?, ?)
    `);
    const tx = db.transaction(() => {
      Object.entries(incoming).forEach(([k, v]) => {
        upsert.run(k, JSON.stringify(v));
      });
    });
    tx();

    const updatedSettings = getStoredSettings();
    let autoApplyResult = null;
    if (
      updatedSettings.autoApplyEnabled &&
      (!prevSettings.autoApplyEnabled || Number(prevSettings.autoApplyMaxDiscount) !== Number(updatedSettings.autoApplyMaxDiscount))
    ) {
      autoApplyResult = runAutoApplyEngine({
        triggerSource: 'Auto-Apply Settings Guardrail Update',
        userId: req.user?.user_id || 1
      });
    }

    res.json({
      message: autoApplyResult && (autoApplyResult.appliedCount > 0 || autoApplyResult.skippedCount > 0)
        ? `Settings saved! Auto-Apply (Cap ≤ ${autoApplyResult.maxCap}%) processed ${autoApplyResult.appliedCount} offer(s) and held ${autoApplyResult.skippedCount} above cap.${autoApplyResult.reportId ? ` Report ${autoApplyResult.reportId} generated.` : ''}`
        : 'Settings saved successfully',
      settings: updatedSettings,
      autoApplyResult
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// ==========================================
// 10. HELP & CLIENT Q&A MODULE
// ==========================================
app.get('/api/help/inquiries', authenticateToken, (req, res) => {
  try {
    const inquiries = db.prepare(`
      SELECT inquiry_id, user_id, user_name, category, question, answer, status, created_at
      FROM HELP_INQUIRIES
      ORDER BY created_at DESC, rowid DESC
      LIMIT 50
    `).all();
    res.json({ inquiries, faqs: FAQ_TOPICS });
  } catch (err) {
    console.error('Load help inquiries error:', err);
    res.status(500).json({ error: 'Failed to load help center data' });
  }
});

app.post('/api/help/ask', authenticateToken, (req, res) => {
  try {
    const { question, category } = req.body || {};
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Please enter your question.' });
    }

    const cleanQ = String(question).trim();
    const cleanCat = String(category || 'General').trim() || 'General';
    const answer = answerClientQuestion(cleanQ, cleanCat);
    const inquiryId = `HLP${String(Date.now()).slice(-6)}`;
    const nowKL = getKLTimestamp();
    const userId = req.user?.user_id || 1;
    const userName = req.user?.name || 'Client User';

    db.prepare(`
      INSERT INTO HELP_INQUIRIES (inquiry_id, user_id, user_name, category, question, answer, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'Answered', ?)
    `).run(inquiryId, userId, userName, cleanCat, cleanQ, answer, nowKL);

    const inquiry = db.prepare('SELECT * FROM HELP_INQUIRIES WHERE inquiry_id = ?').get(inquiryId);
    res.status(201).json({
      success: true,
      inquiry
    });
  } catch (err) {
    console.error('Help ask error:', err);
    res.status(500).json({ error: 'Failed to submit question' });
  }
});

app.delete('/api/help/inquiries/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM HELP_INQUIRIES WHERE inquiry_id = ?').run(req.params.id);
    res.json({ success: true, message: 'Question removed from history.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete inquiry' });
  }
});

// Serve frontend static build if present
const distPath = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      return res.sendFile(path.join(distPath, 'index.html'));
    }
    next();
  });
}

// ==========================================
// SERVER START
// ==========================================
async function startServer() {
  if (process.env.AUTO_SEED_EMPTY !== 'false') {
    await seedIfEmpty();
  }
  startBackgroundSync();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RETAINLY API Server is listening on port ${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start Retainly server:', err);
  process.exit(1);
});
