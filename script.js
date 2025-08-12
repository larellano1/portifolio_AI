// --- CONFIGURAÇÃO INICIAL ---
const addAssetBtn = document.getElementById('add-asset-btn');
const portfolioList = document.getElementById('portfolio-list');
const timeRangeSelect = document.getElementById('time-range');
const loader = document.getElementById('loader');
const summaryDiv = document.getElementById('summary');
const refreshBtn = document.getElementById('refresh-btn');

const customAlert = document.getElementById('custom-alert');
const alertBox = document.getElementById('alert-box');
const alertMessageContainer = document.getElementById('alert-message-container');
const closeAlertBtn = document.getElementById('close-alert-btn');

// --- LÓGICA DO TEMA (MODO ESCURO) ---
const themeToggleBtn = document.getElementById('theme-toggle');
const themeToggleDarkIcon = document.getElementById('theme-toggle-dark-icon');
const themeToggleLightIcon = document.getElementById('theme-toggle-light-icon');

function updateThemeIcon(isDarkMode) {
    themeToggleDarkIcon.classList.toggle('hidden', !isDarkMode);
    themeToggleLightIcon.classList.toggle('hidden', isDarkMode);
}

if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
    updateThemeIcon(true);
} else {
    document.documentElement.classList.remove('dark');
    updateThemeIcon(false);
}

themeToggleBtn.addEventListener('click', () => {
    const isDarkMode = document.documentElement.classList.toggle('dark');
    localStorage.setItem('color-theme', isDarkMode ? 'dark' : 'light');
    updateThemeIcon(isDarkMode);
    updateUI();
});


let portfolio = [];
let chartInstance = null;

// --- LÓGICA DO ALERTA CUSTOMIZADO ---
function showCustomAlert(messages) {
    alertMessageContainer.innerHTML = messages.map(msg => `<p>${msg}</p>`).join('');
    customAlert.classList.remove('hidden');
    customAlert.classList.add('flex');
    setTimeout(() => {
        alertBox.classList.remove('scale-95', 'opacity-0');
        alertBox.classList.add('scale-100', 'opacity-100');
    }, 10);
}

function hideCustomAlert() {
    alertBox.classList.add('scale-95', 'opacity-0');
    alertBox.classList.remove('scale-100', 'opacity-100');
    setTimeout(() => {
        customAlert.classList.add('hidden');
        customAlert.classList.remove('flex');
    }, 200);
}

// --- LÓGICA DO GRÁFICO ---
const ctx = document.getElementById('performanceChart').getContext('2d');

