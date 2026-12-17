const { db } = require('./database');
const { getKLTimestamp, getKLISO } = require('./timeUtils');

function getAutomationSettings() {
  const rows = db.prepare('SELECT setting_key, setting_value FROM SYSTEM_SETTINGS').all();
  const map = {
    autoRecommendDiscounts: true,
    autoApplyEnabled: false,
    autoApplyMaxDiscount: 20,
    autoGenerateAuditReport: true
  };
  rows.forEach(r => {
    try {
      map[r.setting_key] = JSON.parse(r.setting_value);
    } catch (_) {
      map[r.setting_key] = r.setting_value;
    }
  });
  return {
    autoRecommendDiscounts: !!map.autoRecommendDiscounts,
    autoApplyEnabled: !!map.autoApplyEnabled,
    autoApplyMaxDiscount: Math.min(50, Math.max(5, Number(map.autoApplyMaxDiscount) || 20)),
    autoGenerateAuditReport: map.autoGenerateAuditReport !== false
  };
}

function normalizeDiscountPercent(rate) {
  const n = Number(rate || 0);
  return n > 1 ? n : n * 100;
}

function recordManualDecisionAudit(recommendationId, triggerSource = 'Manual Review') {
  const row = db.prepare(`
    SELECT pr.recommendation_id, pr.customer_id, pr.recommendation_type, pr.discount_rate, pr.recommended_price, pr.rationale,
           c.customer_name, p.plan_name, COALESCE(p.monthly_price, pr.recommended_price) as original_price,
           cs.segment_name
    FROM PRICING_RECOMMENDATIONS pr
    JOIN CUSTOMERS c ON pr.customer_id = c.customer_id
    LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
    LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
    LEFT JOIN CUSTOMER_SEGMENTS cs ON pr.customer_id = cs.customer_id
    WHERE pr.recommendation_id = ?
  `).get(recommendationId);

  if (!row) return null;

  const nowKL = getKLTimestamp();
  const auditId = `AUD_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  db.prepare(`
    INSERT INTO DECISION_AUDIT_LOGS (
      audit_id, recommendation_id, customer_id, customer_name, plan_name, segment_name,
      recommendation_type, original_price, discount_rate, applied_price,
      execution_mode, discount_cap, trigger_source, rationale, decided_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Manually Applied', NULL, ?, ?, ?)
  `).run(
    auditId,
    row.recommendation_id,
    row.customer_id,
    row.customer_name,
    row.plan_name || 'Standard',
    row.segment_name || 'Active',
    row.recommendation_type,
    Number(row.original_price || 0),
    Number(row.discount_rate || 0),
    Number(row.recommended_price || 0),
    triggerSource,
    row.rationale || '',
    nowKL
  );

  return auditId;
}

function buildAuditSnapshot({ reportType, decidedAt, maxCap, triggerSource, batchItems }) {
  const appliedItems = batchItems.filter(i => i.execution_mode === 'Auto-Applied');
  const skippedItems = batchItems.filter(i => i.execution_mode === 'Skipped (Exceeds Cap)');

  const protectedMRR = appliedItems.reduce((sum, i) => sum + Number(i.applied_price || 0), 0);
  const originalMRR = appliedItems.reduce((sum, i) => sum + Number(i.original_price || 0), 0);
  const discountCost = Math.max(0, originalMRR - protectedMRR);

  // Strategy & mode grouping
  const byTypeMap = new Map();
  batchItems.forEach(item => {
    const key = `${item.recommendation_type}__${item.execution_mode}`;
    if (!byTypeMap.has(key)) {
      byTypeMap.set(key, {
        type: item.recommendation_type,
        mode: item.execution_mode,
        count: 0,
        origSum: 0,
        finalSum: 0
      });
    }
    const g = byTypeMap.get(key);
    g.count += 1;
    g.origSum += Number(item.original_price || 0);
    g.finalSum += Number(item.applied_price || 0);
  });

  const highlights = [
    `Triggered by ${triggerSource} with maximum auto-apply discount cap of ${maxCap}%.`,
    `${appliedItems.length} offer(s) within the ${maxCap}% cap were automatically applied, protecting $${protectedMRR.toFixed(2)}/mo (discount investment: $${discountCost.toFixed(2)}/mo).`,
    skippedItems.length > 0
      ? `${skippedItems.length} offer(s) exceeded the ${maxCap}% cap and were safely held as Pending for manual approval.`
      : `All evaluated offers complied with the ${maxCap}% discount cap.`
  ];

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

  return {
    reportType,
    category: 'audit',
    categoryLabel: 'Automation Audit',
    generatedAt: getKLISO(),
    decidedAt,
    triggerSource,
    discountCap: maxCap,
    cardMetrics: [
      { label: 'Auto-Applied', value: String(appliedItems.length), tone: 'emerald' },
      { label: 'Held (>Cap)', value: String(skippedItems.length), tone: skippedItems.length > 0 ? 'amber' : 'slate' },
      { label: 'Protected MRR', value: `$${protectedMRR.toFixed(2)}`, tone: 'blue' }
    ],
    kpis: [
      { label: 'Auto-Applied Offers', value: String(appliedItems.length), tone: 'emerald' },
      { label: 'Held for Review', value: String(skippedItems.length), tone: skippedItems.length > 0 ? 'amber' : 'slate' },
      { label: 'Discount Cap Limit', value: `${maxCap}%`, tone: 'blue' },
      { label: 'Protected Monthly MRR', value: `$${protectedMRR.toFixed(2)}`, tone: 'emerald' }
    ],
    highlights,
    sections: [
      {
        title: 'Automated Decision Batch Summary',
        columns: ['Strategy Type', 'Outcome', 'Accounts', 'Baseline MRR', 'Offer / Final MRR'],
        rows: Array.from(byTypeMap.values()).map(g => [
          g.type,
          g.mode,
          String(g.count),
          `$${g.origSum.toFixed(2)}`,
          `$${g.finalSum.toFixed(2)}`
        ])
      },
      {
        title: 'Customer Decision Audit Trail',
        columns: ['Customer', 'Segment', 'Offer Type', 'Original', 'Discount', 'Final Price', 'Decision Mode'],
        rows: batchItems.slice(0, 50).map(item => [
          item.customer_name || item.customer_id,
          item.segment_name || 'Active',
          item.recommendation_type,
          `$${Number(item.original_price).toFixed(2)}`,
          `${Math.round(normalizeDiscountPercent(item.discount_rate))}%`,
          `$${Number(item.applied_price).toFixed(2)}`,
          item.execution_mode
        ])
      }
    ],
    summary: {
      totalCustomers,
      activeCustomers,
      atRiskCustomers,
      cancelledCustomers,
      totalMRR,
      avgEngagement,
      retentionRate,
      churnRate
    }
  };
}

/**
 * Evaluates all Pending recommendations against the configured discount cap when Auto-Apply is enabled.
 * Logs every Auto-Applied and Skipped (Exceeds Cap) decision into DECISION_AUDIT_LOGS
 * and auto-generates a timestamped Automation Audit Report in REPORTS.
 */
function runAutoApplyEngine({ triggerSource = 'Automated Policy', userId = 1, force = false } = {}) {
  const settings = getAutomationSettings();
  if (!settings.autoApplyEnabled && !force) {
    return {
      ran: false,
      enabled: false,
      appliedCount: 0,
      skippedCount: 0,
      reportId: null
    };
  }

  const maxCap = settings.autoApplyMaxDiscount;
  const nowKL = getKLTimestamp();

  const pendingRecs = db.prepare(`
    SELECT pr.recommendation_id, pr.customer_id, pr.recommendation_type, pr.discount_rate, pr.recommended_price, pr.rationale,
           c.customer_name, c.status as customer_status,
           p.plan_name, COALESCE(p.monthly_price, pr.recommended_price) as original_price,
           cs.segment_name
    FROM PRICING_RECOMMENDATIONS pr
    JOIN CUSTOMERS c ON pr.customer_id = c.customer_id
    LEFT JOIN SUBSCRIPTIONS s ON c.customer_id = s.customer_id
    LEFT JOIN SUBSCRIPTION_PLANS p ON s.plan_id = p.plan_id
    LEFT JOIN CUSTOMER_SEGMENTS cs ON pr.customer_id = cs.customer_id
    WHERE COALESCE(pr.status, 'Pending') = 'Pending'
    ORDER BY pr.created_at DESC, pr.recommendation_id ASC
  `).all();

  if (pendingRecs.length === 0) {
    return {
      ran: true,
      enabled: settings.autoApplyEnabled,
      maxCap,
      appliedCount: 0,
      skippedCount: 0,
      reportId: null
    };
  }

  const checkLastSkipStmt = db.prepare(`
    SELECT execution_mode, discount_cap, discount_rate
    FROM DECISION_AUDIT_LOGS
    WHERE recommendation_id = ?
    ORDER BY decided_at DESC, rowid DESC
    LIMIT 1
  `);

  const markRecAppliedStmt = db.prepare("UPDATE PRICING_RECOMMENDATIONS SET status = 'Applied' WHERE recommendation_id = ?");
  const activateCustStmt = db.prepare("UPDATE CUSTOMERS SET status = 'Active' WHERE customer_id = ? AND status IN ('At Risk', 'Cancelled')");
  const insertAuditStmt = db.prepare(`
    INSERT INTO DECISION_AUDIT_LOGS (
      audit_id, recommendation_id, customer_id, customer_name, plan_name, segment_name,
      recommendation_type, original_price, discount_rate, applied_price,
      execution_mode, discount_cap, trigger_source, rationale, decided_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const batchItems = [];
  let appliedCount = 0;
  let skippedCount = 0;

  const tx = db.transaction(() => {
    pendingRecs.forEach((rec, idx) => {
      const discPct = normalizeDiscountPercent(rec.discount_rate);
      const auditId = `AUD_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

      if (discPct <= maxCap) {
        markRecAppliedStmt.run(rec.recommendation_id);
        activateCustStmt.run(rec.customer_id);

        const mode = 'Auto-Applied';
        insertAuditStmt.run(
          auditId,
          rec.recommendation_id,
          rec.customer_id,
          rec.customer_name,
          rec.plan_name || 'Standard',
          rec.segment_name || 'Active',
          rec.recommendation_type,
          Number(rec.original_price || 0),
          Number(rec.discount_rate || 0),
          Number(rec.recommended_price || 0),
          mode,
          maxCap,
          triggerSource,
          rec.rationale || '',
          nowKL
        );

        batchItems.push({
          customer_id: rec.customer_id,
          customer_name: rec.customer_name,
          segment_name: rec.segment_name || 'Active',
          recommendation_type: rec.recommendation_type,
          original_price: Number(rec.original_price || 0),
          discount_rate: Number(rec.discount_rate || 0),
          applied_price: Number(rec.recommended_price || 0),
          execution_mode: mode
        });
        appliedCount++;
      } else {
        const lastLog = checkLastSkipStmt.get(rec.recommendation_id);
        const alreadySkippedSameCap = lastLog &&
          lastLog.execution_mode === 'Skipped (Exceeds Cap)' &&
          Number(lastLog.discount_cap) === Number(maxCap) &&
          Math.abs(normalizeDiscountPercent(lastLog.discount_rate) - discPct) < 0.01;

        if (!alreadySkippedSameCap || force) {
          const mode = 'Skipped (Exceeds Cap)';
          insertAuditStmt.run(
            auditId,
            rec.recommendation_id,
            rec.customer_id,
            rec.customer_name,
            rec.plan_name || 'Standard',
            rec.segment_name || 'Active',
            rec.recommendation_type,
            Number(rec.original_price || 0),
            Number(rec.discount_rate || 0),
            Number(rec.recommended_price || 0),
            mode,
            maxCap,
            triggerSource,
            `${rec.rationale || ''} (Held: ${Math.round(discPct)}% > ${maxCap}% cap)`,
            nowKL
          );

          batchItems.push({
            customer_id: rec.customer_id,
            customer_name: rec.customer_name,
            segment_name: rec.segment_name || 'Active',
            recommendation_type: rec.recommendation_type,
            original_price: Number(rec.original_price || 0),
            discount_rate: Number(rec.discount_rate || 0),
            applied_price: Number(rec.recommended_price || 0),
            execution_mode: mode
          });
          skippedCount++;
        }
      }
    });
  });

  tx();

  let generatedReportId = null;
  if (settings.autoGenerateAuditReport && batchItems.length > 0) {
    generatedReportId = `REP${String(Date.now()).slice(-6)}`;
    const reportType = `Automation Decision Audit Report (${nowKL})`;
    const snapshot = buildAuditSnapshot({
      reportType,
      decidedAt: nowKL,
      maxCap,
      triggerSource,
      batchItems
    });

    db.prepare(`
      INSERT INTO REPORTS (report_id, user_id, report_type, generated_date, report_file_path, report_data)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(generatedReportId, userId || 1, reportType, nowKL, `${generatedReportId}.csv`, JSON.stringify(snapshot));
  }

  return {
    ran: true,
    enabled: settings.autoApplyEnabled,
    maxCap,
    appliedCount,
    skippedCount,
    decidedAt: nowKL,
    reportId: generatedReportId
  };
}

module.exports = {
  getAutomationSettings,
  recordManualDecisionAudit,
  runAutoApplyEngine
};
