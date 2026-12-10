"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Suspense } from "react";
import Header from "@/components/Header";
import Slidebar from "@/components/Slidebar";
import Map from "@/components/Map";
import NotificationBell from "@/components/NotificationBell";
import { useRouter, useSearchParams } from "next/navigation";
import { UserCircle } from "lucide-react";

const sidebarItems = [
    { text: "Dashboard", icon: <i className="fa-solid fa-house"></i>, url: "/rescuer?tab=overview" },
    { text: "Assigned Requests", icon: <i className="fas fa-tasks"></i>, url: "/rescuer?tab=assigned" },
    { text: "Ongoing Requests", icon: <i className="fas fa-sync-alt"></i>, url: "/rescuer?tab=ongoing" },
    { text: "Resource Inventory", icon: <i className="fas fa-boxes"></i>, url: "/rescuer?tab=inventory" },
    { text: "Rescue History", icon: <i className="fas fa-history"></i>, url: "/rescuer?tab=history" },
    { text: "Profile", icon: <i className="fas fa-user"></i>, url: "/rescuer/profile" },
];

const DEFAULT_UNITS = {
    FOOD_SUPPLY: "packets",
    MEDICAL_KIT: "kits",
    LIFE_JACKET: "pieces",
    WATER_SUPPLY: "bottles",
    BOAT: "boats",
    AMBULANCE: "vehicles",
    RESCUE_KIT: "kits",
    BLANKET: "pieces",
    CLOTHING: "sets",
    RESCUE_ROPE: "pieces",
    OXYGEN_CYLINDER: "cylinders",
    BABY_SUPPLIES: "packs",
    SANITARY_KIT: "kits",
    FLASHLIGHT: "pieces",
    BATTERY: "pieces",
    FUEL: "litres",
};

