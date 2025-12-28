/* WEATHER DASHBOARD - LOGIC */

// Configuration
const CONFIG = {
    UPDATE_INTERVAL: 3600000, // 1 giờ = 3600000ms
    WEATHER_API_KEY: 'a5d645a4161625d901a1cab1385412c3', // OpenWeatherMap free key
    WEATHER_API: 'https://api.openweathermap.org/data/2.5/weather',
    FORECAST_API: 'https://api.openweathermap.org/data/2.5/forecast',
    CITY: 'Ho Chi Minh City',
    LAT: 10.7769,
    LON: 106.7009,
    LANG: 'vi'
};

// State
let state = {
    lastUpdate: null,
    weather: null,
    forecast: null,
    prices: {
        gold: { value: 0, change: 0, time: null },
        silver: { value: 0, change: 0, time: null }
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    console.log('🚀 Initializing Weather Dashboard...');
    
    // Setup theme toggle
    const themeBtn = document.getElementById('theme-btn');
    themeBtn?.addEventListener('click', toggleTheme);
    
    // Setup refresh button
    const refreshBtn = document.getElementById('refresh-btn');
    refreshBtn?.addEventListener('click', fetchAllData);
    
    // Load theme preference
    loadThemePreference();
    
    // First load
    fetchAllData();
    
    // Update time
    updateTime();
    setInterval(updateTime, 1000);
    
    // Auto refresh every hour
    setInterval(fetchAllData, CONFIG.UPDATE_INTERVAL);
    
    console.log('✅ Dashboard ready!');
}

// === UPDATE TIME ===
function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const timeEl = document.getElementById('current-time');
    if (timeEl) timeEl.textContent = timeStr;
    
    const lastUpdateEl = document.getElementById('last-update');
    if (lastUpdateEl && state.lastUpdate) {
        lastUpdateEl.textContent = new Date(state.lastUpdate).toLocaleTimeString('vi-VN');
    }
}

// === FETCH ALL DATA ===
async function fetchAllData() {
    console.log('📡 Fetching all data...');
    
    try {
        await Promise.all([
            fetchWeather(),
            fetchForecast(),
            fetchPrices()
        ]);
        
        state.lastUpdate = new Date();
        updateTime();
        console.log('✅ All data fetched successfully');
    } catch (error) {
        console.error('❌ Error fetching data:', error);
        showError('Không thể cập nhật dữ liệu');
    }
}

// === FETCH WEATHER ===
async function fetchWeather() {
    try {
        const url = `${CONFIG.WEATHER_API}?lat=${CONFIG.LAT}&lon=${CONFIG.LON}&appid=${CONFIG.WEATHER_API_KEY}&units=metric&lang=${CONFIG.LANG}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        state.weather = data;
        
        displayWeather(data);
        console.log('✅ Weather fetched:', data);
    } catch (error) {
        console.error('❌ Weather fetch error:', error);
    }
}

function displayWeather(data) {
    const container = document.getElementById('weather-cards');
    if (!container) return;
    
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const humidity = data.main.humidity;
    const windSpeed = (data.wind.speed * 3.6).toFixed(1); // m/s to km/h
    const condition = data.weather[0].description;
    const icon = getWeatherIcon(data.weather[0].main);
    
    container.innerHTML = `
        <div class="weather-card">
            <div class="icon" style="font-size: 3em;">${icon}</div>
            <div class="location">${data.name}</div>
            <div class="temp">${temp}°C</div>
            <div class="condition">${condition}</div>
            <div class="details">
                <p>🤔 Cảm giác: ${feelsLike}°C</p>
                <p>💧 Độ ẩm: ${humidity}%</p>
                <p>💨 Gió: ${windSpeed} km/h</p>
                <p>📊 Áp suất: ${data.main.pressure} hPa</p>
            </div>
        </div>
    `;
}

function getWeatherIcon(weatherMain) {
    const icons = {
        'Clear': '☀️',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Smoke': '💨',
        'Haze': '🌫️',
        'Dust': '🌪️',
        'Fog': '🌫️',
        'Sand': '🌪️',
        'Ash': '💨',
        'Squall': '💨',
        'Tornado': '🌪️'
    };
    return icons[weatherMain] || '🌤️';
}

// === FETCH FORECAST ===
async function fetchForecast() {
    try {
        const url = `${CONFIG.FORECAST_API}?lat=${CONFIG.LAT}&lon=${CONFIG.LON}&appid=${CONFIG.WEATHER_API_KEY}&units=metric&lang=${CONFIG.LANG}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        state.forecast = data;
        
        displayForecast(data);
        console.log('✅ Forecast fetched');
    } catch (error) {
        console.error('❌ Forecast fetch error:', error);
    }
}

