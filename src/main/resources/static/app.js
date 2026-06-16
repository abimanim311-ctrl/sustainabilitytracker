// State Management
const STATE = {
  activeTab: 'dashboard',
  currentStep: 1,
  history: [],
  commitments: [], // array of action IDs
  activeCalculation: {
    transport: 0,
    energy: 0,
    diet: 0,
    waste: 0,
    total: 0
  },
  user: {
    loggedIn: false,
    email: ''
  }
};

// Constant Emission Factors (in Metric Tons of CO2e)
const EMISSION_FACTORS = {
  vehicle: {
    petrol: 0.00040,
    diesel: 0.00043,
    hybrid: 0.00024,
    electric: 0.00010,
    none: 0
  },
  publicTransit: 0.00014,
  shortFlight: 0.15,
  longFlight: 0.90,
  electricity: 0.00038,
  naturalGas: 0.00018,
  dietBase: {
    'heavy-meat': 3.3,
    'average': 2.5,
    'vegetarian': 1.7,
    'vegan': 1.2
  },
  shopping: {
    minimalist: 0.2,
    average: 0.8,
    heavy: 1.8
  },
  recyclingModifier: {
    none: 0.6,
    some: 0.4,
    all: 0.2
  }
};

// Average Carbon Benchmarks
const AVERAGE_BENCHMARKS = {
  us: 16.0,
  global: 4.7
};

// Suggested Actions
const SUGGESTED_ACTIONS = [
  { id: 'carpool', category: 'transport', title: 'Carpool to Work or School', description: 'Share your daily commute with colleagues or classmates twice a week.', impact: 0.65, icon: '🚗' },
  { id: 'led-bulbs', category: 'energy', title: 'Switch to LED Lighting', description: 'Replace traditional incandescent light bulbs with energy-efficient LED bulbs.', impact: 0.18, icon: '💡' },
  { id: 'meatless-monday', category: 'diet', title: 'Adopt Meatless Mondays', description: 'Eliminate meat from your diet for just one day each week.', impact: 0.35, icon: '🌱' },
  { id: 'compost', category: 'waste', title: 'Compost Organic Waste', description: 'Divert organic scraps and food leftovers from landfills to backyard compost.', impact: 0.12, icon: '🍎' },
  { id: 'public-transit-weekly', category: 'transport', title: 'Take Transit One Day a Week', description: 'Use train or bus instead of driving a single-occupancy vehicle.', impact: 0.40, icon: '🚌' },
  { id: 'thermostat', category: 'energy', title: 'Install Smart Thermostat', description: 'Lower heating by 2°C in winter and raise cooling by 2°C in summer.', impact: 0.32, icon: '🌡️' },
  { id: 'renewable-utility', category: 'energy', title: 'Switch to 100% Green Power', description: 'Subscribe to a clean wind/solar energy tariff with your utility provider.', impact: 1.10, icon: '☀️' },
  { id: 'minimize-plastics', category: 'waste', title: 'Zero Single-Use Plastics', description: 'Commit to reusable bottles, bags, containers, and buy in bulk.', impact: 0.15, icon: '♻️' }
];

// Chart Instances
let categoryChartInstance = null;
let trendChartInstance = null;
let reportChartInstance = null;

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupFormWizard();
  setupSliders();
  setupOptionCards();
  setupAuthForms();
  checkAuthStatus();

  // Print buttons
  document.getElementById('btnPrintReport').addEventListener('click', () => {
    window.print();
  });

  // Logout button
  document.getElementById('btnLogout').addEventListener('click', (e) => {
    e.preventDefault();
    handleLogout();
  });
});

// Check Auth Status on Load
async function checkAuthStatus() {
  try {
    const res = await fetch('/api/user/status');
    const status = await res.json();
    if (status.logged_in) {
      STATE.user.loggedIn = true;
      STATE.user.email = status.email;
      hideAuthOverlay();
      loadUserData();
    } else {
      showAuthOverlay();
    }
  } catch (err) {
    console.error('Failed to check auth status:', err);
    showAuthOverlay();
  }
}

