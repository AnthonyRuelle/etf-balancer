// ETF Rebalancer Application Logic

// State management
const state = {
    targets: {
        sp500: 45,
        stoxx600: 35,
        emerging: 20
    },
    etfs: {
        sp500: {
            amount: 0,
            price: 0,
            shares: 0,
            currentPct: 0
        },
        stoxx600: {
            amount: 0,
            price: 0,
            shares: 0,
            currentPct: 0
        },
        emerging: {
            amount: 0,
            price: 0,
            shares: 0,
            currentPct: 0
        }
    },
    investment: {
        totalAmount: 750,
        maxInvestments: null // null = auto mode
    },
    recommendations: []
};

// ETF display names
const ETF_NAMES = {
    sp500: 'S&P 500',
    stoxx600: 'STOXX 600',
    emerging: 'Emerging Markets'
};

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    initializeTargetSliders();
    initializeETFInputs();
    initializeInvestmentInputs();
    initializeDemoButton();
    updateAllCalculations();
});

// Initialize demo button
function initializeDemoButton() {
    const demoBtn = document.getElementById('load-demo-btn');
    if (demoBtn) {
        demoBtn.addEventListener('click', loadDemoData);
    }
}

// Load demo data
function loadDemoData() {
    // Set demo values for ETFs
    const demoData = {
        sp500: { amount: 4000, price: 520 },
        stoxx600: { amount: 3200, price: 85 },
        emerging: { amount: 1500, price: 42 }
    };

    // Update state
    Object.keys(demoData).forEach(etf => {
        state.etfs[etf].amount = demoData[etf].amount;
        state.etfs[etf].price = demoData[etf].price;

        // Update input fields
        document.getElementById(`${etf}-amount`).value = demoData[etf].amount;
        document.getElementById(`${etf}-price`).value = demoData[etf].price;
    });

    // Recalculate everything
    updateAllCalculations();
}

// Target sliders initialization
function initializeTargetSliders() {
    const sliders = ['sp500', 'stoxx600', 'emerging'];

    sliders.forEach(etf => {
        const slider = document.getElementById(`target-${etf}`);
        const valueDisplay = document.getElementById(`target-${etf}-value`);

        slider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            state.targets[etf] = value;
            valueDisplay.textContent = `${value}%`;
            updateTargetTotal();
            updateAllCalculations();
        });
    });
}

// Update target total and validate
function updateTargetTotal() {
    const total = state.targets.sp500 + state.targets.stoxx600 + state.targets.emerging;
    const totalElement = document.getElementById('total-percentage');
    const indicatorElement = document.getElementById('total-indicator');

    totalElement.textContent = total;

    if (total !== 100) {
        indicatorElement.classList.add('invalid');
    } else {
        indicatorElement.classList.remove('invalid');
    }
}

// ETF inputs initialization
function initializeETFInputs() {
    const etfs = ['sp500', 'stoxx600', 'emerging'];

    etfs.forEach(etf => {
        const amountInput = document.getElementById(`${etf}-amount`);
        const priceInput = document.getElementById(`${etf}-price`);

        amountInput.addEventListener('input', (e) => {
            state.etfs[etf].amount = parseFloat(e.target.value) || 0;
            updateAllCalculations();
        });

        priceInput.addEventListener('input', (e) => {
            state.etfs[etf].price = parseFloat(e.target.value) || 0;
            updateAllCalculations();
        });
    });
}

// Investment inputs initialization
function initializeInvestmentInputs() {
    const totalAmountInput = document.getElementById('total-investment');
    const maxInvestmentsInput = document.getElementById('num-investments');

    totalAmountInput.addEventListener('input', (e) => {
        state.investment.totalAmount = parseFloat(e.target.value) || 0;
        updateAllCalculations();
    });

    maxInvestmentsInput.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        state.investment.maxInvestments = value > 0 ? value : null; // null = auto mode
        updateAllCalculations();
    });
}

