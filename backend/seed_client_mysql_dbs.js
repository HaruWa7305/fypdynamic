const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

function getMysqlCredentials() {
  const args = process.argv.slice(2);
  let cfg = {
    host: process.env.MYSQLHOST || process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQLPORT || process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQLUSER || process.env.MYSQL_USER || 'root',
    password: process.env.MYSQLPASSWORD ?? process.env.MYSQL_PASSWORD ?? ''
  };

  if (args.includes('--from-active')) {
    const { db } = require('./database');
    const row = db.prepare('SELECT host, port, username, password FROM DATA_SOURCES ORDER BY last_sync_at DESC LIMIT 1').get();
    if (row) {
      cfg = {
        host: row.host || cfg.host,
        port: parseInt(row.port || cfg.port, 10),
        user: row.username || cfg.user,
        password: row.password !== null && row.password !== undefined ? String(row.password) : cfg.password
      };
    }
  }
  return cfg;
}

const COMPANIES = [
  {
    dbName: 'subscription_db2',
    companyLabel: 'CloudPulse DevOps (Client 2)',
    idPrefix: 'CP',
    plans: [
      { id: 1, name: 'Starter Cloud', price: 19.00, cycle: 'Monthly', desc: 'Single cluster monitoring & automated uptime alerts' },
      { id: 2, name: 'Team DevOps', price: 49.00, cycle: 'Monthly', desc: 'CI/CD pipelines, team RBAC and container telemetry' },
      { id: 3, name: 'Enterprise Scale', price: 129.00, cycle: 'Monthly', desc: 'Multi-region Kubernetes observability & 24/7 SLA' }
    ],
    customers: [
      { name: 'Aiman Zulkifli', email: 'aiman@nexcloud.my', planId: 3, reg: '2024-11-10', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Rachel Tan', email: 'rachel@devstack.io', planId: 3, reg: '2025-01-22', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Hafizudin Rahman', email: 'hafiz@byteworks.my', planId: 2, reg: '2025-03-04', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Chloe Wong', email: 'chloe@apiforge.sg', planId: 3, reg: '2025-04-18', status: 'Active', lastLogin: '2026-11-07' },
      { name: 'Vikram Menon', email: 'vikram@infralabs.com', planId: 2, reg: '2025-05-25', status: 'Active', lastLogin: '2026-11-06' },
      { name: 'Nurul Huda', email: 'nurul@cloudgrid.my', planId: 3, reg: '2025-07-02', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Kevin Chong', email: 'kevin@shipfast.co', planId: 2, reg: '2025-08-14', status: 'Active', lastLogin: '2026-11-05' },
      { name: 'Melissa Gomez', email: 'melissa@kubeops.io', planId: 1, reg: '2025-09-30', status: 'Active', lastLogin: '2026-11-04' },
      { name: 'Zainal Abidin', email: 'zainal@cyberjaya-it.my', planId: 2, reg: '2026-02-11', status: 'Active', lastLogin: '2026-11-01' },
      { name: 'Grace Lim', email: 'grace@datastream.sg', planId: 3, reg: '2026-04-06', status: 'Active', lastLogin: '2026-10-30' },
      { name: 'Rohan Patel', email: 'rohan@buildhub.dev', planId: 1, reg: '2026-05-19', status: 'Active', lastLogin: '2026-10-28' },
      { name: 'Izzat Syafiq', email: 'izzat@servercore.my', planId: 2, reg: '2026-06-23', status: 'Active', lastLogin: '2026-10-25' },
      { name: 'Hannah Lee', email: 'hannah@edgecompute.io', planId: 2, reg: '2025-10-08', status: 'At Risk', lastLogin: '2026-09-12' },
      { name: 'Faizal Azman', email: 'faizal@microhost.my', planId: 3, reg: '2025-12-01', status: 'At Risk', lastLogin: '2026-09-05' },
      { name: 'Ethan Yap', email: 'ethan@netpulse.sg', planId: 1, reg: '2026-01-17', status: 'At Risk', lastLogin: '2026-08-29' },
      { name: 'Syaza Kamil', email: 'syaza@launchops.my', planId: 2, reg: '2026-10-04', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Bryan Koh', email: 'bryan@stackflow.co', planId: 1, reg: '2026-10-21', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Darwish Hakim', email: 'darwish@legacyvm.my', planId: 1, reg: '2025-06-15', status: 'Cancelled', lastLogin: '2026-07-10' }
    ]
  },
  {
    dbName: 'subscription_db3',
    companyLabel: 'StreamVibe Media (Client 3)',
    idPrefix: 'SV',
    plans: [
      { id: 1, name: 'Mobile Pass', price: 12.90, cycle: 'Monthly', desc: 'Single mobile screen streaming with offline downloads' },
      { id: 2, name: 'Family HD', price: 24.90, cycle: 'Monthly', desc: '2 simultaneous HD streams for households' },
      { id: 3, name: 'Ultra 4K', price: 39.90, cycle: 'Monthly', desc: '4 simultaneous 4K HDR screens & ad-free originals' }
    ],
    customers: [
      { name: 'Liyana Rosli', email: 'liyana.rosli@gmail.com', planId: 3, reg: '2024-10-12', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Jason Teoh', email: 'jasonteoh91@yahoo.com', planId: 2, reg: '2025-02-09', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Nadia Ismail', email: 'nadia.ismail@outlook.com', planId: 3, reg: '2025-03-19', status: 'Active', lastLogin: '2026-11-07' },
      { name: 'Alvin Ooi', email: 'alvinooi@gmail.com', planId: 2, reg: '2025-05-11', status: 'Active', lastLogin: '2026-11-06' },
      { name: 'Suresh Kumar', email: 'suresh.k@hotmail.com', planId: 3, reg: '2025-06-28', status: 'Active', lastLogin: '2026-11-05' },
      { name: 'Mei Xin', email: 'meixin.chan@gmail.com', planId: 1, reg: '2025-08-03', status: 'Active', lastLogin: '2026-11-04' },
      { name: 'Amirul Mukminin', email: 'amirul.m@gmail.com', planId: 2, reg: '2026-03-14', status: 'Active', lastLogin: '2026-10-29' },
      { name: 'Clara Ng', email: 'clara.ng@gmail.com', planId: 2, reg: '2026-05-08', status: 'Active', lastLogin: '2026-10-27' },
      { name: 'Danish Irfan', email: 'danish.irfan@yahoo.com', planId: 1, reg: '2026-06-19', status: 'Active', lastLogin: '2026-10-24' },
      { name: 'Puteri Balqis', email: 'puteri.b@gmail.com', planId: 3, reg: '2026-07-11', status: 'Active', lastLogin: '2026-10-22' },
      { name: 'Terrence Yong', email: 'terrence.y@gmail.com', planId: 3, reg: '2025-09-20', status: 'At Risk', lastLogin: '2026-09-14' },
      { name: 'Shafinaz Alias', email: 'shafinaz.a@outlook.com', planId: 2, reg: '2025-11-03', status: 'At Risk', lastLogin: '2026-09-09' },
      { name: 'Kavitha Devi', email: 'kavitha.devi@gmail.com', planId: 3, reg: '2026-01-10', status: 'At Risk', lastLogin: '2026-08-25' },
      { name: 'Firdaus Halim', email: 'firdaus.h@gmail.com', planId: 2, reg: '2026-02-27', status: 'At Risk', lastLogin: '2026-08-20' },
      { name: 'Joey Ho', email: 'joey.ho@yahoo.com', planId: 1, reg: '2026-04-15', status: 'At Risk', lastLogin: '2026-09-01' },
      { name: 'Zulaikha Nor', email: 'zulaikha@gmail.com', planId: 3, reg: '2026-04-29', status: 'At Risk', lastLogin: '2026-08-18' },
      { name: 'Kelvin Loo', email: 'kelvin.loo@gmail.com', planId: 2, reg: '2026-06-05', status: 'At Risk', lastLogin: '2026-09-04' },
      { name: 'Sabrina Mansor', email: 'sabrina.m@gmail.com', planId: 1, reg: '2026-07-22', status: 'At Risk', lastLogin: '2026-09-10' },
      { name: 'Azri Johari', email: 'azri.j@gmail.com', planId: 2, reg: '2026-10-08', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Yuki Tanaka', email: 'yuki.tanaka@gmail.com', planId: 3, reg: '2026-10-19', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Nabilah Yusof', email: 'nabilah.y@gmail.com', planId: 1, reg: '2026-10-29', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Raymond Foo', email: 'raymond.foo@yahoo.com', planId: 2, reg: '2025-07-14', status: 'Cancelled', lastLogin: '2026-06-30' },
      { name: 'Farah Nadia', email: 'farah.nadia@gmail.com', planId: 1, reg: '2025-12-18', status: 'Cancelled', lastLogin: '2026-07-21' },
      { name: 'Hakim Razak', email: 'hakim.razak@outlook.com', planId: 3, reg: '2026-01-28', status: 'Cancelled', lastLogin: '2026-07-15' }
    ]
  },
  {
    dbName: 'subscription_db4',
    companyLabel: 'MediCare Sync (Client 4)',
    idPrefix: 'MC',
    plans: [
      { id: 1, name: 'Solo Clinic', price: 79.00, cycle: 'Monthly', desc: 'Single-doctor EHR, appointment queue & billing' },
      { id: 2, name: 'Practice Pro', price: 149.00, cycle: 'Monthly', desc: 'Multi-practitioner clinic workflow & lab sync' },
      { id: 3, name: 'Hospital Network', price: 299.00, cycle: 'Monthly', desc: 'Enterprise multi-branch EMR, HL7 & compliance audit' }
    ],
    customers: [
      { name: 'Dr. Haris Iskandar', email: 'haris@klcentralclinic.my', planId: 3, reg: '2024-08-05', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Dr. Elaine Cheong', email: 'elaine@sunwayhealth.my', planId: 3, reg: '2024-10-18', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Dr. Aravind Raj', email: 'aravind@metrospecialist.sg', planId: 3, reg: '2024-12-09', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Dr. Nur Ainina', email: 'ainina@polikliniksejahtera.my', planId: 2, reg: '2025-01-24', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Dr. Desmond Low', email: 'desmond@pacificdental.my', planId: 2, reg: '2025-03-11', status: 'Active', lastLogin: '2026-11-07' },
      { name: 'Dr. Faridah Omar', email: 'faridah@familycare.my', planId: 3, reg: '2025-04-29', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Dr. Kenneth Kwan', email: 'kenneth@kwanortho.sg', planId: 2, reg: '2025-06-16', status: 'Active', lastLogin: '2026-11-06' },
      { name: 'Dr. Shalini Nair', email: 'shalini@nairwomenclinic.my', planId: 2, reg: '2025-07-22', status: 'Active', lastLogin: '2026-11-05' },
      { name: 'Dr. Azman Latif', email: 'azman@putramedical.my', planId: 1, reg: '2025-08-30', status: 'Active', lastLogin: '2026-11-04' },
      { name: 'Dr. Vivian Goh', email: 'vivian@gohpediatrics.my', planId: 2, reg: '2025-10-14', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Dr. Syahrul Nizam', email: 'syahrul@nizamclinic.my', planId: 1, reg: '2026-04-10', status: 'Active', lastLogin: '2026-10-29' },
      { name: 'Dr. Michelle Phua', email: 'michelle@brightsmile.sg', planId: 2, reg: '2026-06-01', status: 'Active', lastLogin: '2026-10-26' },
      { name: 'Dr. Roslan Hamid', email: 'roslan@penangcare.my', planId: 1, reg: '2025-11-19', status: 'At Risk', lastLogin: '2026-09-10' },
      { name: 'Dr. Adrian Tay', email: 'adrian@tayclinic.my', planId: 2, reg: '2026-02-05', status: 'At Risk', lastLogin: '2026-08-28' },
      { name: 'Dr. Yasmin Salleh', email: 'yasmin@harmonihealth.my', planId: 1, reg: '2026-10-12', status: 'Active', lastLogin: '2026-11-09' }
    ]
  },
  {
    dbName: 'subscription_db5',
    companyLabel: 'RetailFlow POS (Client 5)',
    idPrefix: 'RF',
    plans: [
      { id: 1, name: 'Micro Shop', price: 15.00, cycle: 'Monthly', desc: 'Single outlet POS, receipt printing & daily sales' },
      { id: 2, name: 'Growth Store', price: 35.00, cycle: 'Monthly', desc: 'Inventory alerts, loyalty points & e-invoice sync' },
      { id: 3, name: 'Omnichannel Plus', price: 85.00, cycle: 'Monthly', desc: 'Multi-outlet inventory & marketplace order sync' },
      { id: 4, name: 'Flagship Suite', price: 160.00, cycle: 'Monthly', desc: 'Unlimited warehouses, ERP webhooks & dedicated CSM' }
    ],
    customers: [
      { name: 'Kopi & Co Roasters', email: 'ops@kopico.my', planId: 3, reg: '2025-02-14', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Urban Threads Boutique', email: 'finance@urbanthreads.my', planId: 4, reg: '2025-03-28', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Bintang Grocer', email: 'admin@bintanggrocers.my', planId: 4, reg: '2025-05-09', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Teh Tarik Express', email: 'hello@tehtarikexpress.my', planId: 2, reg: '2025-07-17', status: 'Active', lastLogin: '2026-11-07' },
      { name: 'GadgetWorld MY', email: 'sales@gadgetworld.my', planId: 3, reg: '2025-09-02', status: 'Active', lastLogin: '2026-11-06' },
      { name: 'Seri Batik Atelier', email: 'owner@seribatik.my', planId: 2, reg: '2026-03-22', status: 'Active', lastLogin: '2026-10-31' },
      { name: 'FreshMart Corner', email: 'billing@freshmart.my', planId: 3, reg: '2026-05-14', status: 'Active', lastLogin: '2026-10-28' },
      { name: 'PetHaven Supply', email: 'care@pethaven.my', planId: 2, reg: '2026-07-03', status: 'Active', lastLogin: '2026-10-25' },
      { name: 'Nasi Lemak Royale', email: 'hq@nasilemakroyale.my', planId: 3, reg: '2026-09-25', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Loom Crafts Studio', email: 'studio@loomcrafts.my', planId: 1, reg: '2026-10-03', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Velvet Bakery House', email: 'orders@velvetbakery.my', planId: 2, reg: '2026-10-14', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Apex Sport Hub', email: 'store@apexsporthub.my', planId: 3, reg: '2026-10-22', status: 'Active', lastLogin: '2026-11-08' },
      { name: 'Mint Pharmacy Mart', email: 'pos@mintpharmacy.my', planId: 4, reg: '2026-10-28', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Sinar Books & Cafe', email: 'team@sinarbooks.my', planId: 1, reg: '2026-11-01', status: 'Active', lastLogin: '2026-11-09' },
      { name: 'Aura Skincare Bar', email: 'hello@auraskincare.my', planId: 2, reg: '2025-11-18', status: 'At Risk', lastLogin: '2026-09-08' },
      { name: 'Dapur Nusantara', email: 'dapur@nusantaragroup.my', planId: 3, reg: '2026-01-09', status: 'At Risk', lastLogin: '2026-08-29' },
      { name: 'Pixel Print Shop', email: 'print@pixelshop.my', planId: 1, reg: '2026-04-04', status: 'At Risk', lastLogin: '2026-09-11' },
      { name: 'Raya Florist & Gifts', email: 'orders@rayaflorist.my', planId: 2, reg: '2026-06-12', status: 'At Risk', lastLogin: '2026-09-02' },
      { name: 'Classic Tailor Shop', email: 'info@classictailor.my', planId: 1, reg: '2025-08-20', status: 'Cancelled', lastLogin: '2026-06-18' },
      { name: 'Metro Phone Repair', email: 'repairs@metrophone.my', planId: 2, reg: '2026-02-11', status: 'Cancelled', lastLogin: '2026-07-24' }
    ]
  }
];

const PAYMENT_MONTHS = ['2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'];

function sqlEscape(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function generateSqlForCompanies() {
  let sql = '-- RETAINLY Multi-Client MySQL Sample Databases (Clients 2 to 5)\n';
  sql += '-- Matches schema of subscription_db (Client 1)\n\n';

  for (const company of COMPANIES) {
    sql += `-- ======================================================\n`;
    sql += `-- ${company.companyLabel}: ${company.dbName}\n`;
    sql += `-- ======================================================\n`;
    sql += `CREATE DATABASE IF NOT EXISTS \`${company.dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n`;
    sql += `USE \`${company.dbName}\`;\n\n`;

    sql += `DROP TABLE IF EXISTS \`client_payments\`;\n`;
    sql += `DROP TABLE IF EXISTS \`client_subscriptions\`;\n`;
    sql += `DROP TABLE IF EXISTS \`client_customers\`;\n`;
    sql += `DROP TABLE IF EXISTS \`client_plans\`;\n\n`;

    sql += `CREATE TABLE \`client_plans\` (\n` +
      `  \`plan_id\` INT PRIMARY KEY AUTO_INCREMENT,\n` +
      `  \`plan_name\` VARCHAR(100) NOT NULL UNIQUE,\n` +
      `  \`monthly_price\` DECIMAL(10,2) NOT NULL,\n` +
      `  \`billing_cycle\` VARCHAR(50) NOT NULL DEFAULT 'Monthly',\n` +
      `  \`description\` TEXT,\n` +
      `  \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP\n` +
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

    sql += `CREATE TABLE \`client_customers\` (\n` +
      `  \`customer_id\` VARCHAR(50) PRIMARY KEY,\n` +
      `  \`customer_name\` VARCHAR(150) NOT NULL,\n` +
      `  \`email\` VARCHAR(150) UNIQUE NOT NULL,\n` +
      `  \`registration_date\` DATE NOT NULL,\n` +
      `  \`status\` VARCHAR(50) NOT NULL DEFAULT 'Active',\n` +
      `  \`last_login\` DATE,\n` +
      `  \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP\n` +
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

    sql += `CREATE TABLE \`client_subscriptions\` (\n` +
      `  \`subscription_id\` VARCHAR(50) PRIMARY KEY,\n` +
      `  \`customer_id\` VARCHAR(50) NOT NULL,\n` +
      `  \`plan_id\` INT NOT NULL,\n` +
      `  \`plan_name\` VARCHAR(100) NOT NULL,\n` +
      `  \`start_date\` DATE NOT NULL,\n` +
      `  \`end_date\` DATE NULL,\n` +
      `  \`status\` VARCHAR(50) NOT NULL DEFAULT 'Active',\n` +
      `  \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n` +
      `  FOREIGN KEY (\`customer_id\`) REFERENCES \`client_customers\`(\`customer_id\`) ON DELETE CASCADE,\n` +
      `  FOREIGN KEY (\`plan_id\`) REFERENCES \`client_plans\`(\`plan_id\`)\n` +
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

    sql += `CREATE TABLE \`client_payments\` (\n` +
      `  \`payment_id\` VARCHAR(50) PRIMARY KEY,\n` +
      `  \`customer_id\` VARCHAR(50) NOT NULL,\n` +
      `  \`subscription_id\` VARCHAR(50) NOT NULL,\n` +
      `  \`payment_date\` DATE NOT NULL,\n` +
      `  \`amount\` DECIMAL(10,2) NOT NULL,\n` +
      `  \`payment_status\` VARCHAR(50) NOT NULL DEFAULT 'Paid',\n` +
      `  \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n` +
      `  FOREIGN KEY (\`customer_id\`) REFERENCES \`client_customers\`(\`customer_id\`) ON DELETE CASCADE\n` +
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

    for (const p of company.plans) {
      sql += `INSERT INTO \`client_plans\` (\`plan_id\`, \`plan_name\`, \`monthly_price\`, \`billing_cycle\`, \`description\`) VALUES (${p.id}, ${sqlEscape(p.name)}, ${p.price.toFixed(2)}, ${sqlEscape(p.cycle)}, ${sqlEscape(p.desc)});\n`;
    }
    sql += '\n';

    let payCounter = 1;
    company.customers.forEach((c, idx) => {
      const custId = `${company.idPrefix}${String(idx + 1).padStart(3, '0')}`;
      const subId = `SUB_${company.idPrefix}${String(idx + 1).padStart(3, '0')}`;
      const plan = company.plans.find(p => p.id === c.planId);
      const endDate = c.status === 'Cancelled' ? sqlEscape(c.lastLogin) : 'NULL';
      const subStatus = c.status === 'Cancelled' ? 'Cancelled' : 'Active';

      sql += `INSERT INTO \`client_customers\` (\`customer_id\`, \`customer_name\`, \`email\`, \`registration_date\`, \`status\`, \`last_login\`) VALUES (${sqlEscape(custId)}, ${sqlEscape(c.name)}, ${sqlEscape(c.email)}, ${sqlEscape(c.reg)}, ${sqlEscape(c.status)}, ${sqlEscape(c.lastLogin)});\n`;
      sql += `INSERT INTO \`client_subscriptions\` (\`subscription_id\`, \`customer_id\`, \`plan_id\`, \`plan_name\`, \`start_date\`, \`end_date\`, \`status\`) VALUES (${sqlEscape(subId)}, ${sqlEscape(custId)}, ${plan.id}, ${sqlEscape(plan.name)}, ${sqlEscape(c.reg)}, ${endDate}, ${sqlEscape(subStatus)});\n`;

      const regMonth = c.reg.slice(0, 7);
      const relevantMonths = PAYMENT_MONTHS.filter(m => m.slice(0, 7) >= regMonth);
      const billingMonths = relevantMonths.length > 0 ? relevantMonths : ['2026-11-01'];

      billingMonths.forEach((pDate, mIdx) => {
        if (c.status === 'Cancelled' && pDate.slice(0, 7) > c.lastLogin.slice(0, 7)) return;
        const payId = `PAY_${company.idPrefix}${String(payCounter++).padStart(4, '0')}`;
        const isLast = mIdx === billingMonths.length - 1;
        const pStatus = (c.status === 'At Risk' && isLast) || (c.status === 'Cancelled' && isLast) ? 'Failed' : 'Paid';
        sql += `INSERT INTO \`client_payments\` (\`payment_id\`, \`customer_id\`, \`subscription_id\`, \`payment_date\`, \`amount\`, \`payment_status\`) VALUES (${sqlEscape(payId)}, ${sqlEscape(custId)}, ${sqlEscape(subId)}, ${sqlEscape(pDate)}, ${plan.price.toFixed(2)}, ${sqlEscape(pStatus)});\n`;
      });
    });

    sql += '\n';
  }

  return sql;
}

async function main() {
  const sqlContent = generateSqlForCompanies();
  const outPath = path.resolve(__dirname, 'sample_client_databases.sql');
  fs.writeFileSync(outPath, sqlContent, 'utf8');
  console.log(`Generated SQL dump file: ${outPath}`);

  const cfg = getMysqlCredentials();
  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    multipleStatements: true
  });

  try {
    await conn.query(sqlContent);
    for (const company of COMPANIES) {
      const [[custCount]] = await conn.query(`SELECT COUNT(*) AS c FROM \`${company.dbName}\`.\`client_customers\``);
      const [[planCount]] = await conn.query(`SELECT COUNT(*) AS c FROM \`${company.dbName}\`.\`client_plans\``);
      const [[payCount]] = await conn.query(`SELECT COUNT(*) AS c FROM \`${company.dbName}\`.\`client_payments\``);
      console.log(`Seeded ${company.dbName} (${company.companyLabel}): ${custCount.c} customers, ${planCount.c} plans, ${payCount.c} payments`);
    }
  } finally {
    await conn.end();
  }
}

main().catch(err => {
  console.error('Failed to seed client MySQL databases:', err.message);
  process.exit(1);
});