// Load Authenticated User Database Data
async function loadUserData() {
  try {
    // Fetch audits
    const auditsRes = await fetch('/api/audits');
    STATE.history = await auditsRes.json();
    
    // Fetch commitments
    const commitsRes = await fetch('/api/commitments');
    STATE.commitments = await commitsRes.json();

    if (STATE.history.length > 0) {
      STATE.activeCalculation = STATE.history[0];
    } else {
      // Setup a zero/placeholder starting baseline in state if no entries exist
      STATE.activeCalculation = {
        transport: 0,
        energy: 0,
        diet: 0,
        waste: 0,
        total: 0
      };
    }

    // Update UI profile
    document.getElementById('user-email-display').innerText = STATE.user.email;
    const initialInitials = STATE.user.email.substring(0, 2).toUpperCase();
    document.getElementById('user-avatar-display').innerText = initialInitials;

    renderApp();
  } catch (err) {
    console.error('Error fetching user logs:', err);
  }
}

// Setup Authentication forms listeners
function setupAuthForms() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const showRegisterLink = document.getElementById('showRegisterLink');
  const showLoginLink = document.getElementById('showLoginLink');
  const loginView = document.getElementById('loginView');
  const registerView = document.getElementById('registerView');

  // Toggle views
  showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    loginView.style.display = 'none';
    registerView.style.display = 'block';
  });

  showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    loginView.style.display = 'block';
    registerView.style.display = 'none';
  });

  // Handle Login Submit
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');

    errorEl.style.display = 'none';

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        STATE.user.loggedIn = true;
        STATE.user.email = data.email;
        loginForm.reset();
        hideAuthOverlay();
        loadUserData();
      } else {
        errorEl.innerText = data.error || 'Login failed.';
        errorEl.style.display = 'block';
      }
    } catch (err) {
      errorEl.innerText = 'Network error, please try again.';
      errorEl.style.display = 'block';
    }
  });

  // Handle Register Submit
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const errorEl = document.getElementById('registerError');

    errorEl.style.display = 'none';

    if (password !== confirmPassword) {
      errorEl.innerText = 'Passwords do not match.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        STATE.user.loggedIn = true;
        STATE.user.email = data.email;
        registerForm.reset();
        hideAuthOverlay();
        loadUserData();
      } else {
        errorEl.innerText = data.error || 'Registration failed.';
        errorEl.style.display = 'block';
      }
    } catch (err) {
      errorEl.innerText = 'Network error, please try again.';
      errorEl.style.display = 'block';
    }
  });
}

async function handleLogout() {
  try {
    await fetch('/api/logout');
    STATE.user.loggedIn = false;
    STATE.user.email = '';
    STATE.history = [];
    STATE.commitments = [];
    showAuthOverlay();
  } catch (err) {
    console.error('Logout request failed:', err);
  }
}

function showAuthOverlay() {
  document.getElementById('authOverlay').classList.add('active');
}

function hideAuthOverlay() {
  document.getElementById('authOverlay').classList.remove('active');
}

// Setup Navigation Tabs
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.tab-content');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.getAttribute('data-tab');
      
      navItems.forEach(nav => nav.classList.remove('active'));
      sections.forEach(sec => sec.classList.remove('active'));

      item.classList.add('active');
      document.getElementById(targetTab).classList.add('active');

      STATE.activeTab = targetTab;
      
      if (targetTab === 'dashboard') {
        setTimeout(renderCharts, 50);
      } else if (targetTab === 'recommendations') {
        renderRecommendations();
      } else if (targetTab === 'reports') {
        renderReportView();
      }
    });
  });
}