// Main calculation update function
function updateAllCalculations() {
    calculateCurrentAllocations();
    updateETFDisplays();
    calculateRecommendations();
    updateRecommendationDisplays();
    updateFinalAllocationVisualization();
}

// Calculate current portfolio allocations
function calculateCurrentAllocations() {
    const totalPortfolio = Object.values(state.etfs).reduce((sum, etf) => sum + etf.amount, 0);

    if (totalPortfolio === 0) {
        Object.keys(state.etfs).forEach(etf => {
            state.etfs[etf].currentPct = 0;
            state.etfs[etf].shares = 0;
        });
        return;
    }

    Object.keys(state.etfs).forEach(etf => {
        const etfData = state.etfs[etf];
        etfData.currentPct = (etfData.amount / totalPortfolio) * 100;
        etfData.shares = etfData.price > 0 ? Math.floor(etfData.amount / etfData.price) : 0;
    });
}

// Update ETF card displays
function updateETFDisplays() {
    Object.keys(state.etfs).forEach(etf => {
        const etfData = state.etfs[etf];
        const targetPct = state.targets[etf];

        // Update shares display
        document.getElementById(`${etf}-shares`).textContent = etfData.shares;

        // Update current percentage display
        document.getElementById(`${etf}-current-pct`).textContent = `${etfData.currentPct.toFixed(1)}%`;

        // Update progress bar
        const progressFill = document.getElementById(`${etf}-progress`);
        progressFill.style.width = `${Math.min(etfData.currentPct, 100)}%`;

        // Update target marker
        const targetMarker = document.getElementById(`${etf}-target-marker`);
        targetMarker.style.left = `${targetPct}%`;

        // Update deviation display
        const deviation = etfData.currentPct - targetPct;
        const deviationElement = document.getElementById(`${etf}-deviation`);

        deviationElement.className = 'deviation';

        if (Math.abs(deviation) < 1) {
            deviationElement.classList.add('target');
            deviationElement.textContent = 'Cible atteinte';
        } else if (deviation < 0) {
            deviationElement.classList.add('below');
            deviationElement.textContent = `${Math.abs(deviation).toFixed(1)}% en dessous de la cible`;
        } else {
            deviationElement.classList.add('above');
            deviationElement.textContent = `${deviation.toFixed(1)}% au-dessus de la cible`;
        }
    });
}

// Calculate investment recommendations
function calculateRecommendations() {
    // Check if we have valid data
    const totalPortfolio = Object.values(state.etfs).reduce((sum, etf) => sum + etf.amount, 0);
    const totalTargets = state.targets.sp500 + state.targets.stoxx600 + state.targets.emerging;

    if (totalPortfolio === 0 || totalTargets !== 100 || state.investment.totalAmount <= 0) {
        state.recommendations = [];
        return;
    }

    // Check if all ETFs have valid prices
    const allPricesValid = Object.values(state.etfs).every(etf => etf.price > 0);
    if (!allPricesValid) {
        state.recommendations = [];
        return;
    }

    // Use greedy algorithm to optimize investments
    state.recommendations = calculateOptimalInvestments(
        state.investment.totalAmount,
        state.investment.maxInvestments
    );
}

