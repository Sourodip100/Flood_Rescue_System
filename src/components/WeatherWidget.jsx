"use client";

import { useState } from "react";
import AskLocation from "@/components/AskLocation";
import { useCitizenLanguage } from "@/components/CitizenLanguageContext";

const weatherDescriptionKeys = {
    0: "weatherClearSky",
    1: "weatherMainlyClear",
    2: "weatherPartlyCloudy",
    3: "weatherOvercast",
    45: "weatherFog",
    48: "weatherRimeFog",
    51: "weatherLightDrizzle",
    53: "weatherModerateDrizzle",
    55: "weatherDenseDrizzle",
    61: "weatherSlightRain",
    63: "weatherModerateRain",
    65: "weatherHeavyRain",
    71: "weatherSlightSnow",
    73: "weatherModerateSnow",
    75: "weatherHeavySnow",
    80: "weatherRainShowers",
    81: "weatherModerateRainShowers",
    82: "weatherViolentRainShowers",
    95: "weatherThunderstorm",
    96: "weatherThunderstormHail",
    99: "weatherSevereThunderstormHail",
};

export default function WeatherWidget() {
    const { t } = useCitizenLanguage();

    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLocation = async (coordinates) => {
        if (!coordinates) {
            setError(t("weatherLocationError"));
            return;
        }

        setLoading(true);
        setError("");
        setWeather(null);

        try {
            const { latitude, longitude } = coordinates;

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
                throw new Error(data.message || t("weatherFetchError"));
            }

            setWeather(data);

        } catch (err) {
            setError(err.message || t("weatherFetchError"));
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
                    {t("localWeather")}
                </p>

                <span className="text-xs text-blue-100">
                    {t("currentLocation")}
                </span>
            </div>

            {!weather && !loading && (
                <div className="mt-4">
                    <p className="mb-3 text-sm text-blue-100">
                        {t("getLocalWeather")}
                    </p>

                    <AskLocation callBack={handleLocation} />
                </div>
            )}

            {loading && (
                <p className="mt-4 text-sm text-blue-100">
                    {t("fetchingWeather")}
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

                        <p className="text-sm text-blue-100">
                            {t(
                                weatherDescriptionKeys[weatherCode] ||
                                "weatherUnknown"
                            )}
                        </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">

                        <div>
                            <p className="text-blue-200">
                                {t("rainProbability")}
                            </p>
                            <p className="font-semibold">
                                {rainProbability}%
                            </p>
                        </div>

                        <div>
                            <p className="text-blue-200">
                                {t("expectedRainfall")}
                            </p>
                            <p className="font-semibold">
                                {rainfall} mm
                            </p>
                        </div>

                        <div>
                            <p className="text-blue-200">
                                {t("humidity")}
                            </p>
                            <p className="font-semibold">
                                {current.relative_humidity_2m}%
                            </p>
                        </div>

                        <div>
                            <p className="text-blue-200">
                                {t("windSpeed")}
                            </p>
                            <p className="font-semibold">
                                {current.wind_speed_10m} km/h
                            </p>
                        </div>

                    </div>

                    {dangerousWeather && (
                        <div className="mt-4 rounded-lg border border-red-300/40 bg-red-500/20 p-3">
                            <p className="text-sm font-bold text-red-100">
                                {t("potentialWeatherRisk")}
                            </p>

                            <p className="mt-1 text-xs text-white">
                                {t("weatherRiskDescription")}
                            </p>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setWeather(null)}
                        className="mt-4 text-xs font-semibold text-cyan-200 underline"
                    >
                        {t("refreshLocation")}
                    </button>
                </>
            )}

            <p className="mt-2 text-xs text-blue-200">
                {t("weatherAttribution")}{" "}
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
