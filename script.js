// State management
let portfolio = {
  assets: [],
  transactions: []
};

const colors = [
  '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', 
  '#EF4444', '#EC4899', '#06B6D4', '#6366F1'
];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  updateUI();
  updateLastUpdated();
});

// Setup event listeners
function setupEventListeners() {
  document.getElementById('addAssetForm').addEventListener('submit', handleAddAsset);
  document.getElementById('addTransactionForm').addEventListener('submit', handleAddTransaction);
  document.getElementById('updateValueForm').addEventListener('submit', handleUpdateValue);
  
  // Close modals on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAddModal();
      closeTransactionModal();
      closeUpdateValueModal();
    }
  });
}

// Data persistence
function saveData() {
  localStorage.setItem('portfolioData', JSON.stringify(portfolio));
}

function loadData() {
  const saved = localStorage.getItem('portfolioData');
  if (saved) {
    portfolio = JSON.parse(saved);
  }
}

// Modal controls
function openAddModal() {
  document.getElementById('addAssetModal').classList.remove('hidden');
}

function closeAddModal() {
  document.getElementById('addAssetModal').classList.add('hidden');
  document.getElementById('addAssetForm').reset();
}

function openTransactionModal() {
  if (portfolio.assets.length === 0) {
    alert('Please add at least one asset class first.');
    return;
  }
  document.getElementById('addTransactionModal').classList.remove('hidden');
  populateAssetSelect();
}

function closeTransactionModal() {
  document.getElementById('addTransactionModal').classList.add('hidden');
  document.getElementById('addTransactionForm').reset();
}

function openUpdateValueModal(assetId) {
  const asset = portfolio.assets.find(a => a.id === assetId);
  if (!asset) return;
  
  document.getElementById('updateAssetId').value = assetId;
  document.getElementById('updateAssetName').textContent = asset.name;
  document.getElementById('updateCurrentValue').value = asset.currentValue || 0;
  document.getElementById('updateValueModal').classList.remove('hidden');
}

function closeUpdateValueModal() {
  document.getElementById('updateValueModal').classList.add('hidden');
  document.getElementById('updateValueForm').reset();
}

// Form handlers
function handleAddAsset(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  
  const asset = {
    id: Date.now().toString(),
    name: formData.get('name'),
    category: formData.get('category'),
    color: formData.get('color'),
    currentValue: 0,
    investmentAmount: 0,
    transactions: []
  };
  
  portfolio.assets.push(asset);
  saveData();
  updateUI();
  closeAddModal();
}

function handleAddTransaction(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  
  const transaction = {
    id: Date.now().toString(),
    assetId: formData.get('assetId'),
    type: formData.get('type'),
    date: formData.get('date'),
    amount: parseFloat(formData.get('amount'))
  };
  
  const asset = portfolio.assets.find(a => a.id === transaction.assetId);
  if (asset) {
    if (!asset.transactions) {
      asset.transactions = [];
    }
    asset.transactions.push(transaction);
    
    // Update investment amount
    if (transaction.type === 'invest') {
      asset.investmentAmount += transaction.amount;
    } else {
      asset.investmentAmount -= transaction.amount;
    }
    asset.investmentAmount = Math.max(0, asset.investmentAmount);
  }
  
  portfolio.transactions.push(transaction);
  saveData();
  updateUI();
  closeTransactionModal();
}

function handleUpdateValue(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  
  const assetId = formData.get('assetId');
  const currentValue = parseFloat(formData.get('currentValue'));
  
  const asset = portfolio.assets.find(a => a.id === assetId);
  if (asset) {
    asset.currentValue = currentValue;
    saveData();
    updateUI();
    closeUpdateValueModal();
  }
}

// UI updates
function updateUI() {
  updateSummaryCards();
  updateAssetTable();
  updateTransactionTable();
  updateAllocationChart();
  updateLastUpdated();
}