// Calculate optimal investments using greedy algorithm
function calculateOptimalInvestments(totalBudget, maxInvestments) {
    const recommendations = [];
    let remainingBudget = totalBudget;
    let simulatedETFs = JSON.parse(JSON.stringify(state.etfs));
    let simulatedTotal = Object.values(simulatedETFs).reduce((sum, etf) => sum + etf.amount, 0);

    // Default max investments to 10 if not specified
    const maxOps = maxInvestments || 10;

    // Keep investing until we run out of budget or reach max investments
    for (let i = 0; i < maxOps && remainingBudget > 0; i++) {
        // Find the ETF most below target
        let bestETF = null;
        let maxDeviation = -Infinity;

        Object.keys(simulatedETFs).forEach(etf => {
            const currentPct = (simulatedETFs[etf].amount / simulatedTotal) * 100;
            const targetPct = state.targets[etf];
            const deviation = targetPct - currentPct; // Positive = below target

            // Only consider ETFs that are below target and we can afford at least 1 share
            if (deviation > 0 && state.etfs[etf].price <= remainingBudget) {
                if (deviation > maxDeviation) {
                    maxDeviation = deviation;
                    bestETF = etf;
                }
            }
        });

        // If no ETF is below target or we can't afford any, stop
        if (!bestETF) break;

        // Calculate how much to invest in this ETF
        const price = state.etfs[bestETF].price;

        // Calculate ideal investment to reach target
        const currentAmount = simulatedETFs[bestETF].amount;
        const targetPct = state.targets[bestETF];
        const idealTotal = simulatedTotal / (1 - targetPct / 100);
        const idealInvestment = (idealTotal * targetPct / 100) - currentAmount;

        // Take the minimum of: ideal amount, remaining budget, or budget/2 to avoid single large investment
        const maxThisInvestment = Math.min(idealInvestment, remainingBudget);

        // Calculate number of shares we can buy
        const maxShares = Math.floor(maxThisInvestment / price);

        if (maxShares === 0) break; // Can't afford even 1 share

        const actualInvestment = maxShares * price;

        // Calculate new percentage after investment
        const newAmount = simulatedETFs[bestETF].amount + actualInvestment;
        const newTotal = simulatedTotal + actualInvestment;
        const newPct = (newAmount / newTotal) * 100;

        // Add recommendation
        recommendations.push({
            etf: bestETF,
            shares: maxShares,
            exactAmount: actualInvestment,
            investmentAmount: actualInvestment,
            newPct: newPct,
            deviation: maxDeviation
        });

        // Update simulation
        simulatedETFs[bestETF].amount = newAmount;
        simulatedTotal = newTotal;
        remainingBudget -= actualInvestment;

        // If we've used almost all budget (less than minimum share price), stop
        const minPrice = Math.min(...Object.values(state.etfs).map(etf => etf.price));
        if (remainingBudget < minPrice) break;
    }

    return recommendations;
}

// Find the best ETF to invest in
function calculateBestInvestment(amount, etfsData, totalPortfolio) {
    let bestETF = null;
    let maxDeviation = -Infinity;

    Object.keys(etfsData).forEach(etf => {
        const currentPct = etfsData[etf].currentPct;
        const targetPct = state.targets[etf];
        const deviation = targetPct - currentPct; // Positive = below target

        if (deviation > maxDeviation) {
            maxDeviation = deviation;
            bestETF = etf;
        }
    });

    if (!bestETF) return null;

    const price = state.etfs[bestETF].price;
    const maxShares = Math.floor(amount / price);

    if (maxShares === 0) return null; // Not enough money to buy even 1 share

    const exactAmount = maxShares * price;

    // Calculate new percentage after investment
    const newAmount = etfsData[bestETF].amount + exactAmount;
    const newTotal = totalPortfolio + exactAmount;
    const newPct = (newAmount / newTotal) * 100;

    return {
        etf: bestETF,
        shares: maxShares,
        exactAmount: exactAmount,
        investmentAmount: amount, // Store the planned amount
        newPct: newPct,
        deviation: maxDeviation
    };
}

