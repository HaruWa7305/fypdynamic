const { db } = require('./database');
const { getAutomationSettings } = require('./automationEngine');

const FAQ_TOPICS = [
  {
    id: 'connect-mysql',
    category: 'Database & CSV',
    question: 'How do I connect my company MySQL database, even if my column names are different?',
    answer:
      'Go to Data Integration > MySQL Database. Step 1: Enter your Host, Port (default 3306), Database Name, Username, and Password, then click Test Connection. Step 2: Select the tables you want to import. Step 3: Retainly automatically detects your table columns and lets you map any custom column names (such as cust_email or signup_date) using dropdowns. Step 4: Choose Full Refresh and click Connect & Refresh System.'
  },
  {
    id: 'csv-upload',
    category: 'Database & CSV',
    question: 'How do I upload customer data using a CSV spreadsheet?',
    answer:
      'Go to Data Integration > Upload CSV Spreadsheet. Upload your .csv file (or download the sample template), verify how your spreadsheet columns map to Retainly fields in Step 2, and confirm Import Settings in Step 3. Connecting a new file automatically refreshes Dashboard, Customers, Segmentation, Recommendations, and Analytics.'
  },
  {
    id: 'engagement-score',
    category: 'Segmentation & Scoring',
    question: 'How does Retainly calculate each customer\'s Engagement Score?',
    answer:
      'Each subscriber receives a 0–100 Engagement Score based on four behavioral factors: usage frequency (35%), activity level (25%), recency since last login/activity (25%), and payment reliability (15%). Customers with high scores and longer tenure qualify for Loyal status, while low scores or failed payments trigger At-Risk flags.'
  },
  {
    id: 'auto-apply-cap',
    category: 'Pricing & Auto-Apply',
    question: 'How does Auto-Apply work with the Discount Cap and Decision Audit History?',
    answer:
      'When Auto-Apply is enabled in Settings (or triggered from Recommendations), Retainly checks every Pending pricing recommendation against your Maximum Auto-Apply Discount Cap (e.g., 20%). Offers at or below the cap (such as 10% Welcome Offers or 15% Loyalty Rewards) are applied automatically and recorded as "Auto-Applied". Offers exceeding the cap (such as 25% Retention Incentives or 30% Win-Back Offers) are safely held as Pending and logged as "Skipped (Exceeds Cap)" for manual manager review. Every batch automatically generates a timestamped Automation Decision Audit Report in the Reports tab.'
  },
  {
    id: 'manual-vs-auto',
    category: 'Pricing & Auto-Apply',
    question: 'When should I approve recommendations manually instead of using Auto-Apply?',
    answer:
      'Use manual approval ("Approve & Apply") for high-value enterprise tiers or deep retention discounts (25%–30%) where you want a manager to verify profit margins first. Enable Auto-Apply with a conservative discount cap (10%–20%) when you want routine Loyalty and Welcome offers activated automatically without manual clicks.'
  },
  {
    id: 'reports-audit',
    category: 'Reports & Settings',
    question: 'Where can I view Automation Audit Reports and export data?',
    answer:
      'Open the Reports tab in the sidebar. Whenever Auto-Apply runs (on sync, recalculation, recommendation generation, or Settings update), Retainly automatically creates a timestamped "Automation Decision Audit Report" showing applied offers, offers held above the cap, and protected MRR. Click View to inspect or print/PDF, or click CSV to download the full table.'
  },
  {
    id: 'timezone',
    category: 'Reports & Settings',
    question: 'What timezone and currency does Retainly use?',
    answer:
      'All sync timestamps, audit logs, report dates, and the top header clock use GMT+8 Kuala Lumpur (Asia/Kuala_Lumpur) time. All monetary values and pricing calculations are standardized in US Dollars (USD $).'
  }
];

