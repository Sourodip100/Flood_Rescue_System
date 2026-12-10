
import { NextResponse } from "next/server";
// import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function GET(request) {
    try {
        // 1. Authenticate Citizen
        const user = getUser(request);

        if (!user || !["Citizen", "Rescuer", "Operator"].includes(user.role)) {
            return NextResponse.json(
                { success: false, message: "Unauthorized access." },
                { status: 401 }
            );
        }

        // 2. Read GPS coordinates
        const { searchParams } = new URL(request.url);

        const latitude = Number(searchParams.get("latitude"));
        const longitude = Number(searchParams.get("longitude"));

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180 ||
            !searchParams.has("latitude") ||
            !searchParams.has("longitude")
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Valid GPS latitude and longitude are required."
                },
                { status: 400 }
            );
        }

        // 3. Fetch 7-day forecast from Open-Meteo
        const weatherUrl = new URL(
            "https://api.open-meteo.com/v1/forecast"
        );

        weatherUrl.search = new URLSearchParams({
            latitude: String(latitude),
            longitude: String(longitude),

            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "rain",
                "weather_code",
                "wind_speed_10m",
                "wind_direction_10m",
                "wind_gusts_10m"
            ].join(","),

            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "precipitation_sum",
                "precipitation_probability_max",
                "wind_speed_10m_max",
                "wind_gusts_10m_max",
                "uv_index_max",
                "sunrise",
                "sunset"
            ].join(","),

            forecast_days: "7",
            timezone: "auto",
            temperature_unit: "celsius",
            wind_speed_unit: "kmh",
            precipitation_unit: "mm",
            cell_selection: "land"
        }).toString();

        const weatherResponse = await fetch(weatherUrl, {
            method: "GET",
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        });

        if (!weatherResponse.ok) {
            throw new Error(
                `Open-Meteo API returned ${weatherResponse.status}`
            );
        }

        const weatherData = await weatherResponse.json();

        if (!weatherData.current || !weatherData.daily) {
            throw new Error("Incomplete weather data received.");
        }

        // 4. Return weather information
        return NextResponse.json({
            success: true,
            location: {
                latitude: weatherData.latitude,
                longitude: weatherData.longitude,
                elevation: weatherData.elevation,
                timezone: weatherData.timezone
            },
            current: weatherData.current,
            daily: weatherData.daily,
            units: {
                current: weatherData.current_units,
                daily: weatherData.daily_units
            },
            source: "Open-Meteo",
            sourceUrl: "https://open-meteo.com/"
        });

    } catch (error) {
        console.error("Citizen weather API error:", error);

        return NextResponse.json(
            {
                success: false,
                message:
                    error.name === "TimeoutError"
                        ? "Weather service timed out. Please try again."
                        : "Unable to retrieve weather information."
            },
            { status: 500 }
        );
    }
}