// Setup Slider Value Indicators
function setupSliders() {
  const sliders = [
    { id: 'carMileage', valId: 'carMileageVal', suffix: ' mi' },
    { id: 'publicTransit', valId: 'publicTransitVal', suffix: ' mi/wk' },
    { id: 'electricity', valId: 'electricityVal', suffix: ' kWh' },
    { id: 'gas', valId: 'gasVal', suffix: ' kWh' }
  ];

  sliders.forEach(slider => {
    const el = document.getElementById(slider.id);
    const valEl = document.getElementById(slider.valId);
    if (el && valEl) {
      el.addEventListener('input', (e) => {
        let value = parseFloat(e.target.value).toLocaleString();
        valEl.innerHTML = `${value}<span class="slider-unit">${slider.suffix}</span>`;
      });
    }
  });
}

// Setup Option Cards
function setupOptionCards() {
  const cards = document.querySelectorAll('.option-card');
  
  cards.forEach(card => {
    const input = card.querySelector('input');
    
    card.addEventListener('click', (e) => {
      if (e.target.tagName === 'INPUT') return;

      if (input.type === 'radio') {
        const name = input.name;
        document.querySelectorAll(`input[name="${name}"]`).forEach(siblingInput => {
          siblingInput.closest('.option-card').classList.remove('selected');
        });
        card.classList.add('selected');
        input.checked = true;
      } else {
        card.classList.toggle('selected');
        input.checked = !input.checked;
      }
      
      if (input.name === 'vehicleType') {
        toggleCarInputs(input.value);
      }
    });
  });
}

function toggleCarInputs(vehicleVal) {
  const mileageGroup = document.getElementById('mileageGroup');
  if (vehicleVal === 'none') {
    mileageGroup.style.opacity = '0.3';
    mileageGroup.style.pointerEvents = 'none';
  } else {
    mileageGroup.style.opacity = '1';
    mileageGroup.style.pointerEvents = 'auto';
  }
}

// Multi-step Form Wizard Setup
function setupFormWizard() {
  const steps = document.querySelectorAll('.calc-step');
  const dots = document.querySelectorAll('.step-dot');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const btnSubmit = document.getElementById('btnSubmit');
  const form = document.getElementById('calculatorForm');

  function updateWizard() {
    steps.forEach((step, idx) => {
      if (idx + 1 === STATE.currentStep) {
        step.classList.add('active');
      } else {
        step.classList.remove('active');
      }
    });

    dots.forEach((dot, idx) => {
      const stepNum = idx + 1;
      dot.className = 'step-dot';
      if (stepNum === STATE.currentStep) {
        dot.classList.add('active');
      } else if (stepNum < STATE.currentStep) {
        dot.classList.add('completed');
      }
    });

    const progressPercent = ((STATE.currentStep - 1) / (steps.length - 1)) * 100;
    document.getElementById('stepProgressBar').style.width = `${progressPercent}%`;

    btnPrev.disabled = STATE.currentStep === 1;

    if (STATE.currentStep === steps.length) {
      btnNext.style.display = 'none';
      btnSubmit.style.display = 'inline-flex';
    } else {
      btnNext.style.display = 'inline-flex';
      btnSubmit.style.display = 'none';
    }
  }

  btnNext.addEventListener('click', () => {
    if (validateStep(STATE.currentStep)) {
      STATE.currentStep++;
      updateWizard();
    }
  });

  btnPrev.addEventListener('click', () => {
    STATE.currentStep--;
    updateWizard();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (validateStep(STATE.currentStep)) {
      await calculateAndSave();
      
      document.querySelector('.nav-item[data-tab="dashboard"]').click();
      
      STATE.currentStep = 1;
      updateWizard();
      form.reset();
      
      document.getElementById('carMileageVal').innerHTML = `8,000<span class="slider-unit"> mi</span>`;
      document.getElementById('publicTransitVal').innerHTML = `20<span class="slider-unit"> mi/wk</span>`;
      document.getElementById('electricityVal').innerHTML = `400<span class="slider-unit"> kWh</span>`;
      document.getElementById('gasVal').innerHTML = `150<span class="slider-unit"> kWh</span>`;
      
      document.querySelectorAll('.option-card').forEach(card => {
        const rad = card.querySelector('input');
        if (rad && rad.checked) {
          card.classList.add('selected');
        } else {
          card.classList.remove('selected');
        }
      });
      toggleCarInputs('petrol');
    }
  });
}