function updateSummaryCards() {
  const totalValue = portfolio.assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
  const totalInvestment = portfolio.assets.reduce((sum, a) => sum + (a.investmentAmount || 0), 0);
  const gainLoss = totalValue - totalInvestment;
  const gainLossPercent = totalInvestment > 0 ? (gainLoss / totalInvestment) * 100 : 0;
  
  document.getElementById('totalValue').textContent = formatCurrency(totalValue);
  document.getElementById('totalInvestment').textContent = formatCurrency(totalInvestment);
  
  const gainLossElement = document.getElementById('totalGainLoss');
  const gainLossPercentElement = document.getElementById('totalGainLossPercent');
  
  if (gainLoss >= 0) {
    gainLossElement.textContent = `+${formatCurrency(gainLoss)}`;
    gainLossElement.className = 'text-sm font-medium text-emerald-600';
    gainLossPercentElement.textContent = `+${gainLossPercent.toFixed(2)}%`;
    gainLossPercentElement.className = 'text-xs text-emerald-600 ml-2 bg-emerald-50 px-2 py-0.5 rounded-full';
  } else {
    gainLossElement.textContent = formatCurrency(gainLoss);
    gainLossElement.className = 'text-sm font-medium text-red-600';
    gainLossPercentElement.textContent = `${gainLossPercent.toFixed(2)}%`;
    gainLossPercentElement.className = 'text-xs text-red-600 ml-2 bg-red-50 px-2 py-0.5 rounded-full';
  }
  
  // Calculate and display XIRR
  const xirr = calculatePortfolioXIRR();
  const xirrElement = document.getElementById('portfolioXirr');
  xirrElement.textContent = xirr !== null ? `${xirr.toFixed(2)}%` : 'N/A';
  xirrElement.className = xirr !== null && xirr >= 0 ? 'text-3xl font-bold text-gray-900' : 'text-3xl font-bold text-red-600';
}

