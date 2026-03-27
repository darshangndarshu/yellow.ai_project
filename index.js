const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
require('dotenv').config();

const ORDERS_FILE_PATH = path.resolve(__dirname, 'orders.json');
const OPENWEATHER_BASE = 'https://api.openweathermap.org/data/2.5/weather';
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.error('ERROR: API_KEY is missing in .env. Please add API_KEY=your_api_key_here');
  process.exit(1);
}

function generateApologyMessage(customer, city, weatherCondition) {
  let weatherPhrase;

  const condition = (weatherCondition || '').toLowerCase();
  if (condition.includes('rain')) {
    weatherPhrase = 'heavy rain';
  } else if (condition.includes('snow')) {
    weatherPhrase = 'snowy conditions';
  } else if (condition.includes('extreme')) {
    weatherPhrase = 'extreme weather';
  } else if (condition.trim().length > 0) {
    weatherPhrase = condition;
  } else {
    weatherPhrase = 'unexpected weather';
  }

  return `Hi ${customer}, your order to ${city} is delayed due to ${weatherPhrase}. We appreciate your patience!`;
}

async function fetchWeather(city) {
  const url = `${OPENWEATHER_BASE}?q=${encodeURIComponent(city)}&appid=${API_KEY}`;
  try {
    console.log(`  → Fetching weather for: ${city}`);
    const response = await axios.get(url, { timeout: 10000 });
    console.log(`  ✓ Success: ${city} (Weather: ${response.data.weather[0].main})`);
    return response.data;
  } catch (error) {
    // Keep error details for logging in processOrders
    throw new Error(`Weather fetch failed for ${city}: ${error.response?.data?.message || error.message}`);
  }
}

async function processOrders() {
  console.log('Loading orders from orders.json...');
  const raw = await fs.readFile(ORDERS_FILE_PATH, 'utf8');
  const orders = JSON.parse(raw);
  console.log(`✓ Loaded ${orders.length} orders\n`);

  console.log('📡 STEP 1: Launching parallel weather requests using Promise.all()');
  console.log(`   Initiating ${orders.length} concurrent API calls:\n`);
  
  // Create promises for all weather requests
  const weatherPromises = orders.map((order) =>
    fetchWeather(order.city)
      .then((weatherData) => ({ order, weatherData }))
      .catch((error) => ({ order, error }))
  );

  console.log(`✓ All ${weatherPromises.length} requests sent in parallel\n`);
  
  console.log('⏳ STEP 2: Waiting for all responses (Promise.all blocking point)...\n');
  const results = await Promise.all(weatherPromises);

  console.log(`✓ All parallel requests completed!\n`);
  
  console.log('📊 STEP 3: Processing results and applying weather logic:\n');

  let updated = false;
  let delayedCount = 0;
  let errorCount = 0;

  results.forEach((result, index) => {
    const { order, weatherData, error } = result;

    if (error) {
      console.error(`  ✗ [Error Handler Active] Order ${order.order_id}: ${error.message}`);
      console.error(`    → Graceful handling: Order skipped, processing continues\n`);
      errorCount++;
      return;
    }

    const mainWeather = weatherData.weather?.[0]?.main || '';
    const isDelayWeather = ['Rain', 'Snow', 'Extreme'].includes(mainWeather);

    if (isDelayWeather) {
      if (order.status !== 'Delayed') {
        order.status = 'Delayed';
        updated = true;
        delayedCount++;
      }
      const apology = generateApologyMessage(order.customer, order.city, mainWeather);
      console.log(`  ⚠️  [Weather Match] Order ${order.order_id}: Status updated to DELAYED`);
      console.log(`      ${apology}\n`);
    } else {
      console.log(`  ✓ Order ${order.order_id} for ${order.customer} in ${order.city} is OK (weather: ${mainWeather})\n`);
    }
  });

  console.log('📝 STEP 4: Persisting changes:\n');
  if (updated) {
    await fs.writeFile(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf8');
    console.log(`  ✓ orders.json updated with ${delayedCount} delayed order(s)\n`);
  } else {
    console.log('  ℹ️  No status updates needed (no delayed weather conditions)\n');
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log('SUMMARY:');
  console.log(`  • Total Orders: ${orders.length}`);
  console.log(`  • Delayed Orders: ${delayedCount}`);
  console.log(`  • Error Handling Events: ${errorCount}`);
  console.log(`  • Parallel Requests: Yes (Promise.all)`);
  console.log(`  • Status: ✓ Processing complete`);
  console.log('═══════════════════════════════════════════════════════════\n');
}

processOrders().catch((err) => {
  console.error('Unexpected error during processing:', err);
  process.exit(1);
});