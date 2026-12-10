"use client";

import { useState } from "react";
import AskLocation from "@/components/AskLocation";

const weatherDescriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
};

export default function WeatherWidget() {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Receive GPS coordinates from AskLocation
    const handleLocation = async (coordinates) => {
        if (!coordinates) {
            setError("Unable to access your location. Please allow location permission.");
            return;
        }

        setLoading(true);
        setError("");
        setWeather(null);

        try {
            const { latitude, longitude } = coordinates;

            // Pass user's GPS coordinates to the weather API
            const response = await fetch(
                `/api/weather?latitude=${latitude}&longitude=${longitude}`,
                {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store"
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to fetch weather.");
            }

            setWeather(data);

        } catch (err) {
            setError(err.message || "Unable to retrieve weather.");
        } finally {
            setLoading(false);
        }
    };

    const current = weather?.current;
    const today = weather?.daily;

    const weatherCode = current?.weather_code;

    const rainProbability =
        today?.precipitation_probability_max?.[0] ?? 0;

    const rainfall =
        today?.precipitation_sum?.[0] ?? 0;

    const dangerousWeather =
        rainProbability >= 70 ||
        rainfall >= 50 ||
        [65, 82, 95, 96, 99].includes(weatherCode);

    return (
        <div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-white shadow-lg backdrop-blur-md">

            <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-cyan-100">
                    LOCAL WEATHER
                </p>

                <span className="text-xs text-blue-100">
                    Your Current Location
                </span>
            </div>

            {!weather && !loading && (
                <div className="mt-4">
                    <p className="mb-3 text-sm text-blue-100">
                        Get weather information for your current location.
                    </p>

                    <AskLocation callBack={handleLocation} />
                </div>
            )}

            {loading && (
                <p className="mt-4 text-sm text-blue-100">
                    Fetching your local weather...
                </p>
            )}

            {error && (
                <div className="mt-3 rounded-lg bg-red-500/20 p-3">
                    <p className="text-sm text-red-100">{error}</p>
                </div>
            )}

            {weather && (
                <>
                    <div className="mt-3 flex items-center gap-3">
                        <p className="text-4xl font-bold">
                            {Math.round(current.temperature_2m)}°C
                        </p>
                        {/* move the weatherDescription to just beside the right of current.temperature */}
                        <p className="mt-3 text-sm text-blue-100">
                            {weatherDescriptions[weatherCode] || "Unknown conditions"}
                        </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">

                        <div>
                            <p className="text-blue-200">Rain probability</p>
                            <p className="font-semibold">{rainProbability}%</p>
                        </div>

                        <div>
                            <p className="text-blue-200">Expected rainfall</p>
                            <p className="font-semibold">{rainfall} mm</p>
                        </div>

                        <div>
                            <p className="text-blue-200">Humidity</p>
                            <p className="font-semibold">
                                {current.relative_humidity_2m}%
                            </p>
                        </div>

                        <div>
                            <p className="text-blue-200">Wind speed</p>
                            <p className="font-semibold">
                                {current.wind_speed_10m} km/h
                            </p>
                        </div>

                    </div>

                    {dangerousWeather && (
                        <div className="mt-4 rounded-lg border border-red-300/40 bg-red-500/20 p-3">
                            <p className="text-sm font-bold text-red-100">
                                Potential Weather Risk
                            </p>

                            <p className="mt-1 text-xs text-white">
                                Forecast conditions indicate potentially
                                hazardous weather. Follow official local
                                weather and disaster management advisories.
                            </p>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setWeather(null)}
                        className="mt-4 text-xs font-semibold text-cyan-200 underline"
                    >
                        Refresh Location
                    </button>
                </>
            )}

            <p className="mt-2 text-xs text-blue-200">
                Weather data by{" "}
                <a
                    href="https://open-meteo.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                >
                    Open-Meteo.com
                </a>
            </p>

        </div>
    );
}
