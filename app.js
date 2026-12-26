// Default Initial Records
const defaultTransactions = [
  { id: '#TRX-9046', customer: 'Sarah Jenkins', product: 'Enterprise SaaS License', date: 'Dec 26, 2026', amount: 499, status: 'Completed', period: 'dec' },
  { id: '#TRX-9045', customer: 'Omar Al-Mansoor', product: 'Pro Analytics Suite', date: 'Dec 24, 2026', amount: 199, status: 'Completed', period: 'dec' },
  { id: '#TRX-9044', customer: 'Liam O’Connor', product: 'Team Workspace (5 Seats)', date: 'Dec 18, 2026', amount: 149, status: 'Pending', period: 'dec' },
  { id: '#TRX-9043', customer: 'Elena Rostova', product: 'Enterprise SaaS License', date: 'Nov 28, 2026', amount: 499, status: 'Completed', period: 'q4' },
  { id: '#TRX-9042', customer: 'Marcus Vance', product: 'Starter Plan Monthly', date: 'Nov 15, 2026', amount: 49, status: 'Refunded', period: 'q4' },
  { id: '#TRX-9041', customer: 'Tariq Al-Harbi', product: 'Pro Analytics Suite', date: 'Oct 12, 2026', amount: 199, status: 'Completed', period: 'q4' }
];

// Persistent State via LocalStorage
let transactions = JSON.parse(localStorage.getItem('novametrics_tx')) || [...defaultTransactions];
let currentPeriod = 'all';

function saveTransactions() {
  localStorage.setItem('novametrics_tx', JSON.stringify(transactions));
  updateAllViews();
}

function showToast(msg) {
  const t = document.getElementById('toastMsg');
  t.innerText = msg;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 2500);
}

// Filter by Period
function changePeriod(period, btn) {
  currentPeriod = period;
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  updateAllViews();
}

function getPeriodFilteredList() {
  if (currentPeriod === 'all') return transactions;
  if (currentPeriod === 'q4') return transactions.filter(t => t.period === 'q4' || t.period === 'dec');
  return transactions.filter(t => t.period === currentPeriod);
}

