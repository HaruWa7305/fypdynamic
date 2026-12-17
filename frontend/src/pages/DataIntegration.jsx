import React, { useState, useEffect, useRef } from 'react';
import { 
  Database, 
  FileSpreadsheet, 
  Check, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  ArrowLeft, 
  UploadCloud, 
  FileText, 
  RefreshCw, 
  Eye, 
  EyeOff, 
  Edit2, 
  Trash2,
  Zap,
  CheckCircle,
  Download,
  X
} from 'lucide-react';

// Simple RFC-4180 aware CSV parser for client-side preview & ingestion
function parseCsvText(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim() !== '');
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseLine(lines[i]);
    if (vals.every(v => v === '')) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] !== undefined ? vals[idx] : '';
    });
    rows.push(obj);
  }
  return { headers, rows };
}

export default function DataIntegration({ onDataSynced, onNavigateTo }) {
  const [activeWorkflow, setActiveWorkflow] = useState('sql');

  // Active System Source Banner
  const [activeSourceInfo, setActiveSourceInfo] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [syncingDirect, setSyncingDirect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);

  // ==========================================
  // WORKFLOW A: CLIENT MYSQL CONNECTION (4 STEPS)
  // ==========================================
  const [sqlStep, setSqlStep] = useState(1);
  const [sqlTesting, setSqlTesting] = useState(false);
  const [sqlTestToast, setSqlTestToast] = useState(null);
  const [sqlShowPassword, setSqlShowPassword] = useState(false);
  const [sqlConnecting, setSqlConnecting] = useState(false);
  const [sqlSyncComplete, setSqlSyncComplete] = useState(null);

  const [sqlConfig, setSqlConfig] = useState({
    host: 'localhost',
    port: '3306',
    dbName: '',
    username: 'root',
    password: '',
    ssl: false
  });

  // Dynamically discovered tables & columns from the client's MySQL DB
  const [discoveredTables, setDiscoveredTables] = useState([]);
  const [selectedTableNames, setSelectedTableNames] = useState([]);
  const [availableColumns, setAvailableColumns] = useState([]);
  const [suggestedMeta, setSuggestedMeta] = useState({});

  const [sqlMappings, setSqlMappings] = useState({
    customerId: '',
    customerName: '',
    email: '',
    planName: '',
    monthlyAmount: '',
    startDate: '',
    status: '',
    lastActiveDate: '',
    usageFrequency: '',
    paymentStatus: ''
  });

  const [sqlSyncSettings, setSqlSyncSettings] = useState({
    syncFrequency: 'Real-Time (Every 30 Seconds)',
    syncTime: '12:00 AM',
    importMode: 'Full Refresh (Replace & Sync)'
  });

  // ==========================================
  // WORKFLOW B: CSV / EXCEL FILE UPLOAD (3 STEPS)
  // ==========================================
  const [csvStep, setCsvStep] = useState(1);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [csvRows, setCsvRows] = useState([]);
  const [csvSyncing, setCsvSyncing] = useState(false);
  const [csvSyncComplete, setCsvSyncComplete] = useState(null);
  const [editingRowIdx, setEditingRowIdx] = useState(null);
  const [editingRowObj, setEditingRowObj] = useState(null);

  const [csvMappings, setCsvMappings] = useState({
    customerId: '',
    customerName: '',
    email: '',
    planName: '',
    monthlyAmount: '',
    startDate: '',
    status: '',
    lastActiveDate: ''
  });

  const [csvSyncSettings, setCsvSyncSettings] = useState({
    importMode: 'Full overwrite'
  });

  const fileInputRef = useRef(null);

  // Load current active connected database status
  const loadActiveSource = async () => {
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/active-source', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveSourceInfo(data.activeSource || null);
        setDbStats(data.dbStats || null);
        if (data.activeSource && data.activeSource.source_type === 'MySQL' && !sqlConfig.dbName) {
          setSqlConfig(prev => ({
            ...prev,
            host: data.activeSource.host || 'localhost',
            port: String(data.activeSource.port || '3306'),
            dbName: data.activeSource.database_name || '',
            username: data.activeSource.username || 'root',
            ssl: !!data.activeSource.ssl
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load active source:', err);
    }
  };

  useEffect(() => {
    loadActiveSource();
  }, []);

  // Manual Sync Now for currently active MySQL database
  const handleSyncNow = async () => {
    setSyncingDirect(true);
    setSyncNotice(null);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/sync-now', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sync failed');

      setSyncNotice({ type: 'success', text: data.message });
      loadActiveSource();
      if (onDataSynced) onDataSynced();
    } catch (err) {
      setSyncNotice({ type: 'error', text: err.message });
    } finally {
      setSyncingDirect(false);
    }
  };

  // Disconnect currently active client database / data source
  const handleDisconnect = async () => {
    setDisconnecting(true);
    setSyncNotice(null);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/disconnect', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to disconnect database');

      setActiveSourceInfo(null);
      setSqlSyncComplete(null);
      setCsvSyncComplete(null);
      setSqlTestToast(null);
      setSqlStep(1);
      setDiscoveredTables([]);
      setSelectedTableNames([]);
      setAvailableColumns([]);
      setSqlConfig(prev => ({ ...prev, dbName: '' }));
      setSyncNotice({ type: 'success', text: data.message });
      await loadActiveSource();
      if (onDataSynced) onDataSynced();
    } catch (err) {
      setSyncNotice({ type: 'error', text: err.message });
    } finally {
      setDisconnecting(false);
    }
  };

  // ==========================================
  // HANDLERS: WORKFLOW A (REAL MYSQL)
  // ==========================================
  const handleTestConnection = async (advanceToStep2 = false) => {
    if (!sqlConfig.host || !sqlConfig.dbName || !sqlConfig.username) {
      setSqlTestToast({
        type: 'error',
        message: 'Please enter Host, Database Name, and Username.'
      });
      return false;
    }

    setSqlTesting(true);
    setSqlTestToast(null);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sqlConfig)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Connection failed');

      setDiscoveredTables(data.tables || []);
      const defaultSelected = (data.tables || []).filter(t => t.selectedByDefault).map(t => t.name);
      setSelectedTableNames(defaultSelected.length > 0 ? defaultSelected : (data.tables || []).map(t => t.name));
      setAvailableColumns(data.availableColumns || []);
      setSuggestedMeta(data.suggestedMappings || {});

      const m = data.suggestedMappings || {};
      setSqlMappings({
        customerId: m.customerId?.col || '',
        customerName: m.customerName?.col || '',
        email: m.email?.col || '',
        planName: m.planName?.col || '',
        monthlyAmount: m.monthlyAmount?.col || '',
        startDate: m.startDate?.col || '',
        status: m.status?.col || '',
        lastActiveDate: m.lastActiveDate?.col || '',
        usageFrequency: m.usageFrequency?.col || '',
        paymentStatus: m.paymentStatus?.col || ''
      });

      setSqlTestToast({
        type: 'success',
        message: data.message,
        latency: data.latency,
        version: data.serverVersion
      });

      if (advanceToStep2) {
        setSqlStep(2);
      }
      return true;
    } catch (err) {
      setSqlTestToast({
        type: 'error',
        message: err.message
      });
      return false;
    } finally {
      setSqlTesting(false);
    }
  };

  const handleToggleTable = (tableName) => {
    setSelectedTableNames(prev =>
      prev.includes(tableName)
        ? prev.filter(t => t !== tableName)
        : [...prev, tableName]
    );
  };

  const handleToggleAllTables = () => {
    if (selectedTableNames.length === discoveredTables.length) {
      setSelectedTableNames([]);
    } else {
      setSelectedTableNames(discoveredTables.map(t => t.name));
    }
  };

  // Columns filtered by currently selected tables
  const selectableColumns = availableColumns.filter(c => selectedTableNames.includes(c.table));

  const handleFinishSqlConnect = async () => {
    setSqlConnecting(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...sqlConfig,
          selectedTables: selectedTableNames,
          columnMappings: sqlMappings,
          syncFrequency: sqlSyncSettings.syncFrequency,
          syncTime: sqlSyncSettings.syncTime,
          importMode: sqlSyncSettings.importMode
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to connect and sync database');

      setSqlSyncComplete(data);
      loadActiveSource();
      if (onDataSynced) onDataSynced();
    } catch (err) {
      alert(`Connection Error: ${err.message}`);
    } finally {
      setSqlConnecting(false);
    }
  };

  // ==========================================
  // HANDLERS: WORKFLOW B (REAL CSV UPLOAD)
  // ==========================================
  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const { headers, rows } = parseCsvText(text);
      if (headers.length === 0 || rows.length === 0) {
        alert('The selected CSV file is empty or invalid. Please select a CSV file with headers and rows.');
        return;
      }

      setUploadedFile({
        name: file.name,
        size: file.size < 1024 * 1024 ? `${(file.size / 1024).toFixed(1)} KB` : `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        uploadedAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' }),
        rows: rows.length.toLocaleString(),
        cols: headers.length
      });

      setCsvHeaders(headers);
      setCsvRows(rows);

      // Auto-match CSV headers
      const findHeader = (regexList) => {
        for (const r of regexList) {
          const hit = headers.find(h => r.test(h.toLowerCase().trim()));
          if (hit) return hit;
        }
        return '';
      };

      setCsvMappings({
        customerId: findHeader([/^customer_?id$/, /^id$/, /^cust_?id$/]),
        customerName: findHeader([/^customer_?name$/, /^name$/, /^full_?name$/]),
        email: findHeader([/^email/, /mail/]),
        planName: findHeader([/^plan/, /tier/, /package/]),
        monthlyAmount: findHeader([/^amount/, /monthly_?price/, /price/, /cost/]),
        startDate: findHeader([/^start_?date/, /registration/, /created/]),
        status: findHeader([/^status/, /state/]),
        lastActiveDate: findHeader([/^last_?login/, /usage_?date/, /last_?active/])
      });
    };
    reader.readAsText(file);
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setCsvHeaders([]);
    setCsvRows([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'customer_id,customer_name,email,plan_name,amount,start_date,status,last_login',
      'CUST101,Sarah Ahmad,sarah.ahmad@company.com,Premium,99.90,2025-02-10,Active,2026-11-08',
      'CUST102,Daniel Tan,daniel.tan@startup.io,Standard,59.80,2025-07-15,Active,2026-11-05',
      'CUST103,Priya Nair,priya.nair@retail.my,Basic,29.60,2026-01-20,At Risk,2026-10-12'
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'retainly_sample_customers.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFinishCsvSync = async () => {
    if (csvRows.length === 0) {
      alert('Please upload a CSV file with customer rows first.');
      return;
    }
    setCsvSyncing(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/integrations/upload-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filename: uploadedFile?.name,
          rows: csvRows,
          columnMappings: csvMappings,
          syncSettings: csvSyncSettings
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'CSV ingestion failed');

      setCsvSyncComplete(data);
      loadActiveSource();
      if (onDataSynced) onDataSynced();
    } catch (err) {
      alert(err.message);
    } finally {
      setCsvSyncing(false);
    }
  };

  const renderConfidence = (mappedCol, fieldConfidence) => {
    if (!mappedCol) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
          Optional
        </span>
      );
    }
    const num = fieldConfidence || 90;
    if (num >= 90) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
          {num}%
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
        {num}%
      </span>
    );
  };

  const getSampleForColumn = (colValue) => {
    const found = availableColumns.find(c => c.value === colValue);
    return found?.sample || '—';
  };

  const sqlMappingFields = [
    { key: 'customerId', label: 'Customer ID', required: true },
    { key: 'customerName', label: 'Customer Name' },
    { key: 'email', label: 'Email' },
    { key: 'planName', label: 'Subscription Plan' },
    { key: 'monthlyAmount', label: 'Monthly Amount' },
    { key: 'startDate', label: 'Subscription Start Date' },
    { key: 'status', label: 'Subscription Status' },
    { key: 'lastActiveDate', label: 'Last Active / Login Date' },
    { key: 'usageFrequency', label: 'Usage Frequency' },
    { key: 'paymentStatus', label: 'Payment Status' }
  ];

  const csvMappingFields = [
    { key: 'customerId', label: 'Customer ID' },
    { key: 'customerName', label: 'Customer Name' },
    { key: 'email', label: 'Email' },
    { key: 'planName', label: 'Subscription Plan' },
    { key: 'monthlyAmount', label: 'Monthly Amount' },
    { key: 'startDate', label: 'Start Date' },
    { key: 'status', label: 'Status' },
    { key: 'lastActiveDate', label: 'Last Active Date' }
  ];

  return (
    <div className="space-y-6">
      
      {/* ======================================================== */}
      {/* ACTIVE CONNECTED SOURCE STATUS BANNER                    */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 flex-shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2.5 flex-wrap">
              <h2 className="text-base font-bold text-slate-900">
                {activeSourceInfo ? activeSourceInfo.source_name : 'No Client Database Connected'}
              </h2>
              {activeSourceInfo ? (
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 ${
                  activeSourceInfo.status === 'Connected'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${activeSourceInfo.status === 'Connected' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                  {activeSourceInfo.source_type === 'MySQL'
                    ? `${activeSourceInfo.status} • ${activeSourceInfo.sync_frequency}`
                    : 'CSV Imported'}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 bg-slate-100 text-slate-600 border border-slate-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                  Disconnected
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {dbStats && (dbStats.customers > 0 || activeSourceInfo)
                ? `${dbStats.customers} Customers • ${dbStats.plans} Plans • ${dbStats.payments} Payments currently loaded across system`
                : 'Connect a client MySQL database or upload a CSV file below to populate the system'}
              {activeSourceInfo?.last_sync_at && (
                <span className="ml-2 text-slate-400">• Last synced: {String(activeSourceInfo.last_sync_at).slice(0, 19)} (GMT+8)</span>
              )}
            </p>
          </div>
        </div>

        {(activeSourceInfo || (dbStats && dbStats.customers > 0)) && (
          <div className="flex items-center space-x-2 self-start md:self-auto">
            {activeSourceInfo?.source_type === 'MySQL' && (
              <button
                onClick={handleSyncNow}
                disabled={syncingDirect || disconnecting}
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm hover:brightness-110 transition flex items-center space-x-2 disabled:opacity-50"
                style={{ backgroundColor: '#2541B2' }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingDirect ? 'animate-spin' : ''}`} />
                <span>{syncingDirect ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            )}
            <button
              onClick={handleDisconnect}
              disabled={disconnecting || syncingDirect}
              className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold transition flex items-center space-x-1.5 disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              <span>{disconnecting ? 'Disconnecting...' : 'Disconnect'}</span>
            </button>
          </div>
        )}
      </div>

      {syncNotice && (
        <div className={`p-4 rounded-xl text-xs font-medium flex items-center space-x-2 ${
          syncNotice.type === 'success'
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {syncNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{syncNotice.text}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* INTEGRATION METHOD SWITCHER                              */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Connect Your Data Source</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connect a live client MySQL database for real-time synchronization or import a CSV spreadsheet
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => {
                setActiveWorkflow('sql');
                setSqlSyncComplete(null);
              }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeWorkflow === 'sql'
                  ? 'bg-white text-blue-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="w-4 h-4 text-blue-600" />
              <span>MySQL Database</span>
            </button>

            <button
              onClick={() => {
                setActiveWorkflow('csv');
                setCsvSyncComplete(null);
              }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeWorkflow === 'csv'
                  ? 'bg-white text-blue-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>CSV File Upload</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div 
            onClick={() => { setActiveWorkflow('sql'); setSqlSyncComplete(null); }}
            className={`p-4 rounded-xl border cursor-pointer transition flex items-start space-x-3.5 ${
              activeWorkflow === 'sql'
                ? 'bg-blue-50/50 border-blue-400 ring-2 ring-blue-500/20'
                : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`p-2.5 rounded-lg ${activeWorkflow === 'sql' ? 'bg-[#2541B2] text-white' : 'bg-slate-200 text-slate-700'}`}>
              <Database className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">Connect Client MySQL Database</span>
                {activeWorkflow === 'sql' && (
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">Selected</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Directly connect to your client&apos;s MySQL database. Connecting a new database automatically refreshes all dashboards, segments, and recommendations.
              </p>
            </div>
          </div>

          <div 
            onClick={() => { setActiveWorkflow('csv'); setCsvSyncComplete(null); }}
            className={`p-4 rounded-xl border cursor-pointer transition flex items-start space-x-3.5 ${
              activeWorkflow === 'csv'
                ? 'bg-emerald-50/50 border-emerald-400 ring-2 ring-emerald-500/20'
                : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`p-2.5 rounded-lg ${activeWorkflow === 'csv' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">Upload CSV Spreadsheet</span>
                {activeWorkflow === 'csv' && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Selected</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Upload a CSV file of your customer records, verify columns, and import across the entire system.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* WORKFLOW A: REAL MYSQL DATABASE (4-Step Vertical Stepper)*/}
      {/* ======================================================== */}
      {activeWorkflow === 'sql' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          
          {sqlSyncComplete ? (
            <div className="p-8 text-center max-w-2xl mx-auto space-y-5 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle className="w-9 h-9" />
              </div>
              <h3 className="text-2xl font-black text-slate-900">MySQL Database Connected!</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {sqlSyncComplete.message}
              </p>

              <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Customers Synced</span>
                  <strong className="text-base text-slate-900 font-bold">{sqlSyncComplete.syncResult?.processedCount || 0}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Plans Imported</span>
                  <strong className="text-base text-slate-900 font-bold">{sqlSyncComplete.syncResult?.plansCount || 0}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Sync Time</span>
                  <strong className="text-emerald-600 font-bold">{sqlSyncComplete.latencyMs || 0} ms</strong>
                </div>
              </div>

              <div className="pt-4 flex justify-center space-x-3">
                <button
                  onClick={() => {
                    setSqlSyncComplete(null);
                    setSqlStep(1);
                  }}
                  className="px-5 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Connect Another Database
                </button>
                <button
                  onClick={() => onNavigateTo && onNavigateTo('dashboard')}
                  className="px-5 py-2.5 rounded-lg text-xs font-semibold text-white shadow-md transition"
                  style={{ backgroundColor: '#2541B2' }}
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT COLUMN: 4-Step Vertical Stepper */}
              <div className="lg:col-span-4 bg-slate-50/70 p-6 rounded-2xl border border-slate-200/80">
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    MySQL Setup Steps
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Connect your client MySQL database</p>
                </div>

                <div className="space-y-6 relative">
                  <div className="absolute left-[17px] top-4 bottom-4 w-0.5 bg-slate-200 -z-0" />

                  {[
                    { num: 1, title: 'Connection Details', desc: 'Host, database & MySQL credentials' },
                    { num: 2, title: 'Select Tables', desc: 'Choose tables from your DB' },
                    { num: 3, title: 'Column Mapping', desc: 'Match your MySQL columns' },
                    { num: 4, title: 'Sync Settings', desc: 'Schedule & refresh system' }
                  ].map(step => (
                    <div 
                      key={step.num}
                      onClick={() => {
                        if (step.num === 1 || discoveredTables.length > 0) setSqlStep(step.num);
                      }}
                      className={`flex items-start space-x-3.5 relative z-10 cursor-pointer ${
                        sqlStep === step.num ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm transition-all ${
                        sqlStep === step.num
                          ? 'bg-[#2541B2] text-white ring-4 ring-blue-100'
                          : sqlStep > step.num
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border-2 border-slate-300 text-slate-600'
                      }`}>
                        {sqlStep > step.num ? <Check className="w-4 h-4" /> : step.num}
                      </div>
                      <div>
                        <div className={`text-xs font-bold ${sqlStep === step.num ? 'text-[#2541B2]' : 'text-slate-800'}`}>
                          {step.title}
                        </div>
                        <div className="text-[11px] text-slate-500">{step.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT COLUMN: Step Content */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* STEP 1: CONNECTION DETAILS */}
                {sqlStep === 1 && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">MySQL Connection Details</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Enter your client&apos;s MySQL server credentials to connect</p>
                    </div>

                    {sqlTestToast && (
                      <div className={`p-4 rounded-xl flex items-start space-x-3 text-xs transition ${
                        sqlTestToast.type === 'success'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border border-rose-200 text-rose-800'
                      }`}>
                        {sqlTestToast.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <strong className="block font-bold">{sqlTestToast.message}</strong>
                          {sqlTestToast.latency && (
                            <span className="text-[11px] text-emerald-700 block mt-0.5">
                              Response Time: {sqlTestToast.latency} &bull; {sqlTestToast.version}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Database Engine
                        </label>
                        <input
                          type="text"
                          value="MySQL"
                          disabled
                          className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Host
                        </label>
                        <input
                          type="text"
                          value={sqlConfig.host}
                          onChange={(e) => setSqlConfig({ ...sqlConfig, host: e.target.value })}
                          placeholder="localhost or 127.0.0.1"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Port
                        </label>
                        <input
                          type="text"
                          value={sqlConfig.port}
                          onChange={(e) => setSqlConfig({ ...sqlConfig, port: e.target.value })}
                          placeholder="3306"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Database Name
                        </label>
                        <input
                          type="text"
                          value={sqlConfig.dbName}
                          onChange={(e) => setSqlConfig({ ...sqlConfig, dbName: e.target.value })}
                          placeholder="e.g. subscription_db or client_saas"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Username
                        </label>
                        <input
                          type="text"
                          value={sqlConfig.username}
                          onChange={(e) => setSqlConfig({ ...sqlConfig, username: e.target.value })}
                          placeholder="root"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={sqlShowPassword ? 'text' : 'password'}
                            value={sqlConfig.password}
                            onChange={(e) => setSqlConfig({ ...sqlConfig, password: e.target.value })}
                            placeholder="Leave blank if none"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-10 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => setSqlShowPassword(!sqlShowPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          >
                            {sqlShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sqlConfig.ssl}
                          onChange={(e) => setSqlConfig({ ...sqlConfig, ssl: e.target.checked })}
                          className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                        />
                        <span className="font-medium">Use SSL Encrypted Connection</span>
                      </label>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleTestConnection(false)}
                        disabled={sqlTesting}
                        className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition flex items-center space-x-1.5"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${sqlTesting ? 'animate-spin' : ''}`} />
                        <span>{sqlTesting ? 'Connecting...' : 'Test Connection'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTestConnection(true)}
                        disabled={sqlTesting}
                        className="px-5 py-2 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 flex items-center space-x-1.5 transition"
                        style={{ backgroundColor: '#2541B2' }}
                      >
                        <span>Next: Select Tables</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: SELECT TABLES (DYNAMIC FROM CLIENT MYSQL DB) */}
                {sqlStep === 2 && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Select Tables from &quot;{sqlConfig.dbName}&quot;</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Live tables discovered from your MySQL database</p>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleAllTables}
                        className="text-xs text-blue-600 hover:underline font-semibold"
                      >
                        Toggle All Tables
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-4 w-12 text-center">Select</th>
                            <th className="py-3 px-4">Table Name</th>
                            <th className="py-3 px-4">Description</th>
                            <th className="py-3 px-4 text-right">Rows</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {discoveredTables.length === 0 ? (
                            <tr>
                              <td colSpan="4" className="py-8 text-center text-slate-400">
                                No tables found in database. Go back and test connection.
                              </td>
                            </tr>
                          ) : (
                            discoveredTables.map((t) => (
                              <tr key={t.name} className="hover:bg-slate-50/70 transition">
                                <td className="py-3 px-4 text-center">
                                  <input
                                    type="checkbox"
                                    checked={selectedTableNames.includes(t.name)}
                                    onChange={() => handleToggleTable(t.name)}
                                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                                  />
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-slate-900">{t.name}</td>
                                <td className="py-3 px-4 text-slate-600">{t.description}</td>
                                <td className="py-3 px-4 text-right font-medium text-blue-600">
                                  {Number(t.rowCount).toLocaleString()} rows
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSqlStep(1)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition flex items-center space-x-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>

                      <button
                        type="button"
                        disabled={selectedTableNames.length === 0}
                        onClick={() => setSqlStep(3)}
                        className="px-5 py-2 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 flex items-center space-x-1.5 transition disabled:opacity-50"
                        style={{ backgroundColor: '#2541B2' }}
                      >
                        <span>Next: Column Mapping</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: COLUMN MAPPING (REAL DISCOVERED COLUMNS) */}
                {sqlStep === 3 && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Map MySQL Columns</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Match your MySQL table columns to Retainly fields</p>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-3">Retainly Field</th>
                            <th className="py-3 px-3">MySQL Column</th>
                            <th className="py-3 px-3">Match</th>
                            <th className="py-3 px-3">Sample Data</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sqlMappingFields.map((field) => {
                            const val = sqlMappings[field.key];
                            const conf = suggestedMeta[field.key]?.confidence;
                            return (
                              <tr key={field.key} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-semibold text-slate-900">
                                  {field.label}
                                  {field.required && <span className="text-rose-500 ml-1">*</span>}
                                </td>
                                <td className="py-2.5 px-3">
                                  <select 
                                    value={val} 
                                    onChange={(e) => setSqlMappings({ ...sqlMappings, [field.key]: e.target.value })}
                                    className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-mono font-medium text-slate-800 max-w-[220px]"
                                  >
                                    <option value="">-- Not Mapped --</option>
                                    {selectableColumns.map((colObj) => (
                                      <option key={colObj.value} value={colObj.value}>
                                        {colObj.label}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-2.5 px-3">{renderConfidence(val, conf)}</td>
                                <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px] max-w-[180px] truncate" title={getSampleForColumn(val)}>
                                  {val ? getSampleForColumn(val) : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSqlStep(2)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition flex items-center space-x-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSqlStep(4)}
                        className="px-5 py-2 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 flex items-center space-x-1.5 transition"
                        style={{ backgroundColor: '#2541B2' }}
                      >
                        <span>Next: Sync Settings</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: SYNC SETTINGS & CONNECT */}
                {sqlStep === 4 && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Sync Settings</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Configure how Retainly stays synchronized with &quot;{sqlConfig.dbName}&quot;</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Sync Frequency
                        </label>
                        <select
                          value={sqlSyncSettings.syncFrequency}
                          onChange={(e) => setSqlSyncSettings({ ...sqlSyncSettings, syncFrequency: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                        >
                          <option value="Real-Time (Every 30 Seconds)">Real-Time (Every 30 Seconds)</option>
                          <option value="Hourly">Hourly</option>
                          <option value="Daily">Daily</option>
                          <option value="Manual">Manual Only</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Import Mode
                        </label>
                        <select
                          value={sqlSyncSettings.importMode}
                          onChange={(e) => setSqlSyncSettings({ ...sqlSyncSettings, importMode: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                        >
                          <option value="Full Refresh (Replace & Sync)">Full Refresh (Recommended for New Database)</option>
                          <option value="Sync Updates & New Records">Append & Sync Updates Only</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-100 text-xs text-slate-700 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-blue-900 block">Ready to Connect &amp; Refresh System</span>
                        <span>
                          Importing <strong>{selectedTableNames.length} tables</strong> from <strong>{sqlConfig.dbName}</strong> ({sqlConfig.host}:{sqlConfig.port}) via <strong>{sqlSyncSettings.syncFrequency}</strong>.
                        </span>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSqlStep(3)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition flex items-center space-x-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleFinishSqlConnect}
                        disabled={sqlConnecting}
                        className="px-6 py-2.5 rounded-lg text-white text-xs font-semibold shadow-md hover:brightness-110 active:scale-95 transition flex items-center space-x-2 disabled:opacity-60"
                        style={{ backgroundColor: '#2541B2' }}
                      >
                        {sqlConnecting ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Zap className="w-4 h-4" />
                            <span>Connect &amp; Refresh System</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* WORKFLOW B: CSV FILE UPLOAD (3-Step Horizontal)          */}
      {/* ======================================================== */}
      {activeWorkflow === 'csv' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          
          {csvSyncComplete ? (
            <div className="p-8 text-center max-w-2xl mx-auto space-y-5 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle className="w-9 h-9" />
              </div>
              <h3 className="text-2xl font-black text-slate-900">CSV Import Completed!</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {csvSyncComplete.message}
              </p>

              <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Rows Imported</span>
                  <strong className="text-base text-slate-900 font-bold">{csvSyncComplete.totalRowsImported.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Plans Created</span>
                  <strong className="text-base text-slate-900 font-bold">{csvSyncComplete.plansCount || 3}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-semibold">Status</span>
                  <strong className="text-emerald-700 font-bold">Synchronized</strong>
                </div>
              </div>

              <div className="pt-4 flex justify-center space-x-3">
                <button
                  onClick={() => {
                    setCsvSyncComplete(null);
                    setCsvStep(1);
                    handleRemoveFile();
                  }}
                  className="px-5 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Upload Another File
                </button>
                <button
                  onClick={() => onNavigateTo && onNavigateTo('customers')}
                  className="px-5 py-2.5 rounded-lg text-xs font-semibold text-white shadow-md transition"
                  style={{ backgroundColor: '#2541B2' }}
                >
                  View Customers
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* TOP: 3-Step Horizontal Stepper */}
              <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { num: 1, title: '1. Upload File', desc: 'Select your CSV file' },
                    { num: 2, title: '2. Column Mapping', desc: 'Map spreadsheet headers' },
                    { num: 3, title: '3. Import Settings', desc: 'Confirm & sync system' }
                  ].map(step => (
                    <div 
                      key={step.num}
                      onClick={() => {
                        if (step.num === 1 || csvRows.length > 0) setCsvStep(step.num);
                      }}
                      className={`flex items-center space-x-3 cursor-pointer ${
                        csvStep === step.num ? 'opacity-100' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        csvStep === step.num
                          ? 'bg-[#2541B2] text-white ring-4 ring-blue-100'
                          : csvStep > step.num
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border-2 border-slate-300 text-slate-600'
                      }`}>
                        {csvStep > step.num ? <Check className="w-4 h-4" /> : step.num}
                      </div>
                      <div>
                        <div className={`text-xs font-bold ${csvStep === step.num ? 'text-[#2541B2]' : 'text-slate-900'}`}>
                          {step.title}
                        </div>
                        <div className="text-[10px] text-slate-400 hidden sm:block">{step.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CSV STEP 1: UPLOAD FILE */}
              {csvStep === 1 && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Sample CSV Template</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-6 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-blue-50/20 transition-all group flex flex-col items-center justify-center min-h-[220px]">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept=".csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">
                        Select your CSV spreadsheet
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 mb-4">
                        Supports .CSV files with header row
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 transition"
                        style={{ backgroundColor: '#2541B2' }}
                      >
                        Browse CSV File
                      </button>
                    </div>

                    <div className="lg:col-span-6">
                      {uploadedFile ? (
                        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                                <FileSpreadsheet className="w-6 h-6" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{uploadedFile.name}</h4>
                                <span className="text-xs text-slate-500">{uploadedFile.size}</span>
                              </div>
                            </div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              Ready
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                            <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Uploaded</span>
                              <strong className="text-slate-800 block truncate">{uploadedFile.uploadedAt}</strong>
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Rows</span>
                              <strong className="text-slate-800 block">{uploadedFile.rows}</strong>
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Columns</span>
                              <strong className="text-slate-800 block">{uploadedFile.cols}</strong>
                            </div>
                          </div>

                          <div className="pt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={handleRemoveFile}
                              className="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition flex items-center space-x-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove File</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-8 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500 min-h-[220px] flex items-center justify-center">
                          No CSV file selected yet. Browse a CSV file or download our sample template above.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Preview Table */}
                  {csvRows.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <h4 className="text-sm font-bold text-slate-900">
                          Data Preview (First {Math.min(7, csvRows.length)} of {csvRows.length} rows)
                        </h4>
                      </div>

                      <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                              <tr>
                                {csvHeaders.slice(0, 7).map((h) => (
                                  <th key={h} className="py-2.5 px-3">{h}</th>
                                ))}
                                <th className="py-2.5 px-3 text-right">Edit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {csvRows.slice(0, 7).map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 transition">
                                  {csvHeaders.slice(0, 7).map((h) => (
                                    <td key={h} className="py-2.5 px-3 text-slate-700 truncate max-w-[160px]">
                                      {row[h]}
                                    </td>
                                  ))}
                                  <td className="py-2.5 px-3 text-right">
                                    <button
                                      onClick={() => {
                                        setEditingRowIdx(idx);
                                        setEditingRowObj({ ...row });
                                      }}
                                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      disabled={csvRows.length === 0}
                      onClick={() => setCsvStep(2)}
                      className="px-6 py-2.5 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 flex items-center space-x-1.5 transition disabled:opacity-50"
                      style={{ backgroundColor: '#2541B2' }}
                    >
                      <span>Next: Column Mapping</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* CSV STEP 2: COLUMN MAPPING */}
              {csvStep === 2 && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Map CSV Columns</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Match your CSV column headers to Retainly fields</p>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-3">System Field</th>
                          <th className="py-3 px-3">Your CSV Column</th>
                          <th className="py-3 px-3">Sample Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {csvMappingFields.map((field) => {
                          const mapped = csvMappings[field.key];
                          const sampleVal = mapped && csvRows[0] ? csvRows[0][mapped] : '—';
                          return (
                            <tr key={field.key} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3 font-semibold text-slate-900">{field.label}</td>
                              <td className="py-2.5 px-3">
                                <select 
                                  value={mapped} 
                                  onChange={(e) => setCsvMappings({ ...csvMappings, [field.key]: e.target.value })}
                                  className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-mono font-medium text-slate-800"
                                >
                                  <option value="">-- Not Mapped --</option>
                                  {csvHeaders.map((h) => (
                                    <option key={h} value={h}>{h}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">{sampleVal}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCsvStep(1)}
                      className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCsvStep(3)}
                      className="px-5 py-2 rounded-lg text-white text-xs font-semibold shadow-sm hover:brightness-110 flex items-center space-x-1.5 transition"
                      style={{ backgroundColor: '#2541B2' }}
                    >
                      <span>Next: Import Settings</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* CSV STEP 3: IMPORT SETTINGS */}
              {csvStep === 3 && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Import Settings</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Choose how your uploaded spreadsheet should update Retainly</p>
                  </div>

                  <div className="max-w-md">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Import Mode
                    </label>
                    <select
                      value={csvSyncSettings.importMode}
                      onChange={(e) => setCsvSyncSettings({ ...csvSyncSettings, importMode: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                    >
                      <option value="Full overwrite">Full Refresh (Replace &amp; Sync All Pages)</option>
                      <option value="New records and updates only">Update &amp; Add New Records Only</option>
                    </select>
                  </div>

                  <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-100 text-xs text-slate-700">
                    <span className="font-bold text-emerald-900 block">Ready to Import</span>
                    <span>Importing <strong>{csvRows.length} customer records</strong> from <strong>{uploadedFile?.name}</strong> and recalculating segments &amp; recommendations automatically.</span>
                  </div>

                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCsvStep(2)}
                      className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFinishCsvSync}
                      disabled={csvSyncing}
                      className="px-6 py-2.5 rounded-lg text-white text-xs font-semibold shadow-md hover:brightness-110 active:scale-95 transition flex items-center space-x-2 disabled:opacity-60"
                      style={{ backgroundColor: '#2541B2' }}
                    >
                      {csvSyncing ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Import &amp; Sync System</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Row Edit Modal for CSV Preview */}
      {editingRowObj && editingRowIdx !== null && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Row #{editingRowIdx + 1}</h3>
              <button 
                onClick={() => { setEditingRowObj(null); setEditingRowIdx(null); }}
                className="text-slate-400 hover:text-slate-700 p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs max-h-80 overflow-y-auto">
              {csvHeaders.map((h) => (
                <div key={h}>
                  <label className="block font-semibold text-slate-700 mb-1">{h}</label>
                  <input
                    type="text"
                    value={editingRowObj[h] || ''}
                    onChange={(e) => setEditingRowObj({ ...editingRowObj, [h]: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => { setEditingRowObj(null); setEditingRowIdx(null); }}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated = [...csvRows];
                  updated[editingRowIdx] = editingRowObj;
                  setCsvRows(updated);
                  setEditingRowObj(null);
                  setEditingRowIdx(null);
                }}
                className="px-4 py-2 text-white rounded-lg text-xs font-semibold shadow-sm"
                style={{ backgroundColor: '#2541B2' }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