function validateStep(step) {
  if (step === 1) {
    const shortFlights = document.getElementById('shortFlights');
    const longFlights = document.getElementById('longFlights');
    if (shortFlights.value < 0 || longFlights.value < 0) {
      alert('Flight counts cannot be negative.');
      return false;
    }
  }
  return true;
}

// Calculate carbon footprint and POST to REST API
async function calculateAndSave() {
  const form = document.getElementById('calculatorForm');
  const data = new FormData(form);

  const vehicleType = data.get('vehicleType');
  const carMileage = vehicleType === 'none' ? 0 : parseFloat(data.get('carMileage') || 0);
  const transitWeekly = parseFloat(data.get('publicTransit') || 0);
  const shortFlights = parseFloat(data.get('shortFlights') || 0);
  const longFlights = parseFloat(data.get('longFlights') || 0);

  const carCarbon = carMileage * EMISSION_FACTORS.vehicle[vehicleType];
  const transitCarbon = transitWeekly * 52 * EMISSION_FACTORS.publicTransit;
  const flightCarbon = (shortFlights * EMISSION_FACTORS.shortFlight) + (longFlights * EMISSION_FACTORS.longFlight);
  const transportTotal = carCarbon + transitCarbon + flightCarbon;

  const elecMonthly = parseFloat(data.get('electricity') || 0);
  const cleanEnergy = data.get('cleanEnergy');
  const gasMonthly = parseFloat(data.get('gas') || 0);

  let electricityCarbon = elecMonthly * 12 * EMISSION_FACTORS.electricity;
  if (cleanEnergy === 'yes') {
    electricityCarbon *= 0.1;
  }
  const gasCarbon = gasMonthly * 12 * EMISSION_FACTORS.naturalGas;
  const energyTotal = electricityCarbon + gasCarbon;

  const dietType = data.get('diet');
  const localFood = data.get('localFood');
  let dietCarbon = EMISSION_FACTORS.dietBase[dietType];
  if (localFood === 'mostly') {
    dietCarbon *= 0.9;
  }

  const shoppingHabits = data.get('shopping');
  const recyclingHabits = data.get('recycling');
  const baseWaste = EMISSION_FACTORS.recyclingModifier[recyclingHabits];
  const shoppingCarbon = EMISSION_FACTORS.shopping[shoppingHabits];
  const wasteTotal = baseWaste + shoppingCarbon;

  const grandTotal = transportTotal + energyTotal + dietCarbon + wasteTotal;

  const payload = {
    date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    timestamp: Date.now(),
    transport: parseFloat(transportTotal.toFixed(2)),
    energy: parseFloat(energyTotal.toFixed(2)),
    diet: parseFloat(dietCarbon.toFixed(2)),
    waste: parseFloat(wasteTotal.toFixed(2)),
    total: parseFloat(grandTotal.toFixed(2))
  };

  try {
    const res = await fetch('/api/audits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (res.ok) {
      payload.id = result.id;
      STATE.history.unshift(payload);
      STATE.activeCalculation = payload;
      renderApp();
    } else {
      alert(`Error saving calculations: ${result.error}`);
    }
  } catch (err) {
    console.error('Server sync failed:', err);
    alert('Server network error. Calculations could not be saved.');
  }
}