function createOrUpdateChart(labels, datasets) {
    if (chartInstance) {
        chartInstance.destroy();
    }

    const isDarkMode = document.documentElement.classList.contains('dark');
    const textColor = isDarkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
    const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        tooltipFormat: 'dd/MM/yyyy'
                    },
                    title: {
                        display: true,
                        text: 'Data',
                        color: textColor
                    },
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Rentabilidade (%)',
                        color: textColor
                    },
                    ticks: {
                        color: textColor,
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    grid: {
                        color: gridColor
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += context.parsed.y.toFixed(2) + '%';
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

// --- LÓGICA DA CARTEIRA ---
async function handleAddAsset() {
    const tickerInput = document.getElementById('asset-ticker');
    const quantityInput = document.getElementById('asset-quantity');
    const dateInput = document.getElementById('asset-date');
    
    [tickerInput, quantityInput, dateInput].forEach(el => el.classList.remove('border-red-500'));

    const ticker = tickerInput.value.trim().toUpperCase();
    const quantity = parseInt(quantityInput.value);
    const purchaseDate = dateInput.value;

    let hasError = false;
    if (!ticker) {
        tickerInput.classList.add('border-red-500'); hasError = true;
    }
    if (!quantity || quantity <= 0) {
        quantityInput.classList.add('border-red-500'); hasError = true;
    }
     if (!purchaseDate) {
        dateInput.classList.add('border-red-500'); hasError = true;
    }

    if (hasError) {
        console.warn('Por favor, preencha todos os campos corretamente.');
        return;
    }

    const newAsset = { id: Date.now(), ticker, quantity, purchaseDate };
    portfolio.push(newAsset);
    
    tickerInput.value = '';
    quantityInput.value = '';
    dateInput.value = '';

    await updateUI();
}

function renderPortfolio() {
    portfolioList.innerHTML = '';
    if (portfolio.length === 0) {
        portfolioList.innerHTML = '<p class="text-gray-500 dark:text-gray-400">Nenhum ativo na carteira ainda.</p>';
        return;
    }

    portfolio.forEach(asset => {
        const div = document.createElement('div');
        div.className = 'flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-3 rounded-md';
        div.innerHTML = `
            <div>
                <p class="font-semibold text-gray-900 dark:text-white">${asset.ticker}</p>
                <p class="text-sm text-gray-600 dark:text-gray-400">${asset.quantity} unidades - ${new Date(asset.purchaseDate + 'T03:00:00Z').toLocaleDateString('pt-BR')}</p>
            </div>
            <button data-id="${asset.id}" class="remove-asset-btn text-red-500 hover:text-red-700 font-bold text-xl leading-none">&times;</button>
        `;
        portfolioList.appendChild(div);
    });
    
    document.querySelectorAll('.remove-asset-btn').forEach(btn => {
       btn.addEventListener('click', handleRemoveAsset);
    });
}

async function handleRemoveAsset(event) {
    const assetId = parseInt(event.target.dataset.id);
    portfolio = portfolio.filter(asset => asset.id !== assetId);
    await updateUI();
}

// --- LÓGICA DE BUSCA DE DADOS E CÁLCULO ---

async function fetchData(ticker, startDate, endDate) {
    const formattedTicker = ticker.toUpperCase() === '^BVSP' ? ticker : `${ticker.toUpperCase()}.SA`;
    const startTimestamp = Math.floor(startDate.getTime() / 1000);
    const endTimestamp = Math.floor(endDate.getTime() / 1000);
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${formattedTicker}?period1=${startTimestamp}&period2=${endTimestamp}&interval=1d&events=history`;
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(yahooUrl)}`;

    try {
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            throw new Error(`Erro na API do Yahoo via proxy: ${response.statusText}`);
        }
        const data = await response.json();
        
        if (data.chart.error || !data.chart.result[0].timestamp) {
            throw new Error(`Erro do Yahoo Finance: ${data.chart.error?.description || 'Dados históricos não encontrados.'}`);
        }

        const result = data.chart.result[0];
        const timestamps = result.timestamp;
        const prices = result.indicators.quote[0].close;

        const historicalData = timestamps.map((ts, index) => ({
            date: ts,
            price: prices[index]
        })).filter(d => d.price !== null);

        return historicalData;

    } catch (error) {
        console.error(`Falha ao buscar dados para ${ticker}:`, error);
        return []; 
    }
}

function calculatePerformance(historicalData) {
    if (!historicalData || historicalData.length < 1) return [];
    
    const initialPrice = historicalData[0].price;
    
    return historicalData.map(point => {
        const currentDate = new Date(point.date * 1000);
        const performance = ((point.price - initialPrice) / initialPrice) * 100;
        return { date: currentDate, value: performance };
    });
}

function calculateRecalibratedPortfolio(assetsWithPerformance) {
    if (assetsWithPerformance.length === 0) return [];

    const performanceMaps = assetsWithPerformance.map(asset => {
        const map = new Map();
        asset.performanceData.forEach(p => {
            map.set(p.date.toISOString().split('T')[0], p.value);
        });
        return {
            purchaseDate: new Date(asset.purchaseDate + 'T03:00:00Z'),
            map: map
        };
    });

    const allDates = [...new Set(assetsWithPerformance.flatMap(a => a.performanceData.map(p => p.date.toISOString().split('T')[0])))].sort();

    const portfolioPerformance = [];

    for (const dateStr of allDates) {
        const currentDate = new Date(dateStr + 'T03:00:00Z');
        let dailyTotalPerformance = 0;
        let activeAssetsCount = 0;

        for (const asset of performanceMaps) {
            if (currentDate >= asset.purchaseDate) {
                if (asset.map.has(dateStr)) {
                    dailyTotalPerformance += asset.map.get(dateStr);
                    activeAssetsCount++;
                }
            }
        }

        if (activeAssetsCount > 0) {
            const averagePerformance = dailyTotalPerformance / activeAssetsCount;
            portfolioPerformance.push({ date: currentDate, value: averagePerformance });
        }
    }
    return portfolioPerformance;
}

async function updateUI() {
    loader.style.display = 'block';
    renderPortfolio();

    const days = parseInt(timeRangeSelect.value);
    const endDate = new Date();
    const globalStartDate = new Date();
    globalStartDate.setDate(endDate.getDate() - days);

    const ibovDataPromise = fetchData('^BVSP', globalStartDate, endDate);
    const assetDataPromises = portfolio.map(asset => {
        return fetchData(asset.ticker, globalStartDate, endDate);
    });

    const [ibovHist, ...assetResponses] = await Promise.all([ibovDataPromise, ...assetDataPromises]);
    
    const alertMessages = [];
    
    if (!ibovHist || ibovHist.length === 0) {
        alertMessages.push("Não foi possível carregar os dados do benchmark Ibovespa.");
    }

    const failedTickers = [];
    assetResponses.forEach((response, index) => {
        if (!response || response.length === 0) {
            failedTickers.push(portfolio[index].ticker);
        }
    });

    if (failedTickers.length > 0) {
        alertMessages.push(`Não foi possível carregar os dados para os seguintes ativos: ${failedTickers.join(', ')}. Eles não serão considerados no cálculo.`);
    }

    if (alertMessages.length > 0) {
        showCustomAlert(alertMessages);
    }

    const ibovPerformance = calculatePerformance(ibovHist);

    const assetsWithPerformance = assetResponses
        .map((histData, index) => ({
            purchaseDate: portfolio[index].purchaseDate,
            performanceData: calculatePerformance(histData)
        }))
        .filter(asset => asset.performanceData.length > 0);

    const portfolioPerformance = calculateRecalibratedPortfolio(assetsWithPerformance);

    const labels = [...new Set([
        ...ibovPerformance.map(p => p.date.toISOString().split('T')[0]),
        ...portfolioPerformance.map(p => p.date.toISOString().split('T')[0])
    ])].sort().map(d => new Date(d + 'T03:00:00Z'));

    const datasets = [
        {
            label: 'Minha Carteira',
            data: portfolioPerformance.map(p => ({ x: p.date, y: p.value })),
            borderColor: 'rgb(129, 140, 248)', // indigo-400
            backgroundColor: 'rgba(129, 140, 248, 0.5)',
            tension: 0.1,
            borderWidth: 2
        },
        {
            label: 'Ibovespa',
            data: ibovPerformance.map(p => ({ x: p.date, y: p.value })),
            borderColor: 'rgb(52, 211, 153)', // emerald-400
            backgroundColor: 'rgba(52, 211, 153, 0.5)',
            tension: 0.1,
            borderWidth: 1.5,
            borderDash: [5, 5]
        }
    ];

    createOrUpdateChart(labels, datasets);
    
    const lastPortfolio = portfolioPerformance[portfolioPerformance.length-1]?.value || 0;
    const lastIbov = ibovPerformance[ibovPerformance.length-1]?.value || 0;
    
    summaryDiv.innerHTML = `
        <div class="bg-indigo-50 dark:bg-indigo-900/30 p-4 rounded-lg">
            <p class="text-sm text-indigo-800 dark:text-indigo-300">Carteira</p>
            <p class="text-2xl font-bold text-indigo-900 dark:text-indigo-200">${lastPortfolio.toFixed(2)}%</p>
        </div>
        <div class="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
            <p class="text-sm text-green-800 dark:text-green-300">Ibovespa</p>
            <p class="text-2xl font-bold text-green-900 dark:text-green-200">${lastIbov.toFixed(2)}%</p>
        </div>
    `;

    loader.style.display = 'none';
}

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    const savedPortfolio = localStorage.getItem('myPortfolio');
    if (savedPortfolio) {
        portfolio = JSON.parse(savedPortfolio);
    }
    
    addAssetBtn.addEventListener('click', handleAddAsset);
    timeRangeSelect.addEventListener('change', updateUI);
    refreshBtn.addEventListener('click', updateUI);

    closeAlertBtn.addEventListener('click', hideCustomAlert);
    customAlert.addEventListener('click', (event) => {
        if (event.target === customAlert) {
            hideCustomAlert();
        }
    });

    window.addEventListener('beforeunload', () => {
        localStorage.setItem('myPortfolio', JSON.stringify(portfolio));
    });

    updateUI();
});