function updateAssetTable() {
  const tbody = document.getElementById('assetTableBody');
  const emptyState = document.getElementById('emptyState');
  
  tbody.innerHTML = '';
  
  if (portfolio.assets.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  const totalValue = portfolio.assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
  
  portfolio.assets.forEach(asset => {
    const gainLoss = (asset.currentValue || 0) - (asset.investmentAmount || 0);
    const gainLossPercent = (asset.investmentAmount || 0) > 0 
      ? (gainLoss / (asset.investmentAmount || 0)) * 100 
      : 0;
    const allocation = totalValue > 0 ? ((asset.currentValue || 0) / totalValue) * 100 : 0;
    
    const xirr = calculateAssetXIRR(asset);
    
    const row = document.createElement('tr');
    row.className = 'hover:bg-gray-50 transition-colors';
    row.innerHTML = `
      <td class="py-3">
        <div class="flex items-center gap-3">
          <div class="w-3 h-3 rounded-full" style="background-color: ${asset.color}"></div>
          <div>
            <p class="text-sm font-medium text-gray-900">${asset.name}</p>
            <p class="text-xs text-gray-500">${asset.category}</p>
          </div>
        </div>
      </td>
      <td class="py-3 text-right">
        <button onclick="openUpdateValueModal('${asset.id}')" class="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors">
          ${formatCurrency(asset.currentValue || 0)}
        </button>
      </td>
      <td class="py-3 text-right">
        <p class="text-sm font-medium text-gray-900">${formatCurrency(asset.investmentAmount || 0)}</p>
      </td>
      <td class="py-3 text-right">
        <p class="text-sm font-medium ${gainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}">
          ${gainLoss >= 0 ? '+' : ''}${formatCurrency(gainLoss)}
        </p>
        <p class="text-xs ${gainLoss >= 0 ? 'text-emerald-500' : 'text-red-500'}">
          ${gainLoss >= 0 ? '+' : ''}${gainLossPercent.toFixed(2)}%
        </p>
      </td>
      <td class="py-3 text-right">
        <p class="text-sm font-medium ${xirr !== null && xirr >= 0 ? 'text-emerald-600' : 'text-red-600'}">
          ${xirr !== null ? `${xirr >= 0 ? '+' : ''}${xirr.toFixed(2)}%` : 'N/A'}
        </p>
      </td>
      <td class="py-3 text-right">
        <p class="text-sm font-medium text-gray-900">${allocation.toFixed(2)}%</p>
      </td>
      <td class="py-3 text-right">
        <button onclick="deleteAsset('${asset.id}')" class="w-8 h-8 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 flex items-center justify-center transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function updateTransactionTable() {
  const tbody = document.getElementById('transactionTableBody');
  const emptyState = document.getElementById('transactionEmptyState');
  
  tbody.innerHTML = '';
  
  if (portfolio.transactions.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  const sortedTransactions = [...portfolio.transactions].sort((a, b) => 
    new Date(b.date) - new Date(a.date)
  );
  
  sortedTransactions.forEach(transaction => {
    const asset = portfolio.assets.find(a => a.id === transaction.assetId);
    if (!asset) return;
    
    const row = document.createElement('tr');
    row.className = 'hover:bg-gray-50 transition-colors';
    row.innerHTML = `
      <td class="py-3 text-sm text-gray-600">
        ${new Date(transaction.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
      </td>
      <td class="py-3">
        <div class="flex items-center gap-2">
          <div class="w-2.5 h-2.5 rounded-full" style="background-color: ${asset.color}"></div>
          <span class="text-sm font-medium text-gray-900">${asset.name}</span>
        </div>
      </td>
      <td class="py-3">
        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          transaction.type === 'invest' 
            ? 'bg-emerald-50 text-emerald-700' 
            : 'bg-red-50 text-red-700'
        }">
          ${transaction.type === 'invest' ? 'Invest' : 'Withdraw'}
        </span>
      </td>
      <td class="py-3 text-right text-sm font-medium ${
        transaction.type === 'invest' ? 'text-emerald-600' : 'text-red-600'
      }">
        ${transaction.type === 'invest' ? '+' : '-'}${formatCurrency(transaction.amount)}
      </td>
      <td class="py-3 text-right">
        <button onclick="deleteTransaction('${transaction.id}')" class="w-8 h-8 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 flex items-center justify-center transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function updateAllocationChart() {
  const totalValue = portfolio.assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
  document.getElementById('assetCount').textContent = portfolio.assets.length;
  
  if (portfolio.assets.length === 0) {
    document.getElementById('allocationChart').innerHTML = '';
    document.getElementById('allocationLegend').innerHTML = '';
    return;
  }
  
  // Create donut chart using SVG
  const svg = document.getElementById('allocationChart');
  svg.innerHTML = '';
  
  const centerX = 50;
  const centerY = 50;
  const radius = 40;
  const donutWidth = 12;
  
  let currentAngle = 0;
  
  portfolio.assets.forEach(asset => {
    const value = asset.currentValue || 0;
    const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;
    const sliceAngle = (percentage / 100) * 360;
    
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    
    const start = polarToCartesian(centerX, centerY, radius, endAngle);
    const end = polarToCartesian(centerX, centerY, radius, startAngle);
    
    const innerStart = polarToCartesian(centerX, centerY, radius - donutWidth, endAngle);
    const innerEnd = polarToCartesian(centerX, centerY, radius - donutWidth, startAngle);
    
    const largeArc = sliceAngle > 180 ? 1 : 0;
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const d = `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y} L ${innerEnd.x} ${innerEnd.y} A ${radius - donutWidth} ${radius - donutWidth} 0 ${largeArc} 1 ${innerStart.x} ${innerStart.y} Z`;
    
    path.setAttribute('d', d);
    path.setAttribute('fill', asset.color);
    path.setAttribute('class', 'hover:opacity-80 transition-opacity cursor-pointer');
    svg.appendChild(path);
    
    currentAngle = endAngle;
  });
  
  // Update legend
  const legend = document.getElementById('allocationLegend');
  legend.innerHTML = '';
  
  portfolio.assets.forEach(asset => {
    const value = asset.currentValue || 0;
    const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;
    
    const legendItem = document.createElement('div');
    legendItem.className = 'flex items-center justify-between text-xs';
    legendItem.innerHTML = `
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full" style="background-color: ${asset.color}"></div>
        <span class="text-gray-600 truncate">${asset.name}</span>
      </div>
      <span class="font-semibold text-gray-900">${percentage.toFixed(1)}%</span>
    `;
    legend.appendChild(legendItem);
  });
}

// Utility functions
function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

function polarToCartesian(centerX, centerY, radius, angle) {
  const radians = (angle - 90) * Math.PI / 180;
  return {
    x: centerX + (radius * Math.cos(radians)),
    y: centerY + (radius * Math.sin(radians))
  };
}

function updateLastUpdated() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('lastUpdated').textContent = `${hours}:${minutes}`;
}

function populateAssetSelect() {
  const select = document.getElementById('transactionAssetSelect');
  select.innerHTML = '<option value="">Select asset class</option>';
  
  portfolio.assets.forEach(asset => {
    const option = document.createElement('option');
    option.value = asset.id;
    option.textContent = asset.name;
    select.appendChild(option);
  });
}

// Delete functions
function deleteAsset(assetId) {
  if (!confirm('Are you sure you want to delete this asset class? All associated transactions will be removed.')) {
    return;
  }
  
  portfolio.assets = portfolio.assets.filter(a => a.id !== assetId);
  portfolio.transactions = portfolio.transactions.filter(t => t.assetId !== assetId);
  saveData();
  updateUI();
}

function deleteTransaction(transactionId) {
  if (!confirm('Are you sure you want to delete this transaction?')) {
    return;
  }
  
  const transaction = portfolio.transactions.find(t => t.id === transactionId);
  if (transaction) {
    const asset = portfolio.assets.find(a => a.id === transaction.assetId);
    if (asset && asset.transactions) {
      asset.transactions = asset.transactions.filter(t => t.id !== transactionId);
      
      // Recalculate investment amount
      asset.investmentAmount = 0;
      asset.transactions.forEach(t => {
        if (t.type === 'invest') {
          asset.investmentAmount += t.amount;
        } else {
          asset.investmentAmount -= t.amount;
        }
      });
      asset.investmentAmount = Math.max(0, asset.investmentAmount);
    }
  }
  
  portfolio.transactions = portfolio.transactions.filter(t => t.id !== transactionId);
  saveData();
  updateUI();
}

// XIRR Calculation
function calculateAssetXIRR(asset) {
  if (!asset.transactions || asset.transactions.length === 0) {
    return null;
  }
  
  // Create cash flows: investments as negative, current value as positive at today's date
  const cashFlows = [];
  
  asset.transactions.forEach(t => {
    cashFlows.push({
      date: new Date(t.date),
      amount: t.type === 'invest' ? -t.amount : t.amount
    });
  });
  
  // Add current value as final cash flow
  cashFlows.push({
    date: new Date(),
    amount: asset.currentValue || 0
  });
  
  return calculateXIRR(cashFlows);
}

function calculatePortfolioXIRR() {
  if (portfolio.transactions.length === 0) {
    return null;
  }
  
  const cashFlows = [];
  
  portfolio.transactions.forEach(t => {
    cashFlows.push({
      date: new Date(t.date),
      amount: t.type === 'invest' ? -t.amount : t.amount
    });
  });
  
  const totalValue = portfolio.assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
  cashFlows.push({
    date: new Date(),
    amount: totalValue
  });
  
  return calculateXIRR(cashFlows);
}

function calculateXIRR(cashFlows) {
  if (cashFlows.length < 2) return null;
  
  // Sort by date
  cashFlows.sort((a, b) => a.date - b.date);
  
  // Check if there's any positive flow
  const hasPositive = cashFlows.some(cf => cf.amount > 0);
  const hasNegative = cashFlows.some(cf => cf.amount < 0);
  
  if (!hasPositive || !hasNegative) return null;
  
  // Newton-Raphson method to find XIRR
  let xirr = 0.1; // Initial guess: 10%
  const maxIterations = 100;
  const tolerance = 0.0001;
  
  for (let i = 0; i < maxIterations; i++) {
    let npv = 0;
    let npvDerivative = 0;
    const baseDate = cashFlows[0].date;
    
    for (const cf of cashFlows) {
      const days = (cf.date - baseDate) / (1000 * 60 * 60 * 24);
      const years = days / 365.25;
      const factor = Math.pow(1 + xirr, years);
      
      npv += cf.amount / factor;
      npvDerivative -= (cf.amount * years) / (factor * (1 + xirr));
    }
    
    if (Math.abs(npv) < tolerance) {
      return xirr * 100;
    }
    
    if (npvDerivative === 0) {
      return null;
    }
    
    xirr = xirr - npv / npvDerivative;
    
    if (xirr < -0.99) {
      xirr = -0.99; // XIRR cannot be less than -100%
    }
  }
  
  return xirr * 100;
}