// Render App Screen elements
function renderApp() {
  const current = STATE.activeCalculation;

  let savingsTotal = 0;
  STATE.commitments.forEach(cId => {
    const act = SUGGESTED_ACTIONS.find(a => a.id === cId);
    if (act) savingsTotal += act.impact;
  });

  const netFootprint = Math.max(0, current.total - savingsTotal);

  // Update Dashboard Metrics
  document.getElementById('dash-co2-val').innerText = netFootprint.toFixed(1);
  
  const diffPercent = ((netFootprint - AVERAGE_BENCHMARKS.us) / AVERAGE_BENCHMARKS.us) * 100;
  const targetValEl = document.getElementById('dash-target-val');
  const targetLabelEl = document.getElementById('dash-target-label');

  if (diffPercent > 0) {
    targetValEl.innerText = `+${diffPercent.toFixed(0)}%`;
    targetValEl.style.color = 'var(--danger)';
    targetLabelEl.innerText = 'higher than US Avg';
  } else {
    targetValEl.innerText = `${diffPercent.toFixed(0)}%`;
    targetValEl.style.color = 'var(--primary)';
    targetLabelEl.innerText = 'lower than US Avg';
  }

  document.getElementById('dash-commits-count').innerText = STATE.commitments.length;

  // Update Equivalents
  document.getElementById('equiv-trees').innerText = Math.round(netFootprint * 16.5).toLocaleString();
  document.getElementById('equiv-miles').innerText = Math.round(netFootprint * 2400).toLocaleString();
  document.getElementById('equiv-bulbs').innerText = Math.round(netFootprint * 83).toLocaleString();
  document.getElementById('equiv-trash').innerText = Math.round(netFootprint * 48).toLocaleString();

  // Populate History Logs list table
  const tbody = document.getElementById('historyTableBody');
  tbody.innerHTML = '';
  STATE.history.forEach(entry => {
    const tr = document.createElement('tr');
    
    let badgeClass = 'badge-medium';
    let badgeText = 'Average';
    if (entry.total < 5.0) {
      badgeClass = 'badge-low';
      badgeText = 'Low Impact';
    } else if (entry.total > 13.0) {
      badgeClass = 'badge-high';
      badgeText = 'High Impact';
    }

    tr.innerHTML = `
      <td><strong>${entry.date}</strong></td>
      <td>${entry.transport.toFixed(2)} t</td>
      <td>${entry.energy.toFixed(2)} t</td>
      <td>${entry.diet.toFixed(2)} t</td>
      <td>${entry.waste.toFixed(2)} t</td>
      <td style="font-weight: 700; color: var(--text-primary);">${entry.total.toFixed(2)} t CO₂e</td>
      <td><span class="badge ${badgeClass}">${badgeText}</span></td>
      <td>
        <button class="btn btn-secondary" onclick="setAuditActive('${entry.id}')" style="padding: 0.35rem 0.7rem; font-size: 0.8rem;">Select</button>
        <button class="btn btn-danger" onclick="deleteAudit('${entry.id}')" style="padding: 0.35rem 0.7rem; font-size: 0.8rem; margin-left: 0.25rem;">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  renderCharts();
}

// Select specific log entry
window.setAuditActive = function(id) {
  const audit = STATE.history.find(a => String(a.id) === String(id));
  if (audit) {
    STATE.activeCalculation = audit;
    renderApp();
    alert(`Selected audit from ${audit.date} as active dataset.`);
  }
};

// DELETE audit log endpoint trigger
window.deleteAudit = async function(id) {
  if (confirm('Are you sure you want to delete this log entry?')) {
    try {
      const res = await fetch(`/api/audits/${id}`, { method: 'DELETE' });
      if (res.ok) {
        STATE.history = STATE.history.filter(a => String(a.id) !== String(id));
        if (String(STATE.activeCalculation.id) === String(id)) {
          STATE.activeCalculation = STATE.history.length > 0 ? STATE.history[0] : { transport: 0, energy: 0, diet: 0, waste: 0, total: 0 };
        }
        renderApp();
      } else {
        const err = await res.json();
        alert(`Failed to delete calculations: ${err.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('Network error when attempting deletion.');
    }
  }
};

// Render interactive recommendations list
function renderRecommendations() {
  const current = STATE.activeCalculation;
  const listEl = document.getElementById('actionsList');
  listEl.innerHTML = '';

  const categoriesSorted = [
    { name: 'transport', val: current.transport },
    { name: 'energy', val: current.energy },
    { name: 'diet', val: current.diet },
    { name: 'waste', val: current.waste }
  ].sort((a, b) => b.val - a.val);

  const sortedActions = [...SUGGESTED_ACTIONS].sort((a, b) => {
    const priorityA = categoriesSorted.findIndex(c => c.name === a.category);
    const priorityB = categoriesSorted.findIndex(c => c.name === b.category);
    return priorityA - priorityB;
  });

  sortedActions.forEach(action => {
    const isCommitted = STATE.commitments.includes(action.id);
    const actionEl = document.createElement('div');
    actionEl.className = `action-item ${isCommitted ? 'committed' : ''}`;
    actionEl.setAttribute('data-id', action.id);
    
    actionEl.innerHTML = `
      <div class="action-checkbox">
        <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <div class="action-details">
        <h4>${action.icon} ${action.title} <span class="action-category-badge">${action.category}</span></h4>
        <p>${action.description}</p>
        <span class="action-impact">↓ Reduces footprint by ${action.impact.toFixed(2)} t CO₂e/yr</span>
      </div>
    `;

    actionEl.addEventListener('click', async () => {
      const idx = STATE.commitments.indexOf(action.id);
      let newCommitments = [...STATE.commitments];
      if (idx > -1) {
        newCommitments.splice(idx, 1);
      } else {
        newCommitments.push(action.id);
      }
      
      // Sync list commitments to backend
      try {
        const res = await fetch('/api/commitments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newCommitments)
        });
        if (res.ok) {
          STATE.commitments = newCommitments;
          actionEl.classList.toggle('committed');
          updateCommitmentSummary();
          renderApp();
        } else {
          alert('Failed to update commitments on the server.');
        }
      } catch (err) {
        console.error(err);
      }
    });

    listEl.appendChild(actionEl);
  });

  updateCommitmentSummary();
}

