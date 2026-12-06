"use client";

export function openGoogleMaps(targets, travelMode = "driving") {
    if (!Array.isArray(targets) || targets.length === 0) {
        alert("No destination provided");
        return;
    }

    // Validate coordinates
    const validTargets = targets.filter((point) => {
        const lat = Number(point.latitude);
        const lng = Number(point.longitude);

        return (
            Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            lat >= -90 &&
            lat <= 90 &&
            lng >= -180 &&
            lng <= 180
        );
    });

    if (validTargets.length === 0) {
        alert("Invalid destination coordinates");
        return;
    }

    // Last point is the final destination.
    const destination = validTargets[validTargets.length - 1];

    // Intermediate points become waypoints.
    const waypoints = validTargets.slice(0, -1);

    const params = new URLSearchParams({
        api: "1",
        destination: `${destination.latitude},${destination.longitude}`,
        travelmode: travelMode
    });

    // Do not specify origin: Google Maps can use
    // the client's current location as the starting point.
    if (waypoints.length > 0) {
        params.set(
            "waypoints",
            waypoints
                .map((point) => `${point.latitude},${point.longitude}`)
                .join("|")
        );
    }

    params.set("dir_action", "navigate");

    const url = `https://www.google.com/maps/dir/?${params.toString()}`;

    window.open(url, "_blank", "noopener,noreferrer");
}

export default function MapDirectionsButton({
    targets,
    children = "Open in Google Maps",
    travelMode = "driving",
    className = ""
}) {
    return (
        <button
            type="button"
            className={className}
            onClick={() => openGoogleMaps(targets, travelMode)}
        >
            {children}
        </button>
    );
}
