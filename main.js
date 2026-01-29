// Configuration
const DEFAULT_CITY = 'New York';

// UI Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const geoBtn = document.getElementById('geo-btn');
const cityNameEl = document.getElementById('city-name');
const currentDateEl = document.getElementById('current-date');
const temperatureEl = document.getElementById('temperature');
const descriptionEl = document.getElementById('weather-description');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const feelsLikeEl = document.getElementById('feels-like');
const visibilityEl = document.getElementById('visibility');
const forecastContainer = document.getElementById('forecast-container');
const iconContainer = document.getElementById('weather-icon-container');

let currentUnit = 'celsius';
let currentWeatherData = null;

// Weather Code Mapping (WMO Code to Lucide Icon & Text)
const weatherCodeMap = {
    0: { icon: 'sun', text: 'Clear Sky', class: 'day' },
    1: { icon: 'cloud-sun', text: 'Mainly Clear', class: 'day' },
    2: { icon: 'cloud-sun', text: 'Partly Cloudy', class: 'cloudy' },
    3: { icon: 'cloud', text: 'Overcast', class: 'cloudy' },
    45: { icon: 'cloud-fog', text: 'Foggy', class: 'cloudy' },
    48: { icon: 'cloud-fog', text: 'Rime Fog', class: 'cloudy' },
    51: { icon: 'cloud-drizzle', text: 'Light Drizzle', class: 'rain' },
    61: { icon: 'cloud-rain', text: 'Slight Rain', class: 'rain' },
    63: { icon: 'cloud-rain', text: 'Moderate Rain', class: 'rain' },
    65: { icon: 'cloud-rain', text: 'Heavy Rain', class: 'rain' },
    71: { icon: 'cloud-snow', text: 'Slight Snow', class: 'cloudy' },
    77: { icon: 'cloud-snow', text: 'Snow Grains', class: 'cloudy' },
    80: { icon: 'cloud-rain-wind', text: 'Rain Showers', class: 'rain' },
    95: { icon: 'cloud-lightning', text: 'Thunderstorm', class: 'rain' },
};

// Initialize app
async function init() {
    updateDate();

    // Try to get current location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                getCityName(latitude, longitude);
                fetchWeatherData(latitude, longitude);
            },
            () => {
                handleSearch(DEFAULT_CITY);
            }
        );
    } else {
        handleSearch(DEFAULT_CITY);
    }
}

function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
}

// Fetch City Name from Lat/Lon (Reverse Geocoding)
async function getCityName(lat, lon) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
        const data = await response.json();
        cityNameEl.textContent = data.address.city || data.address.town || data.address.village || 'Your Location';
    } catch (error) {
        console.error('Error fetching city name:', error);
    }
}

// Fetch Weather Data (Open-Meteo)
async function fetchWeatherData(lat, lon, cityName) {
    document.body.classList.add('loading');

    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

        const response = await fetch(url);
        if (!response.ok) throw new Error('Weather data fetch failed');

        const data = await response.json();
        currentWeatherData = data;

        if (cityName) cityNameEl.textContent = cityName;
        updateUI(data);

    } catch (error) {
        console.error('Error:', error);
        alert('Could not fetch weather data. Please try again.');
    } finally {
        setTimeout(() => {
            document.body.classList.remove('loading');
        }, 500);
    }
}

// Handle Search
async function handleSearch(cityName) {
    if (!cityName) return;

    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${cityName}&limit=1`);
        const data = await response.json();

        if (data.length > 0) {
            const { lat, lon, display_name } = data[0];
            const cityShortName = display_name.split(',')[0];
            fetchWeatherData(lat, lon, cityShortName);
        } else {
            alert('City not found. Please try another one.');
        }
    } catch (error) {
        console.error('Search error:', error);
    }
}

// Update UI Components
function updateUI(data) {
    const current = data.current;
    const daily = data.daily;
    const weather = weatherCodeMap[current.weather_code] || { icon: 'cloud', text: 'Cloudy', class: 'cloudy' };

    // Set background class
    document.body.classList.remove('day', 'night', 'cloudy', 'rain');
    document.body.classList.add(weather.class);

    // Current weather
    temperatureEl.textContent = Math.round(current.temperature_2m);
    descriptionEl.textContent = weather.text;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;
    feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
    visibilityEl.textContent = `${(current.visibility / 1000).toFixed(1)} km`;

    // Main Icon
    iconContainer.innerHTML = `<i data-lucide="${weather.icon}"></i>`;

    // Forecast
    forecastContainer.innerHTML = '';
    for (let i = 1; i < 6; i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const forecastWeather = weatherCodeMap[daily.weather_code[i]] || { icon: 'cloud' };

        const maxTemp = currentUnit === 'celsius' ?
            Math.round(daily.temperature_2m_max[i]) :
            Math.round((daily.temperature_2m_max[i] * 9 / 5) + 32);

        const forecastItem = document.createElement('div');
        forecastItem.className = 'forecast-item';
        forecastItem.innerHTML = `
            <div class="forecast-date">${dayName}</div>
            <i data-lucide="${forecastWeather.icon}" class="forecast-icon"></i>
            <div class="forecast-temp">${maxTemp}°</div>
        `;
        forecastContainer.appendChild(forecastItem);
    }

    // Re-initialize symbols
    lucide.createIcons();
}

function convertTemp(temp, to) {
    if (to === 'fahrenheit') return (temp * 9 / 5) + 32;
    return temp;
}

function updateTemperatureDisplays() {
    if (!currentWeatherData) return;

    const temp = currentWeatherData.current.temperature_2m;
    const feels = currentWeatherData.current.apparent_temperature;

    if (currentUnit === 'fahrenheit') {
        temperatureEl.textContent = Math.round(convertTemp(temp, 'fahrenheit'));
        feelsLikeEl.textContent = `${Math.round(convertTemp(feels, 'fahrenheit'))}°F`;
        document.querySelector('.unit').textContent = '°F';
    } else {
        temperatureEl.textContent = Math.round(temp);
        feelsLikeEl.textContent = `${Math.round(feels)}°C`;
        document.querySelector('.unit').textContent = '°C';
    }

    updateUI(currentWeatherData); // Refresh forecast as well
}

// Event Listeners
searchBtn.addEventListener('click', () => handleSearch(cityInput.value));
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch(cityInput.value);
});

temperatureEl.parentElement.addEventListener('click', () => {
    currentUnit = currentUnit === 'celsius' ? 'fahrenheit' : 'celsius';
    updateTemperatureDisplays();
});

geoBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            getCityName(latitude, longitude);
            fetchWeatherData(latitude, longitude);
        });
    }
});

// Run init
init();