function updateCommitmentSummary() {
  let totalSaved = 0;
  const listEl = document.getElementById('committedGoalsList');
  listEl.innerHTML = '';

  STATE.commitments.forEach(cId => {
    const act = SUGGESTED_ACTIONS.find(a => a.id === cId);
    if (act) {
      totalSaved += act.impact;
      const li = document.createElement('li');
      li.className = 'committed-goal-item';
      li.innerHTML = `
        <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
        <span><strong>${act.title}</strong> (-${act.impact.toFixed(2)} t)</span>
      `;
      listEl.appendChild(li);
    }
  });

  document.getElementById('reductionNumber').innerText = totalSaved.toFixed(2);

  if (STATE.commitments.length === 0) {
    listEl.innerHTML = `
      <li class="committed-goal-item" id="no-commits-placeholder">
        <svg viewBox="0 0 24 24" style="stroke: var(--text-muted);"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        No active commitments. Check options on the left to commit.
      </li>
    `;
  }
}

// Generate Printable report
function renderReportView() {
  const current = STATE.activeCalculation;
  
  document.getElementById('report-date').innerText = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  let savings = 0;
  const listEl = document.getElementById('reportCommittedList');
  listEl.innerHTML = '';

  STATE.commitments.forEach(cId => {
    const act = SUGGESTED_ACTIONS.find(a => a.id === cId);
    if (act) {
      savings += act.impact;
      
      const item = document.createElement('div');
      item.className = 'report-tip-item';
      item.innerHTML = `
        <span class="report-tip-bullet">✓</span>
        <p><strong>${act.title}</strong>: ${act.description} <span style="color: #10b981; font-weight:600;">(Estimated savings: ${act.impact.toFixed(2)} t CO₂e/yr)</span></p>
      `;
      listEl.appendChild(item);
    }
  });

  if (STATE.commitments.length === 0) {
    listEl.innerHTML = `
      <div class="report-tip-item">
        <span class="report-tip-bullet">•</span>
        <p style="color: #64748b; font-style: italic;">No committed goals selected yet. Visit the Improvement Plan to select goals.</p>
      </div>
    `;
  }

  const netFootprint = Math.max(0, current.total - savings);

  document.getElementById('report-co2-total').innerText = current.total.toFixed(2);
  document.getElementById('report-co2-savings').innerText = savings.toFixed(2);
  document.getElementById('report-co2-optimized').innerText = netFootprint.toFixed(2);

  document.getElementById('report-statement-total').innerText = current.total.toFixed(1);
  document.getElementById('report-statement-optimized').innerText = netFootprint.toFixed(1);

  const avgCompareEl = document.getElementById('report-avg-compare');
  if (netFootprint > AVERAGE_BENCHMARKS.us) {
    avgCompareEl.innerText = 'higher than';
  } else {
    avgCompareEl.innerText = 'lower than';
  }

  document.getElementById('report-tbl-transport').innerText = current.transport.toFixed(2);
  document.getElementById('report-tbl-energy').innerText = current.energy.toFixed(2);
  document.getElementById('report-tbl-diet').innerText = current.diet.toFixed(2);
  document.getElementById('report-tbl-waste').innerText = current.waste.toFixed(2);
  document.getElementById('report-tbl-total').innerText = current.total.toFixed(2);

  setTimeout(() => {
    renderReportChart(current);
  }, 100);
}