// Update recommendation displays
function updateRecommendationDisplays() {
    const container = document.getElementById('recommendations-container');

    // Clear existing recommendations
    container.innerHTML = '';

    if (state.recommendations.length === 0) {
        // Determine why there are no recommendations
        const totalPortfolio = Object.values(state.etfs).reduce((sum, etf) => sum + etf.amount, 0);
        const allPricesValid = Object.values(state.etfs).every(etf => etf.price > 0);
        const totalTargets = state.targets.sp500 + state.targets.stoxx600 + state.targets.emerging;

        let message = '';
        if (totalPortfolio === 0) {
            message = 'Remplissez les montants actuels de vos ETF pour obtenir des recommandations';
        } else if (!allPricesValid) {
            message = 'Remplissez les prix unitaires de tous vos ETF pour obtenir des recommandations';
        } else if (totalTargets !== 100) {
            message = 'Ajustez vos cibles pour que le total soit égal à 100%';
        } else if (state.investment.totalAmount <= 0) {
            message = 'Définissez un montant total à investir supérieur à 0€';
        } else {
            message = 'Aucune recommandation disponible';
        }

        container.innerHTML = `<div class="no-recommendations">${message}</div>`;
        return;
    }

    // Create recommendation cards dynamically
    state.recommendations.forEach((rec, index) => {
        const card = document.createElement('div');
        card.className = 'card recommendation-card';
        card.innerHTML = `
            <div class="recommendation-header">
                <h3>Investissement ${index + 1}</h3>
                <span class="investment-amount">${rec.investmentAmount.toFixed(0)}€</span>
            </div>
            <div class="recommendation-content">
                <div class="recommended-etf">
                    <span class="etf-label">ETF recommandé</span>
                    <span class="etf-name-large">${ETF_NAMES[rec.etf]}</span>
                </div>
                <div class="recommendation-details">
                    <div class="detail-item">
                        <span class="detail-label">Actions à acheter</span>
                        <span class="detail-value">${rec.shares}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Montant exact</span>
                        <span class="detail-value">${rec.exactAmount.toFixed(2)}€</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Nouveau %</span>
                        <span class="detail-value highlight">${rec.newPct.toFixed(1)}%</span>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Update final allocation visualization
function updateFinalAllocationVisualization() {
    const etfs = ['sp500', 'stoxx600', 'emerging'];

    // Calculate final percentages after all investments
    const totalPortfolio = Object.values(state.etfs).reduce((sum, etf) => sum + etf.amount, 0);

    if (totalPortfolio === 0) {
        // No data, show empty state
        etfs.forEach(etf => {
            document.getElementById(`current-${etf}-bar`).style.width = '0%';
            document.getElementById(`after-${etf}-bar`).style.width = '0%';
            document.getElementById(`current-${etf}-value`).textContent = '0%';
            document.getElementById(`after-${etf}-value`).textContent = '0%';
            document.getElementById(`target-${etf}-badge`).textContent = `Cible: ${state.targets[etf]}%`;
        });
        return;
    }

    // Simulate all investments
    const finalAmounts = {};
    let totalInvested = 0;

    Object.keys(state.etfs).forEach(etf => {
        finalAmounts[etf] = state.etfs[etf].amount;
    });

    // Add all investments
    state.recommendations.forEach(rec => {
        finalAmounts[rec.etf] += rec.exactAmount;
        totalInvested += rec.exactAmount;
    });

    const finalTotal = totalPortfolio + totalInvested;

    // Update visualization for each ETF
    etfs.forEach(etf => {
        const currentPct = state.etfs[etf].currentPct;
        const finalPct = totalInvested > 0 ? (finalAmounts[etf] / finalTotal) * 100 : currentPct;
        const targetPct = state.targets[etf];

        // Update target badge
        document.getElementById(`target-${etf}-badge`).textContent = `Cible: ${targetPct}%`;

        // Current bar (grey)
        const currentBar = document.getElementById(`current-${etf}-bar`);
        currentBar.style.width = `${currentPct}%`;

        // After investments bar (green)
        const afterBar = document.getElementById(`after-${etf}-bar`);
        afterBar.style.width = `${finalPct}%`;

        // Add target indicator if close to target (within 2%)
        if (Math.abs(finalPct - targetPct) < 2) {
            afterBar.classList.add('near-target');
        } else {
            afterBar.classList.remove('near-target');
        }

        // Value displays
        document.getElementById(`current-${etf}-value`).textContent = `${currentPct.toFixed(1)}%`;
        document.getElementById(`after-${etf}-value`).textContent = `${finalPct.toFixed(1)}%`;
    });
}

// Utility function to format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR'
    }).format(amount);
}

// Utility function to format percentage
function formatPercentage(value) {
    return `${value.toFixed(1)}%`;
}