function formatResourceName(name = "") {
    return name
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeResources(resources) {
    if (typeof resources === "string") {
        try {
            resources = JSON.parse(resources);
        } catch {
            return [];
        }
    }

    if (!Array.isArray(resources)) return [];

    return resources.map((resource) => {
        if (typeof resource === "string") {
            return {
                name: resource,
                unit: DEFAULT_UNITS[resource] || "units",
                quantity: 0,
            };
        }

        return {
            ...resource,
            name: resource.name,
            unit: resource.unit || DEFAULT_UNITS[resource.name] || "units",
            quantity: Number(resource.quantity) || 0,
        };
    });
}

function StatCard({ title, value, icon, color }) {
    return (
        <div className="bg-white rounded-xl shadow p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white text-xl ${color}`}>
                <i className={icon}></i>
            </div>
            <div>
                <p className="text-gray-500 text-sm">{title}</p>
                <h2 className="text-2xl font-bold text-gray-800">{value}</h2>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        ASSIGNED: "bg-blue-100 text-blue-700 h-6",
        IN_PROGRESS: "bg-yellow-100 text-yellow-700 h-6",
        RESCUED: "bg-green-100 text-green-700 h-6",
        PENDING: "bg-gray-100 text-gray-700 h-6",
    };

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status] || "bg-gray-100 text-gray-700"}`}>
            {(status || "UNKNOWN").replaceAll("_", " ")}
        </span>
    );
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    if ([lat1, lon1, lat2, lon2].some((value) => value == null || !Number.isFinite(Number(value)))) return null;
    const rad = (value) => Number(value) * Math.PI / 180;
    const dLat = rad(Number(lat2) - Number(lat1));
    const dLon = rad(Number(lon2) - Number(lon1));
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getSuggestedResources(types = []) {
    const text = types.join(" ").toLowerCase();
    const result = new Set();
    if (/flood|water|drown|boat|stranded|trapped|evacuat|rescue/.test(text)) ["BOAT", "LIFE_JACKET", "RESCUE_ROPE", "RESCUE_KIT"].forEach(x => result.add(x));
    if (/medical|injur|health|sick|ambulance|breath|oxygen/.test(text)) ["MEDICAL_KIT", "AMBULANCE", "OXYGEN_CYLINDER"].forEach(x => result.add(x));
    if (/food|hunger|starv/.test(text)) result.add("FOOD_SUPPLY");
    if (/water|thirst|drink/.test(text)) result.add("WATER_SUPPLY");
    if (/cold|shelter|homeless|weather/.test(text)) ["BLANKET", "CLOTHING"].forEach(x => result.add(x));
    if (/baby|infant|child/.test(text)) result.add("BABY_SUPPLIES");
    if (/sanitary|hygiene|woman|menstrual/.test(text)) result.add("SANITARY_KIT");
    if (/dark|night|electric|power/.test(text)) ["FLASHLIGHT", "BATTERY"].forEach(x => result.add(x));
    return [...result];
}

function TaskCard({ task, onUpdate, onComplete, updating, resources = [], rescuerPosition }) {
    const isAssigned = task.status === "ASSIGNED";
    const isOngoing = task.status === "IN_PROGRESS";
    const [selected, setSelected] = useState([]);
    const [quantities, setQuantities] = useState({});
    const [showMore, setShowMore] = useState(false);
    const available = resources.filter(item => item.quantity > 0);
    const suggestedNames = getSuggestedResources(task.emergencyType || []);
    const suggested = available.filter(item => suggestedNames.includes(item.name) && !selected.includes(item.name));
    const additional = available.filter(item => !suggestedNames.includes(item.name) && !selected.includes(item.name));
    const distance = rescuerPosition ? calculateDistance(rescuerPosition.latitude, rescuerPosition.longitude, task.latitude, task.longitude) : null;

    const add = name => setSelected(previous => previous.includes(name) ? previous : [...previous, name]);
    const remove = name => {
        setSelected(previous => previous.filter(item => item !== name));
        setQuantities(previous => { const next = { ...previous }; delete next[name]; return next; });
    };
    const complete = () => {
        const used = selected.map(name => ({ name, quantity: Number(quantities[name]) }));
        if (used.some(item => !Number.isInteger(item.quantity) || item.quantity <= 0)) {
            window.alert("Enter a valid positive quantity for every selected resource.");
            return;
        }
        for (const item of used) {
            const stock = available.find(resource => resource.name === item.name);
            if (!stock || item.quantity > stock.quantity) {
                window.alert(`Insufficient ${formatResourceName(item.name)} stock.`);
                return;
            }
        }
        onComplete(task.id, used);
    };

    return (
        <div className="bg-white rounded-xl shadow p-5 space-y-3">
            <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">{task.name || `Rescue Request #${task.id}`}</h3>
                    <p className="text-sm text-gray-500">Request ID: #{task.id}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 h-6 text-xs font-bold ${
                        task.urgency === "CRITICAL"
                            ? "bg-red-100 text-red-700"
                            : task.urgency === "HIGH"
                            ? "bg-orange-100 text-orange-700"
                            : task.urgency === "MEDIUM"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-green-100 text-green-700"
                        }`}>
                        {task.urgency || "MEDIUM"} PRIORITY
                    </span>
                    <StatusBadge status={task.status} />
                </div>
            </div>
            {/* <div className="flex">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600 w-1/2">
                    <p><i className="fa-solid fa-location-dot mr-2 text-red-500"></i>{task.pin || "Location not available"}</p>
                    <p><i className="fa-solid fa-users mr-2 text-blue-500"></i>{task.peopleAffected} people affected</p>
                    <p><i className="fa-solid fa-triangle-exclamation mr-2 text-orange-500"></i>Urgency: {task.urgency || "MEDIUM"}</p>
                    {task.createdAt && <p><i className="fa-regular fa-clock mr-2"></i>{new Date(task.createdAt).toLocaleString()}</p>}
                </div>
                <div>
                    <Map targets={[{latitude: rescuerPosition.latitude, longitude: rescuerPosition.longitude},{latitude: task.latitude,longitude: task.longitude}]} >
                        <img src={"https://www.dreamstime.com/location-symbols-using-map-pointers-d-web-environment-location-symbols-using-map-pointers-d-web-environment-image347703457"} alt="Rescuer" className="w-6 h-6" />
                        <p className="text-xs text-gray-500">Show directions</p>
                    </Map>
                </div>
            </div> */}
            <div className="flex flex-col sm:flex-row gap-4 items-stretch">

                {/* LEFT: Rescue Details */}
                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-600 content-center">
                    <p className="flex items-center"><i className="fa-solid fa-location-dot mr-2 text-red-500"></i><span>{task.pin || "Location not available"}</span></p>
                    <p className="flex items-center"><i className="fa-solid fa-users mr-2 text-blue-500"></i><span>{task.peopleAffected} people affected</span></p>
                    <p className="flex items-center"><i className="fa-solid fa-triangle-exclamation mr-2 text-orange-500"></i><span>Urgency: {task.urgency || "MEDIUM"}</span></p>
                    {task.createdAt && (
                        <p className="flex items-center">
                            <i className="fa-regular fa-clock mr-2 text-gray-400"></i>
                            <span>{new Date(task.createdAt).toLocaleString()}</span>
                        </p>
                    )}
                </div>

                {/* RIGHT: Clickable Map Preview */}
                <div></div>
                <a href={`https://www.google.com/maps/dir/?api=1&origin=${rescuerPosition.latitude},${rescuerPosition.longitude}&destination=${task.latitude},${task.longitude}&travelmode=driving`} target="_blank" rel="noopener noreferrer" 
                className="w-full sm:w-52 h-26 sm:h-22 shrink-0 relative rounded-xl overflow-hidden border shadow-sm block group">
                    <div className="absolute inset-0 bg-[#e8eee5]">
                        <svg viewBox="0 0 300 160" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
                            <path d="M0 0 L100 0 L70 55 L0 75Z" fill="#d5e8ce" />
                            <path d="M210 80 L300 50 L300 160 L190 160Z" fill="#d5e8ce" />

                            <path d="M-20 120 L320 30" stroke="white" strokeWidth="13" fill="none" />
                            <path d="M80 -20 L180 180" stroke="white" strokeWidth="11" fill="none" />
                            <path d="M-20 45 L320 125" stroke="white" strokeWidth="8" fill="none" />

                            {/* Main road */}
                            <path d="M-20 145 L320 65" stroke="#f8d99a" strokeWidth="7" fill="none" />
                            <path d="M-20 145 L320 65" stroke="white" strokeWidth="2" fill="none" />

                            {/* Route */}
                            <path d="M75 105 Q140 65 220 55" stroke="#2563eb" strokeWidth="4" strokeDasharray="6 4" fill="none"/>
                            <circle cx="75" cy="105" r="8" fill="#2563eb" stroke="white" strokeWidth="3" />
                            <circle cx="220" cy="55" r="9" fill="#dc2626" stroke="white" strokeWidth="3" />
                        </svg>
                    </div>

                    {/* Bottom overlay */}
                    <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 py-2 text-white text-xs font-semibold bg-gradient-to-t from-black/80 to-transparent">
                        <span>
                            <i className="fa-solid fa-map-location-dot mr-1"></i>
                            View Route
                        </span>
                        <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    </div>
                </a>
            </div>

            {task.emergencyType?.length > 0 && <div className="flex flex-wrap gap-2">{task.emergencyType.map(type => <span key={type} className="bg-orange-50 text-orange-700 px-2 py-1 rounded text-xs">{type}</span>)}</div>}
            {task.description && <p className="text-sm text-gray-600 border-t pt-3">{task.description}</p>}
            <div className="text-sm text-gray-500 border-t pt-3">
                {task.latitude != null && task.longitude != null ? <>Coordinates: {Number(task.latitude).toFixed(4)}, {Number(task.longitude).toFixed(4)}</> : "Coordinates unavailable"}
                {distance != null && <p className="mt-1 font-semibold text-blue-700">Approx. distance: {distance.toFixed(2)} km<span className="block font-normal text-xs text-gray-400">Straight-line distance, not road or water-route distance.</span></p>}
            </div>

            {isAssigned && <div className="flex justify-end border-t pt-3">
            <button onClick={() => onUpdate(task.id, "IN_PROGRESS")} disabled={updating} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm">{updating ? "Updating..." : "Start Rescue"}</button>
            </div>}
            {isOngoing && (
                <div className="border-t pt-3 space-y-3">
                    <div>
                    <h4 className="font-semibold text-gray-800">Resources used for this rescue</h4>
                    <p className="text-xs text-gray-500">Suggestions are based on the emergency type. Only resources with available stock are listed.</p></div>
                    {suggested.length > 0 && <div><p className="text-xs font-semibold text-gray-600 mb-2">Suggested resources</p><div className="flex flex-wrap gap-2">{suggested.map(item => <button key={item.name} type="button" onClick={() => add(item.name)} className="text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-3 py-2 hover:bg-blue-100">+ {formatResourceName(item.name)} ({item.quantity} {item.unit})</button>)}</div></div>}
                    <button type="button" onClick={() => setShowMore(value => !value)} className="text-sm border border-gray-300 rounded-lg px-3 py-2 text-green-700 bg-green-100 hover:bg-green-200">{showMore ? "Hide resource list" : "＋ Add other resource"}</button>
                    {showMore && <div className="max-h-36 overflow-y-auto border rounded-lg p-2 space-y-1 text-gray-900">{additional.length === 0 ? <p className="text-xs text-gray-900 p-2">No additional resources available.</p> : additional.map(item => <button key={item.name} type="button" onClick={() => add(item.name)} className="w-full text-left text-sm p-2 rounded hover:bg-gray-100">+ {formatResourceName(item.name)} — {item.quantity} {item.unit}</button>)}</div>}
                    {selected.length > 0 && <div className="space-y-2"><p className="text-xs font-semibold text-gray-600">Selected resources and quantities used</p>{selected.map(name => {
                        const item = available.find(resource => resource.name === name);
                        return <div key={name} className="grid grid-cols-1 sm:grid-cols-[1fr_120px_auto] gap-2 items-center bg-gray-50 rounded-lg p-3">
                            <div><p className="text-sm font-medium text-gray-800">{formatResourceName(name)}</p><p className="text-xs text-gray-500">Available: {item?.quantity ?? 0} {item?.unit || "units"}</p></div>
                            <input type="number" min="1" max={item?.quantity ?? 0} placeholder="Quantity" value={quantities[name] || ""} onChange={event => setQuantities(previous => ({ ...previous, [name]: event.target.value }))} className="w-full border rounded-lg px-2 py-2 text-sm text-gray-900" />
                            <button type="button" onClick={() => remove(name)} className="text-red-600 text-sm hover:underline">Remove</button>
                        </div>;
                    })}</div>}
                    <div className="flex flex-wrap justify-between items-center gap-3"><p className="text-xs text-gray-500">Boat capacity for {task.peopleAffected} people is restored after successful completion.</p><button onClick={complete} disabled={updating} className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm">{updating ? "Completing..." : "Mark Rescued"}</button></div>
                </div>
            )}
        </div>
    );
}