// Render Chart.js
function renderCharts() {
  const current = STATE.activeCalculation;
  if (!current) return;

  const ctxCat = document.getElementById('categoryChart');
  if (ctxCat) {
    if (categoryChartInstance) {
      categoryChartInstance.destroy();
    }
    
    categoryChartInstance = new Chart(ctxCat, {
      type: 'doughnut',
      data: {
        labels: ['Transportation', 'Home Energy', 'Diet & Food', 'Waste & Shopping'],
        datasets: [{
          data: [current.transport, current.energy, current.diet, current.waste],
          backgroundColor: [
            'rgba(14, 165, 233, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(239, 68, 68, 0.8)'
          ],
          borderColor: '#111827',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#94a3b8',
              font: { family: 'Plus Jakarta Sans', size: 11 }
            }
          }
        }
      }
    });
  }

  const ctxTrend = document.getElementById('trendChart');
  if (ctxTrend) {
    if (trendChartInstance) {
      trendChartInstance.destroy();
    }

    const histData = [...STATE.history].reverse();
    const labels = histData.map(h => h.date);
    const dataPoints = histData.map(h => h.total);

    trendChartInstance = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Total Emissions (t CO₂e)',
          data: dataPoints,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          fill: true,
          tension: 0.35,
          borderWidth: 3,
          pointBackgroundColor: '#0ea5e9',
          pointBorderColor: '#ffffff',
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans' } },
            suggestedMin: 0
          },
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans' } }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }
}

function renderReportChart(current) {
  const ctxReport = document.getElementById('reportChart');
  if (!ctxReport) return;

  if (reportChartInstance) {
    reportChartInstance.destroy();
  }

  reportChartInstance = new Chart(ctxReport, {
    type: 'pie',
    data: {
      labels: ['Transport', 'Energy', 'Diet', 'Waste'],
      datasets: [{
        data: [current.transport, current.energy, current.diet, current.waste],
        backgroundColor: [
          '#0ea5e9',
          '#f59e0b',
          '#10b981',
          '#ef4444'
        ],
        borderWidth: 1,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
}
