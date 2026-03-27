# Weather Order App

A simple Node.js app that processes a list of orders, checks weather conditions via OpenWeatherMap, and marks deliveries as delayed when severe weather exists.

## Features

- Loads orders from `orders.json`
- Fetches weather for each city via OpenWeatherMap API
- Uses `Promise.all` for parallel API calls
- Marks orders as `Delayed` if weather is `Rain`, `Snow`, or `Extreme`
- Generates dynamic apology messages
- Continues processing on invalid city errors
- Persists updated statuses back to `orders.json`

## Prerequisites

- Node.js 16+
- An OpenWeatherMap API key (https://openweathermap.org/api)

## Setup

1. Clone or copy the repository
2. `cd weather-order-app`
3. `npm install`
4. Create `.env` file:
   ```
   API_KEY=your_api_key_here
   ```

## Run

```bash
node index.js
```

## Expected output

- "Weather fetched in parallel"
- Some orders may become `Delayed`
- Errors logged for invalid cities
- Apology messages printed
- `orders.json` updated

### Example console output

```
Loading orders from orders.json...
Fetching weather in parallel for all cities...
Hi Alice Smith, your order to New York is delayed due to heavy rain. We appreciate your patience!
Order 1002 for Bob Jones in Mumbai is OK (weather: Clear).
Order 1003 for Charlie Green in London is OK (weather: Clouds).
ERROR: Weather fetch failed for InvalidCity123: city not found
orders.json updated with current statuses.
Processing complete.
```

## Notes

- Use `axios` for API calls
- Use `dotenv` for secret management
- Keep the app robust with error handling and async clean code