function RescuerDashboard() {
    const [rescuer, setRescuer] = useState(null);
    const [assignedTasks, setAssignedTasks] = useState([]);
    const [ongoingTasks, setOngoingTasks] = useState([]);
    const [rescueHistory, setRescueHistory] = useState([]);

    const [activeTab, setActiveTab] = useState("overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [taskLoading, setTaskLoading] = useState(null);

    const [position, setPosition] = useState(null);
    const [locationStatus, setLocationStatus] = useState("Waiting for GPS...");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [resourceAmounts, setResourceAmounts] = useState({});
    const [resourceLoading, setResourceLoading] = useState(null);

    const router = useRouter();
    const lastSavedPosition = useRef(null);
    const locationUpdateInProgress = useRef(false);
    const noticeTimer = useRef(null);
    const searchParams = useSearchParams();
    const tabParam = searchParams.get("tab");
    const showNotice = (message) => {
        setNotice(message);

        if (noticeTimer.current) {
            clearTimeout(noticeTimer.current);
        }

        noticeTimer.current = setTimeout(() => {
            setNotice("");
        }, 4000);
    };

    const fetchData = useCallback(async (showLoader = false) => {
        if (showLoader) setRefreshing(true);

        try {
            const [profileResponse, tasksResponse, historyResponse] = await Promise.all([
                fetch("/api/rescuer", { cache: "no-store" }),
                fetch("/api/rescuer/pending", { cache: "no-store" }),
                fetch("/api/rescuer/history", { cache: "no-store" }),
            ]);

            const profileData = await profileResponse.json();
            const tasksData = await tasksResponse.json();
            let historyData = { history: [] };
            if (historyResponse.ok) {
                try {
                    historyData = await historyResponse.json();
                } catch {
                    historyData = { history: [] };
                }
            }

            if (!profileResponse.ok) {
                throw new Error(profileData.message || profileData.error || "Unable to fetch rescuer profile");
            }

            if (!tasksResponse.ok) {
                throw new Error(tasksData.message || tasksData.error || "Unable to fetch rescue requests");
            }

            setRescuer(profileData.rescuer);

            const assigned =
                tasksData.tasks ||
                tasksData.assignedRequests ||
                tasksData.assigned ||
                [];

            const ongoing =
                tasksData.ongoingRequests ||
                tasksData.ongoing ||
                [];

            setAssignedTasks(assigned);
            setOngoingTasks(ongoing);
            setRescueHistory(historyData.history || []);
            console.log("RESCUER TASKS API RESPONSE:", tasksData);
            if (profileData.rescuer?.latitude != null && profileData.rescuer?.longitude != null) {
                setPosition({
                    latitude: profileData.rescuer.latitude,
                    longitude: profileData.rescuer.longitude,
                });

                if (!lastSavedPosition.current) {
                    lastSavedPosition.current = {
                        latitude: profileData.rescuer.latitude,
                        longitude: profileData.rescuer.longitude,
                    };
                }
            }

            setError("");
        } catch (err) {
            console.error("DASHBOARD FETCH ERROR:", err);
            setError(err.message || "Failed to load dashboard");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // Initial data fetch and automatic refresh.
    useEffect(() => {
        fetchData();

        const interval = setInterval(() => {
            fetchData();
        }, 15000);

        return () => clearInterval(interval);
    }, [fetchData]);

    // Sidebar navigation and dashboard tab synchronization.
    useEffect(() => {
        const validTabs = [
            "overview",
            "assigned",
            "ongoing",
            "inventory",
            "history"
        ];

        if (validTabs.includes(tabParam)) {
            setActiveTab(tabParam);
        } else {
            setActiveTab("overview");
        }
    }, [tabParam]);


    // GPS tracking and database location updates.
    useEffect(() => {
        if (!navigator.geolocation) {
            setLocationStatus("GPS is not supported by this browser");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            async (location) => {
                const currentPosition = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                };

                setPosition(currentPosition);
                setLocationStatus("GPS tracking active");

                const previous = lastSavedPosition.current;

                if (previous) {
                    const distance = Math.sqrt(
                        Math.pow(currentPosition.latitude - previous.latitude, 2) +
                        Math.pow(currentPosition.longitude - previous.longitude, 2)
                    );

                    // Save only after a meaningful movement.
                    // Approximate threshold: 20 metres.
                    if (distance < 0.0002) return;
                }

                if (locationUpdateInProgress.current) return;

                locationUpdateInProgress.current = true;

                try {
                    const response = await fetch("/api/rescuer/location", {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify(currentPosition),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || "Location update failed");
                    }

                    lastSavedPosition.current = currentPosition;
                    setLocationStatus("Location synced");
                } catch (err) {
                    console.error("GPS UPDATE ERROR:", err);
                    setLocationStatus("Location sync failed");
                } finally {
                    locationUpdateInProgress.current = false;
                }
            },
            (err) => {
                console.error("GPS ERROR:", err);
                setLocationStatus(err.code === 1 ? "Location permission denied" : "Unable to get GPS location");
            },
            {
                enableHighAccuracy: true,
                maximumAge: 10000,
                timeout: 15000,
            }
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    useEffect(() => {
        return () => {
            if (noticeTimer.current) {
                clearTimeout(noticeTimer.current);
            }
        };
    }, []);

    const updateTaskStatus = async (id, status) => {
        setTaskLoading(id);

        try {
            const response = await fetch("/api/rescuer/pending", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id, status }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || "Unable to update request");
            }

            showNotice(data.message || "Request status updated successfully");
            await fetchData();
        } catch (err) {
            showNotice(err.message);
        } finally {
            setTaskLoading(null);
        }
    };

    const completeRescue = async (id, resourcesUsed) => {
        setTaskLoading(id);
        try {
            const response = await fetch("/api/rescuer/complete", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, resourcesUsed }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || data.error || "Unable to complete rescue");
            showNotice(data.message || "Rescue completed. Resources and boat capacity updated.");
            await fetchData();
        } catch (err) {
            showNotice(err.message);
        } finally {
            setTaskLoading(null);
        }
    };

    const updateResource = async (name, action) => {
        const quantity = Number(resourceAmounts[name]);

        if (!Number.isInteger(quantity) || quantity <= 0) {
            showNotice("Please enter a valid quantity");
            return;
        }

        setResourceLoading(name);

        try {
            const response = await fetch("/api/rescuer/resources", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ name, action, quantity }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update inventory");
            }

            setResourceAmounts((previous) => ({
                ...previous,
                [name]: "",
            }));

            showNotice(data.message || "Inventory updated successfully");
            await fetchData();
        } catch (err) {
            showNotice(err.message);
        } finally {
            setResourceLoading(null);
        }
    };

    const resources = normalizeResources(rescuer?.resources);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <p className="text-lg text-gray-600">Loading rescuer dashboard...</p>
            </div>
        );
    }

    function handleLogout() {
        fetch("/api/auth/logout", {
            method: "GET"
        }).then((res) => {
            if (res.ok) {
                alert("Logout successful");
                router.push("/auth/login");
            }
            else {
                alert("Logout failed");
            }
        });
    }
    return (
        <div className="min-h-screen bg-gray-100">
            <Header showMenu={true} onMenuClick={() => setSidebarOpen((previous) => !previous)}>
                <div className="flex items-center gap-4">
                    <NotificationBell />
                </div>
                <button onClick={() => router.push("/rescuer/profile")} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition" aria-label="Toggle theme"><UserCircle size={22} /></button>
                <button className="bg-red-500 hover:bg-red-600 text-white font-semibold px-5 py-2 rounded-lg shadow-md transition" onClick={() => handleLogout()}> Log Out </button>
            </Header>

            <div className="flex flex-col md:flex-row gap-4 p-4">
                <Slidebar array={sidebarItems} isOpen={sidebarOpen} />

                <main className="flex-1 min-w-0 space-y-5">
                    {notice && (
                        <div className="bg-blue-100 text-blue-800 px-4 py-3 rounded-lg">
                            {notice}
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-100 text-red-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* Dashboard heading */}
                    <div className="flex flex-wrap justify-between items-center gap-3">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">
                                Rescuer Dashboard
                            </h1>
                            <p className="text-gray-500">
                                Welcome, {rescuer?.name || "Rescuer"}
                            </p>
                        </div>

                        <button
                            onClick={() => fetchData(true)}
                            disabled={refreshing}
                            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg"
                        >
                            <i className="fa-solid fa-rotate mr-2"></i>
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>

                    {/* Dashboard tabs */}
                    <div className="flex flex-wrap gap-2 border-b border-gray-300 pb-3">
                        {[
                            ["overview", "Overview"],
                            ["assigned", "Assigned Requests"],
                            ["ongoing", "Ongoing Requests"],
                            ["inventory", "Inventory"],
                            ["history", "Rescue History"],
                        ].map(([value, label]) => (
                            <button
                                key={value}
                                onClick={() => setActiveTab(value)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                                    activeTab === value
                                        ? "bg-blue-600 text-white"
                                        : "bg-white text-gray-700 hover:bg-gray-200"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {/* Overview */}
                    {activeTab === "overview" && (
                        <div className="space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                <StatCard
                                    title="Assigned Requests"
                                    value={assignedTasks.length}
                                    icon="fa-solid fa-clipboard-list"
                                    color="bg-blue-600"
                                />
                                <StatCard
                                    title="Ongoing Rescues"
                                    value={ongoingTasks.length}
                                    icon="fa-solid fa-truck-medical"
                                    color="bg-yellow-500"
                                />
                                <StatCard
                                    title="Available Resources"
                                    value={resources.reduce((total, item) => total + item.quantity, 0)}
                                    icon="fa-solid fa-boxes-stacked"
                                    color="bg-green-600"
                                />
                                <StatCard
                                    title="Team Members"
                                    value={rescuer?.membersCount ?? 0}
                                    icon="fa-solid fa-people-group"
                                    color="bg-purple-600"
                                />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {/* Rescuer profile */}
                                <section className="bg-white rounded-xl shadow p-5">
                                    <h2 className="text-lg font-bold text-gray-800 mb-4">
                                        Rescuer Information
                                    </h2>

                                    <div className="space-y-3 text-sm text-gray-900">
                                        <p><strong>Name:</strong> {rescuer?.name || "—"}</p>
                                        <p><strong>Email:</strong> {rescuer?.email || "—"}</p>
                                        <p><strong>Contact:</strong> {rescuer?.contactNumber || "—"}</p>
                                        <p><strong>Team Members:</strong> {rescuer?.membersCount ?? 0}</p>
                                        <p><strong>Boat Capacity:</strong> {rescuer?.boatCapacity ?? 0}</p>
                                        <p>
                                            <strong>Team Status:</strong>{" "}
                                            <StatusBadge status={rescuer?.status} />
                                        </p>
                                    </div>
                                </section>

                                {/* GPS information */}
                                <section className="bg-white rounded-xl shadow p-5">
                                    <h2 className="text-lg font-bold text-gray-800 mb-4">
                                        Live GPS Location
                                    </h2>

                                    <p className="text-sm mb-3 text-gray-600">
                                        <strong>Status:</strong>{" "}
                                        <span className="text-green-700">{locationStatus}</span>
                                    </p>

                                    {position ? (
                                        <div className="space-y-2 text-sm text-gray-600">
                                            <p>
                                                <strong>Latitude:</strong>{" "}
                                                {position.latitude.toFixed(6)}
                                            </p>
                                            <p>
                                                <strong>Longitude:</strong>{" "}
                                                {position.longitude.toFixed(6)}
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-500">
                                            Waiting for GPS coordinates...
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-400 mt-4">
                                        Keep this dashboard open to continue GPS tracking.
                                    </p>
                                </section>
                            </div>

                            <section className="bg-white rounded-xl shadow p-5">
                                <h2 className="text-lg font-bold text-gray-800 mb-3">
                                    Recent Assigned Requests
                                </h2>

                                {assignedTasks.length === 0 ? (
                                    <p className="text-gray-500 text-sm">
                                        No assigned requests at the moment.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {assignedTasks.slice(0, 3).map((task) => (
                                            <div key={task.id} className="border-b last:border-0 pb-3 last:pb-0">
                                                <div className="flex justify-between gap-3">
                                                    <p className="font-medium text-gray-800">
                                                        {task.name} (#{task.id})
                                                    </p>
                                                    <StatusBadge status={task.status} />
                                                </div>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    {task.pin}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    )}

                    {/* Assigned requests */}
                    {activeTab === "assigned" && (
                        <section id="assigned" className="space-y-4">
                            <h2 className="text-xl font-bold text-gray-800">
                                Assigned Rescue Requests
                            </h2>

                            {assignedTasks.length === 0 ? (
                                <div className="bg-white rounded-xl p-8 text-center text-gray-500">
                                    No assigned rescue requests.
                                </div>
                            ) : (
                                assignedTasks.map((task) => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                        onUpdate={updateTaskStatus}
                                        onComplete={completeRescue}
                                        resources={resources}
                                        rescuerPosition={position}
                                        updating={taskLoading === task.id}
                                    />
                                ))
                            )}
                        </section>
                    )}

                    {/* Ongoing requests */}
                    {activeTab === "ongoing" && (
                        <section id="ongoing" className="space-y-4">
                            <h2 className="text-xl font-bold text-gray-800">
                                Ongoing Rescue Operations
                            </h2>

                            {ongoingTasks.length === 0 ? (
                                <div className="bg-white rounded-xl p-8 text-center text-gray-500">
                                    No ongoing rescue operations.
                                </div>
                            ) : (
                                ongoingTasks.map((task) => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                        onUpdate={updateTaskStatus}
                                        onComplete={completeRescue}
                                        resources={resources}
                                        rescuerPosition={position}
                                        updating={taskLoading === task.id}
                                    />
                                ))
                            )}
                        </section>
                    )}

                    {/* Rescue history */}
                    {activeTab === "history" && (
                        <section id="history" className="space-y-4">
                            <h2 className="text-xl font-bold text-gray-800">Rescue History</h2>
                            {rescueHistory.length === 0 ? (
                                <div className="bg-white rounded-xl p-8 text-center text-gray-500">No completed rescue operations found.</div>
                            ) : (
                                <div className="space-y-4">
                                    {rescueHistory.map(deployment => (
                                        <article key={deployment.id} className="bg-white rounded-xl shadow p-5 space-y-3">
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <div><h3 className="font-bold text-gray-800">{deployment.request?.name || `Rescue Request #${deployment.requestId}`}</h3><p className="text-xs text-gray-500">Request #{deployment.requestId}</p></div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {deployment.request?.urgency && (
                                                        <span className={`rounded-full px-3 py-1 h-6 text-xs font-bold ${
                                                            deployment.request.urgency === "CRITICAL"
                                                                ? "bg-red-100 text-red-700"
                                                                : deployment.request.urgency === "HIGH"
                                                                ? "bg-orange-100 text-orange-700"
                                                                : deployment.request.urgency === "MEDIUM"
                                                                ? "bg-yellow-100 text-yellow-700"
                                                                : "bg-green-100 text-green-700"
                                                        }`}>
                                                            {deployment.request.urgency || "MEDIUM"} PRIORITY
                                                        </span>
                                                    )}
                                                    <StatusBadge status="RESCUED" />
                                                </div>
                                            </div>
                                            <p className="text-sm text-gray-600">{deployment.request?.pin || "Location not available"}</p>
                                            <p className="text-xs text-gray-500">Completed: {deployment.completedAt ? new Date(deployment.completedAt).toLocaleString() : "Date unavailable"}</p>
                                            {Array.isArray(deployment.resourcesUsed) && deployment.resourcesUsed.length > 0 && <div className="border-t pt-3"><p className="text-sm font-semibold text-gray-700 mb-2">Resources recorded</p><div className="flex flex-wrap gap-2">{deployment.resourcesUsed.map((item, index) => <span key={`${item.name}-${index}`} className="bg-gray-100 text-gray-700 rounded-lg px-3 py-1 text-xs">{item.name === "BOAT_CAPACITY" ? `Boat capacity restored: ${item.quantity} people` : `${formatResourceName(item.name)}: ${item.quantity} ${item.unit || "units"}`}</span>)}</div></div>}
                                            {deployment.notes && <p className="text-sm text-gray-500">{deployment.notes}</p>}
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Resource inventory */}
                    {activeTab === "inventory" && (
                        <section id="inventory" className="space-y-4">
                            <h2 className="text-xl font-bold text-gray-800">Resource Inventory</h2>
                            <p className="text-sm text-gray-500">Manage the resources assigned to your rescue team.</p>
                            {resources.length === 0 ? (
                                <div className="bg-white rounded-xl p-8 text-center text-gray-500">
                                    No resources have been assigned to your team.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {resources.map((resource) => (
                                        <div key={resource.name} className="bg-white rounded-xl shadow p-5 space-y-4">
                                            <div className="flex justify-between items-center gap-3">
                                                <h3 className="font-bold text-gray-800">
                                                    {formatResourceName(resource.name)}
                                                </h3>
                                                <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                                                    {resource.quantity} {resource.unit}
                                                </span>
                                            </div>
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Enter quantity"
                                                value={resourceAmounts[resource.name] || ""}
                                                onChange={(event) =>
                                                    setResourceAmounts((previous) => ({
                                                        ...previous,
                                                        [resource.name]: event.target.value,
                                                    }))
                                                }
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
                                            />
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <button
                                                    onClick={() => updateResource(resource.name, "ADD")}
                                                    disabled={resourceLoading === resource.name}
                                                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm"
                                                >
                                                    {resourceLoading === resource.name ? "Processing..." : "Add Stock"}
                                                </button>

                                                <button
                                                    onClick={() => updateResource(resource.name, "USE")}
                                                    disabled={resourceLoading === resource.name}
                                                    className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white py-2 rounded-lg text-sm"
                                                >
                                                    Use Stock
                                                </button>

                                                <button
                                                    onClick={() => updateResource(resource.name, "RETURN")}
                                                    disabled={resourceLoading === resource.name}
                                                    className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm"
                                                >
                                                    Return Stock
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
}


export default function RescuerPage() {
    return (
        <Suspense fallback={<div className="p-6">Loading dashboard...</div>}>
            <RescuerDashboard />
        </Suspense>
    );
}