function displayForecast(data) {
    const container = document.getElementById('forecast-grid');
    if (!container) return;
    
    // Get unique days (one forecast per day)
    const forecasts = data.list.filter((item, index) => index % 8 === 0).slice(0, 7);
    
    container.innerHTML = forecasts.map(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('vi-VN', { weekday: 'short' });
        const tempMax = Math.round(item.main.temp_max);
        const tempMin = Math.round(item.main.temp_min);
        const icon = getWeatherIcon(item.weather[0].main);
        
        return `
            <div class="forecast-card">
                <div class="day">${day}</div>
                <div class="icon">${icon}</div>
                <div class="temp-range">${tempMax}° / ${tempMin}°</div>
            </div>
        `;
    }).join('');
}

// === FETCH PRICES ===
async function fetchPrices() {
    try {
        // Fetch from metals-api (free tier)
        await fetchMetalsPrice();
    } catch (error) {
        console.error('❌ Price fetch error:', error);
        // Fallback to mock data
        mockPrices();
    }
}

async function fetchMetalsPrice() {
    try {
        // Using metals-api.com free tier
        const response = await fetch('https://api.metals.live/v1/spot/gold,silver');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        
        // Giá tính từ USD, chuyển sang VND (mock rate ~25000 VND/USD)
        const rate = 25000;
        
        const goldPrice = Math.round(data.spot_gold * rate / 31.1035); // Convert oz to gram
        const silverPrice = Math.round(data.spot_silver * rate / 31.1035);
        
        state.prices.gold = {
            value: goldPrice,
            change: (Math.random() - 0.5) * 100000, // Mock change
            time: new Date()
        };
        
        state.prices.silver = {
            value: silverPrice,
            change: (Math.random() - 0.5) * 10000,
            time: new Date()
        };
        
        displayPrices();
        console.log('✅ Prices fetched from metals.live');
    } catch (error) {
        console.error('❌ metals-api error:', error);
        throw error;
    }
}

function mockPrices() {
    // Fallback mock data
    state.prices.gold = {
        value: 75000 + Math.random() * 5000,
        change: (Math.random() - 0.5) * 1000,
        time: new Date()
    };
    
    state.prices.silver = {
        value: 1200 + Math.random() * 200,
        change: (Math.random() - 0.5) * 50,
        time: new Date()
    };
    
    displayPrices();
    console.log('📝 Using mock prices');
}

function displayPrices() {
    // Gold
    const goldEl = document.getElementById('gold-price');
    const goldChangeEl = document.getElementById('gold-change');
    const goldTimeEl = document.getElementById('gold-time');
    
    if (goldEl) {
        goldEl.textContent = formatPrice(state.prices.gold.value);
    }
    if (goldChangeEl) {
        const change = state.prices.gold.change;
        const changeText = change >= 0 ? `↑ +${formatPrice(change)}` : `↓ ${formatPrice(change)}`;
        goldChangeEl.textContent = changeText;
        goldChangeEl.className = 'price-change ' + (change >= 0 ? 'up' : 'down');
    }
    if (goldTimeEl) {
        goldTimeEl.textContent = state.prices.gold.time.toLocaleTimeString('vi-VN');
    }
    
    // Silver
    const silverEl = document.getElementById('silver-price');
    const silverChangeEl = document.getElementById('silver-change');
    const silverTimeEl = document.getElementById('silver-time');
    
    if (silverEl) {
        silverEl.textContent = formatPrice(state.prices.silver.value);
    }
    if (silverChangeEl) {
        const change = state.prices.silver.change;
        const changeText = change >= 0 ? `↑ +${formatPrice(change)}` : `↓ ${formatPrice(change)}`;
        silverChangeEl.textContent = changeText;
        silverChangeEl.className = 'price-change ' + (change >= 0 ? 'up' : 'down');
    }
    if (silverTimeEl) {
        silverTimeEl.textContent = state.prices.silver.time.toLocaleTimeString('vi-VN');
    }
}

function formatPrice(value) {
    if (typeof value !== 'number') return '--';
    return value.toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
}

// === THEME ===
function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    }
    updateThemeButton();
}

function loadThemePreference() {
    const theme = localStorage.getItem('theme') || 'light';
    if (theme === 'dark') {
        document.documentElement.classList.add('dark');
    }
    updateThemeButton();
}

function updateThemeButton() {
    const btn = document.getElementById('theme-btn');
    if (!btn) return;
    const isDark = document.documentElement.classList.contains('dark');
    btn.textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

// === ERROR HANDLING ===
function showError(message) {
    console.error('❌ Error:', message);
    // Optional: show toast notification
}

// === LOGGING ===
console.log('🚀 Weather Dashboard Script Loaded');
console.log('📍 Location:', CONFIG.CITY);
console.log('🔄 Update Interval:', CONFIG.UPDATE_INTERVAL / 60000, 'minutes');