// Dynamic KPI, Charts & Goals Recalculation
function updateAllViews() {
  const list = getPeriodFilteredList();
  const completed = list.filter(t => t.status === 'Completed');

  const totalRev = completed.reduce((sum, t) => sum + Number(t.amount), 0);
  const totalCount = list.length;
  const compRate = totalCount > 0 ? Math.round((completed.length / totalCount) * 100) : 0;
  const avgOrder = completed.length > 0 ? (totalRev / completed.length) : 0;

  document.getElementById('kpiRevenue').innerText = `$${totalRev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  document.getElementById('kpiOrders').innerText = totalCount;
  document.getElementById('kpiRate').innerText = `${compRate}%`;
  document.getElementById('kpiAov').innerText = `$${avgOrder.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  renderChart(totalRev);
  renderProductBreakdown(completed, totalRev);
  renderDonutAndGoals(list, totalRev);
  renderTable();
}

// Interactive Monthly Bar Chart
function renderChart(liveDecTotal) {
  const months = [
    { label: 'Jul', val: 1120 },
    { label: 'Aug', val: 1380 },
    { label: 'Sep', val: 1290 },
    { label: 'Oct', val: 1540 },
    { label: 'Nov', val: 1790 },
    { label: 'Dec', val: Math.max(liveDecTotal, 400) }
  ];

  const maxVal = Math.max(...months.map(m => m.val));
  document.getElementById('selectedBarInfo').innerText = `Peak: $${maxVal.toLocaleString()}`;

  const chartEl = document.getElementById('barChart');
  chartEl.innerHTML = months.map(m => {
    const heightPct = Math.round((m.val / maxVal) * 100);
    return `
      <div class="bar-col ${m.label === 'Dec' ? 'active' : ''}" onclick="selectBar('${m.label}', ${m.val}, this)">
        <div class="bar-fill" style="height: ${heightPct}%;"></div>
        <span class="bar-label">${m.label}</span>
      </div>
    `;
  }).join('');
}

function selectBar(label, val, el) {
  document.querySelectorAll('.bar-col').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('selectedBarInfo').innerText = `${label}: $${val.toLocaleString()}`;
}

// Dynamic Product Share Bars
function renderProductBreakdown(completedList, totalRev) {
  const tiers = [
    { name: 'Enterprise SaaS License', color: '#4F46E5' },
    { name: 'Pro Analytics Suite', color: '#10B981' },
    { name: 'Team Workspace (5 Seats)', color: '#F59E0B' },
    { name: 'Starter Plan Monthly', color: '#EC4899' }
  ];

  const container = document.getElementById('sourcesList');
  container.innerHTML = tiers.map(tier => {
    const tierSum = completedList
      .filter(t => t.product === tier.name)
      .reduce((s, t) => s + Number(t.amount), 0);
    const pct = totalRev > 0 ? Math.round((tierSum / totalRev) * 100) : 0;

    return `
      <div>
        <div class="source-item-top">
          <span>${tier.name}</span>
          <span>$${tierSum.toLocaleString()} (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-bar" style="width: ${pct}%; background: ${tier.color};"></div>
        </div>
      </div>
    `;
  }).join('');
}

// Donut Chart, Monthly Goal & Top Client
function renderDonutAndGoals(list, totalRev) {
  const total = list.length;
  const compCount = list.filter(t => t.status === 'Completed').length;
  const pendCount = list.filter(t => t.status === 'Pending').length;
  const refCount = list.filter(t => t.status === 'Refunded').length;

  const compPct = total > 0 ? Math.round((compCount / total) * 100) : 0;
  const pendPct = total > 0 ? Math.round((pendCount / total) * 100) : 0;
  const refPct = total > 0 ? Math.max(0, 100 - compPct - pendPct) : 0;

  document.getElementById('donutTotalCount').innerText = total;
  const donut = document.getElementById('donutChart');
  if (total === 0) {
    donut.style.background = 'var(--border)';
  } else {
    donut.style.background = `conic-gradient(#10B981 0% ${compPct}%, #F59E0B ${compPct}% ${compPct + pendPct}%, #EF4444 ${compPct + pendPct}% 100%)`;
  }

  document.getElementById('donutLegend').innerHTML = `
    <div class="legend-item"><span><i class="legend-dot" style="background:#10B981;"></i>Completed</span><span>${compCount} (${compPct}%)</span></div>
    <div class="legend-item"><span><i class="legend-dot" style="background:#F59E0B;"></i>Pending</span><span>${pendCount} (${pendPct}%)</span></div>
    <div class="legend-item"><span><i class="legend-dot" style="background:#EF4444;"></i>Refunded</span><span>${refCount} (${refPct}%)</span></div>
  `;

  // Monthly Goal ($3,000 Target)
  const target = 3000;
  const goalPct = Math.min(100, Math.round((totalRev / target) * 100));
  document.getElementById('goalPercent').innerText = `${goalPct}%`;
  document.getElementById('goalBar').style.width = `${goalPct}%`;
  const remaining = Math.max(0, target - totalRev);
  document.getElementById('goalRemaining').innerText = remaining === 0
    ? '🎉 Monthly target achieved!'
    : `$${remaining.toLocaleString('en-US', { minimumFractionDigits: 2 })} remaining to reach monthly target`;

  // Top Performing Client
  const completedOnly = list.filter(t => t.status === 'Completed');
  if (completedOnly.length > 0) {
    const topTx = completedOnly.reduce((max, t) => Number(t.amount) > Number(max.amount) ? t : max, completedOnly[0]);
    document.getElementById('topClientName').innerText = topTx.customer;
    document.getElementById('topClientSpend').innerText = `$${Number(topTx.amount).toFixed(2)}`;
  } else {
    document.getElementById('topClientName').innerText = 'No completed sales';
    document.getElementById('topClientSpend').innerText = '$0.00';
  }
}

// Render & Filter Transactions Table
function renderTable() {
  const query = document.getElementById('txSearch').value.toLowerCase();
  const statusFilter = document.getElementById('txFilter').value;
  const tbody = document.getElementById('txTableBody');

  const filtered = getPeriodFilteredList().filter(tx => {
    const matchesQuery = tx.customer.toLowerCase().includes(query) || tx.id.toLowerCase().includes(query) || tx.product.toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'All' || tx.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">No matching transactions found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(tx => `
    <tr>
      <td style="color:var(--primary); font-weight:800;">${tx.id}</td>
      <td>${tx.customer}</td>
      <td>${tx.product}</td>
      <td style="color:var(--text-muted);">${tx.date}</td>
      <td style="font-weight:800;">$${Number(tx.amount).toFixed(2)}</td>
      <td>
        <button class="badge ${tx.status}" onclick="cycleStatus('${tx.id}')" title="Click to change status">
          ${tx.status} ↻
        </button>
      </td>
      <td>
        <button class="del-btn" onclick="deleteTransaction('${tx.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

// CRUD: Add, Update Status, Delete, Reset
function openSaleModal() {
  document.getElementById('saleModal').classList.add('open');
}

function closeSaleModal() {
  document.getElementById('saleModal').classList.remove('open');
}

function closeOnBackdrop(e) {
  if (e.target.id === 'saleModal') closeSaleModal();
}

function handleAddSale(e) {
  e.preventDefault();
  const customer = document.getElementById('saleCustomer').value.trim();
  const product = document.getElementById('saleProduct').value;
  const amount = parseFloat(document.getElementById('saleAmount').value);
  const status = document.getElementById('saleStatus').value;

  const newTx = {
    id: '#TRX-' + Math.floor(9047 + Math.random() * 900),
    customer,
    product,
    date: 'Dec 26, 2026',
    amount,
    status,
    period: 'dec'
  };

  transactions.unshift(newTx);
  saveTransactions();
  closeSaleModal();
  e.target.reset();
  showToast(`✓ Sale ${newTx.id} recorded & revenue updated!`);
}

function cycleStatus(id) {
  const order = ['Completed', 'Pending', 'Refunded'];
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  const nextIdx = (order.indexOf(tx.status) + 1) % order.length;
  tx.status = order[nextIdx];
  saveTransactions();
  showToast(`Status updated to ${tx.status}`);
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  showToast(`Transaction ${id} deleted`);
}

function resetDemoData() {
  transactions = [...defaultTransactions];
  saveTransactions();
  showToast('↺ Demo data restored');
}

// Export CSV
function exportCSV() {
  const headers = ['Order ID,Customer,Product,Date,Amount (USD),Status'];
  const rows = transactions.map(t => `${t.id},"${t.customer}","${t.product}","${t.date}",${t.amount},${t.status}`);
  const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(csvContent));
  link.setAttribute('download', 'NovaMetrics_Sales_Report.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('⬇ CSV Report Exported');
}

// UI Toggles
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function switchTab(el, title) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('pageTitle').innerText = title;
  if (window.innerWidth <= 768) toggleSidebar();
}

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  document.getElementById('themeToggle').innerText = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
}

// Initialize Dashboard
updateAllViews();