function answerClientQuestion(questionText = '', category = 'General') {
  const q = String(questionText || '').trim();
  const lower = q.toLowerCase();

  // Pull live portfolio & automation snapshot to enrich context-aware responses
  const activeSource = db.prepare('SELECT source_name, source_type, status, last_sync_at FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1').get();
  const custCount = db.prepare('SELECT COUNT(*) as c FROM CUSTOMERS').get().c;
  const atRiskCount = db.prepare("SELECT COUNT(*) as c FROM CUSTOMERS WHERE status = 'At Risk'").get().c;
  const pendingRecs = db.prepare("SELECT COUNT(*) as c FROM PRICING_RECOMMENDATIONS WHERE COALESCE(status, 'Pending') = 'Pending'").get().c;
  const autoSettings = getAutomationSettings();

  if (/(auto[- ]?apply|discount cap|ceiling|guardrail|audit|skipped|automated)/.test(lower)) {
    return (
      `Auto-Apply Guardrail Status: Currently ${autoSettings.autoApplyEnabled ? 'ENABLED' : 'DISABLED'} with a maximum discount cap of ${autoSettings.autoApplyMaxDiscount}% ` +
      `(Auto-Generate Audit Reports: ${autoSettings.autoGenerateAuditReport ? 'ON' : 'OFF'}).\n\n` +
      `How it works:\n` +
      `• Any Pending recommendation with a discount ≤ ${autoSettings.autoApplyMaxDiscount}% is automatically approved ("Auto-Applied") and logged in Decision Audit History.\n` +
      `• Any offer exceeding ${autoSettings.autoApplyMaxDiscount}% is NOT auto-applied — it stays Pending and is logged as "Skipped (Exceeds Cap)" for manual review.\n` +
      `• Every automated run saves a timestamped "Automation Decision Audit Report" inside the Reports tab.\n\n` +
      `Right now you have ${pendingRecs} Pending recommendation(s). You can configure Auto-Apply & the cap under Settings, or inspect the full trail in Recommendations → Decision Audit History.`
    );
  }

  if (/(column|schema|different|mapping|mysql|connect|database|disconnect|table|sync)/.test(lower)) {
    const connLine = activeSource
      ? `Your workspace is currently connected to "${activeSource.source_name}" (${activeSource.source_type}, status: ${activeSource.status}, last synced: ${activeSource.last_sync_at || 'N/A'} GMT+8) with ${custCount} loaded customers.`
      : 'No external client database is currently connected.';
    return (
      `${connLine}\n\n` +
      `To connect or switch a client MySQL database with different column names:\n` +
      `1. Open Data Integration > MySQL Database and enter Host, Port, Database Name, Username, and Password, then click Test Connection.\n` +
      `2. Retainly dynamically inspects your database tables and columns, auto-suggesting matches with confidence badges.\n` +
      `3. In Step 3 (Column Mapping), adjust any dropdowns so your custom column names map to Customer ID, Email, Plan, Monthly Price, Start Date, Status, and Last Login.\n` +
      `4. Click Connect & Refresh System in Step 4 to replace/sync all dashboards, segments, and recommendations. Click Disconnect anytime on the top banner to switch to another company.`
    );
  }

  if (/(csv|excel|spreadsheet|upload|template|import)/.test(lower)) {
    return (
      `To import customer data via CSV:\n` +
      `1. Go to Data Integration and choose "Upload CSV Spreadsheet".\n` +
      `2. Upload your .csv file (or click "Download Sample CSV Template", or test with files inside the project's sample_csv folder).\n` +
      `3. Match your CSV column headers in Step 2, choose Full Overwrite or Append in Step 3, and click Complete CSV Import.\n` +
      `Retainly will immediately recalculate engagement scores, segments, and personalized offers across all ${custCount || 'your'} records.`
    );
  }

  if (/(engagement|score|formula|segment|loyal|at[- ]?risk|inactive|tenure|recalculate)/.test(lower)) {
    return (
      `Engagement Score (0–100) measures subscriber health from four weighted signals:\n` +
      `• Usage Frequency (35%) — logins / activity sessions\n` +
      `• Activity Level (25%) — High (95), Medium (70), Low (38), None (5)\n` +
      `• Recency (25%) — days since last active login\n` +
      `• Payment Reliability (15%) — 100 if paid on time, reduced to 25 if failed payments exist\n\n` +
      `In the Segmentation tab, you can customize Tenure (months) and Engagement Score thresholds for Loyal, Active, At Risk, and Inactive cohorts, then click Recalculate Segment. Currently ${atRiskCount} subscriber(s) are flagged At Risk.`
    );
  }

  if (/(report|export|pdf|print|history|audit report)/.test(lower)) {
    return (
      `The Reports tab supports 5 report categories:\n` +
      `• Monthly Churn & Retention Executive Brief\n` +
      `• Customer Segmentation & At-Risk Overview\n` +
      `• Dynamic Pricing & Revenue Protection Summary\n` +
      `• Subscription Plan Performance Report\n` +
      `• Automation Decision Audit Report (auto-generated with GMT+8 timestamp whenever Auto-Apply processes decisions)\n\n` +
      `Click "View" on any card to preview or print/save as PDF, or click "CSV" to export its tables directly.`
    );
  }

  if (/(time|timezone|gmt|currency|dollar|usd|notification|alert|settings)/.test(lower)) {
    return (
      `System Standards & Alerts:\n` +
      `• Timezone: All clocks, sync timestamps, audit logs, and generated reports run on GMT+8 Kuala Lumpur (Asia/Kuala_Lumpur).\n` +
      `• Currency: All pricing, MRR, and discount calculations default to US Dollars (USD $).\n` +
      `• Notifications: Go to Settings to toggle At-Risk Alerts, Failed Payment Alerts, Recommendation Alerts, Sync Alerts, and your Churn Rate Warning Threshold.`
    );
  }

  if (/(recommend|offer|discount|loyalty|welcome|win[- ]?back|price|analytics|elasticity)/.test(lower)) {
    return (
      `Retainly generates targeted segment offers instead of flat site-wide discounts:\n` +
      `• Loyal Subscribers → Loyalty Reward (15% annual lock-in)\n` +
      `• New Subscribers (≤ 2 mo tenure) → Welcome Offer (10% onboarding discount)\n` +
      `• At-Risk Subscribers → Retention Incentive (25% targeted rescue offer)\n` +
      `• Inactive / Cancelled → Win-Back Campaign (30% reactivation offer)\n\n` +
      `You can also model revenue vs. retention trade-offs in the Analytics tab before approving offers, or set an Auto-Apply discount cap in Settings.`
    );
  }

  return (
    `Thank you for your question (${category}): "${q}"\n\n` +
    `Here is your current workspace overview to help guide your next step:\n` +
    `• Active Data Source: ${activeSource ? `${activeSource.source_name} (${activeSource.status})` : 'None connected — visit Data Integration to connect MySQL or upload a CSV'}\n` +
    `• Loaded Subscribers: ${custCount} total (${atRiskCount} At Risk) • Pending Offers: ${pendingRecs}\n` +
    `• Auto-Apply Mode: ${autoSettings.autoApplyEnabled ? `Enabled (Cap ≤ ${autoSettings.autoApplyMaxDiscount}%)` : 'Manual Review Mode'}\n\n` +
    `Try asking specifically about: MySQL column mapping, CSV uploads, Engagement Score formula, Segmentation rules, Auto-Apply discount cap, or Automation Audit Reports.`
  );
}

module.exports = {
  FAQ_TOPICS,
  answerClientQuestion
};
