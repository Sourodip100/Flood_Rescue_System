"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Slidebar from "@/components/Slidebar";
import { UserCircle } from "lucide-react";

export default function OperationsMonitoringPage() {
    const router = useRouter();
    const [data, setData] = useState({
        autoAssignEnabled: true,
        requests: [],
        rescuers: []
    });

    const [loading, setLoading] = useState(true);
    const [updatingMode, setUpdatingMode] = useState(false);
    const [assigningRequest, setAssigningRequest] = useState(null);
    const [selectedTeams, setSelectedTeams] = useState({});
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Fetch monitoring data
    const fetchMonitoringData = useCallback(async () => {
        try {
            const response = await fetch("/api/operator/monitoring", {
                credentials: "include",
                cache: "no-store"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to fetch monitoring data.");
            }

            setData({
                autoAssignEnabled: result.autoAssignEnabled,
                requests: result.requests || [],
                rescuers: result.rescuers || []
            });

            setError("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMonitoringData();

        // Refresh monitoring data every 15 seconds
        const interval = setInterval(fetchMonitoringData, 15000);

        return () => clearInterval(interval);
    }, [fetchMonitoringData]);

    // Toggle automatic dispatch
    const handleDispatchToggle = async () => {
        setUpdatingMode(true);
        setError("");
        setSuccess("");

        try {
            const response = await fetch("/api/operator/dispatchSettings", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    autoAssignEnabled: !data.autoAssignEnabled
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to update dispatch mode.");
            }

            setData(prev => ({
                ...prev,
                autoAssignEnabled: result.autoAssignEnabled
            }));

            setSuccess(
                result.autoAssignEnabled
                    ? "Automatic dispatch enabled successfully."
                    : "Automatic dispatch disabled. New requests will require manual assignment."
            );

            await fetchMonitoringData();

        } catch (err) {
            setError(err.message);
        } finally {
            setUpdatingMode(false);
        }
    };

    // Manually assign a rescuer team
    const handleManualAssignment = async (requestId) => {
        const rescuerId = selectedTeams[requestId];

        if (!rescuerId) {
            setError("Please select a rescuer team first.");
            return;
        }

        setAssigningRequest(requestId);
        setError("");
        setSuccess("");

        try {
            const response = await fetch("/api/operator/assignRescuer", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    requestId: Number(requestId),
                    rescuerId: Number(rescuerId)
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Team assignment failed.");
            }

            setSuccess(
                `Rescue request #${requestId} assigned successfully to ${result.rescuerName}.`
            );

            setSelectedTeams(prev => ({
                ...prev,
                [requestId]: ""
            }));

            await fetchMonitoringData();

        } catch (err) {
            setError(err.message);
        } finally {
            setAssigningRequest(null);
        }
    };

    // Filter requests
    const pendingRequests = data.requests.filter(
        request => request.status === "PENDING"
    );

    const assignedRequests = data.requests.filter(
        request => request.status === "ASSIGNED"
    );

    const processingRequests = data.requests.filter(
        request => request.status === "PROCESSING"
    );

    const ongoingRequests = data.requests.filter(
        request => request.status === "IN_PROGRESS"
    );

    const completedRequests = data.requests.filter(
        request => request.status === "RESCUED"
    );

    const availableTeams = data.rescuers.filter(
        rescuer => rescuer.status === "AVAILABLE"
    );

    // Status badge
    const getStatusStyle = (status) => {
        const styles = {
            PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
            PROCESSING: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
            ASSIGNED: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
            IN_PROGRESS: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
            RESCUED: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
            CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
        };

        return styles[status] || "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200";
    };

    const formatStatus = (status) => {
        return status?.replaceAll("_", " ") || "UNKNOWN";
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-200">
                Loading operations monitoring...
            </div>
        );
    }

    return (
        <>
        <Header showMenu={true} onMenuClick={() => setSidebarOpen((previous) => !previous)}>
            <button onClick={() => router.push("/operator/profile")} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition" aria-label="Toggle theme"><UserCircle size={22} /></button>
            <button className='bg-red-500 hover:bg-red-700 text-white font-bold px-4 py-2 rounded' onClick={() => router.push("auth/login")}>Log Out</button>
        </Header>
        <div className="flex flex-row">
            <Slidebar array={[
                { url: "/operator", icon: <i className="fa-solid fa-house"/>, text: "Dashboard", state: {} },
                { url: "/operator/addOperators", icon: <i className="fas fa-user-plus" />, text: "Add Operator", state: {} },
                { url: "/operator/addRescuer", icon: <i className="fas fa-user-md" />, text: "Register New Rescuer", state: {} },
                { url: "/operator/addCitizen", icon: <i className="fas fa-user-friends" />, text: "Register New Citizen", state: {} },
                { url: "/operator/users/operators", icon: <i className="fas fa-users" />, text: "Manage Operators", state: {} },
                { url: "/operator/users/rescuers", icon: <i className="fas fa-user-md" />, text: "Manage Rescue Teams", state: {} },
                { url: "/operator/users/citizens", icon: <i className="fas fa-user-friends" />, text: "Manage Citizens", state: {} },
                { url: "/operator/clusters", icon: <i className="fas fa-map-marker-alt" />, text: "Rescue Clusters", state: {} },
                { url: "/operator/profile", icon: <i className="fas fa-user-circle" />, text: "Profile", state: {} },
            ]} isOpen={sidebarOpen} onNavigate={() => setSidebarOpen(false)}/>
            <div className="min-h-screen w-full bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 p-4 sm:p-6 lg:p-8">

                {/* PAGE HEADER */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold">
                            Operations Monitoring
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Monitor rescue requests, dispatch operations and rescuer teams.
                        </p>
                    </div>

                    <button
                        onClick={fetchMonitoringData}
                        className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                    >
                        Refresh Data
                    </button>
                </div>

                {/* ALERT MESSAGES */}
                {error && (
                    <div className="mb-4 p-3 rounded-lg bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-4 p-3 rounded-lg bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        {success}
                    </div>
                )}

                {/* DISPATCH MODE */}
                <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-6 shadow-sm">

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">

                        <div>
                            <h2 className="text-lg font-semibold">
                                Automatic Rescue Dispatch
                            </h2>

                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Control how newly submitted rescue requests are assigned.
                            </p>

                            <div className="mt-3">
                                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                                    data.autoAssignEnabled
                                        ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                                        : "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300"
                                }`}>
                                    <span className={`w-2 h-2 rounded-full ${
                                        data.autoAssignEnabled ? "bg-green-500" : "bg-orange-500"
                                    }`} />

                                    {data.autoAssignEnabled
                                        ? "Automatic Dispatch Enabled"
                                        : "Manual Dispatch Mode"}
                                </span>
                            </div>
                        </div>

                        <button
                            onClick={handleDispatchToggle}
                            disabled={updatingMode}
                            className={`px-6 py-3 rounded-lg font-semibold text-white transition disabled:opacity-50 ${
                                data.autoAssignEnabled
                                    ? "bg-orange-600 hover:bg-orange-700"
                                    : "bg-green-600 hover:bg-green-700"
                            }`}
                        >
                            {updatingMode
                                ? "Updating..."
                                : data.autoAssignEnabled
                                    ? "Switch to Manual"
                                    : "Enable Automatic Dispatch"}
                        </button>

                    </div>

                    <div className="mt-4 border-t border-gray-200 dark:border-gray-800 pt-3 text-sm text-gray-500 dark:text-gray-400">
                        {data.autoAssignEnabled
                            ? "New requests will be processed through the automatic AWS dispatch system."
                            : "New requests will remain pending until an Operator manually assigns a rescuer team."}

                        <p className="mt-1">
                            Previously started AWS executions will continue processing normally.
                        </p>
                    </div>

                </section>

                {/* STATISTICS */}
                <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">

                    {[
                        {
                            label: "Pending",
                            value: pendingRequests.length,
                            color: "text-yellow-600"
                        },
                        {
                            label: "Processing",
                            value: processingRequests.length,
                            color: "text-blue-600"
                        },
                        {
                            label: "Assigned",
                            value: assignedRequests.length,
                            color: "text-purple-600"
                        },
                        {
                            label: "In Progress",
                            value: ongoingRequests.length,
                            color: "text-orange-600"
                        },
                        {
                            label: "Completed",
                            value: completedRequests.length,
                            color: "text-green-600"
                        }
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 shadow-sm"
                        >
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {item.label}
                            </p>

                            <p className={`text-2xl font-bold mt-2 ${item.color}`}>
                                {item.value}
                            </p>
                        </div>
                    ))}

                </section>

                {/* PENDING REQUESTS */}
                <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-6 shadow-sm">

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                        <div>
                            <h2 className="text-xl font-bold">
                                Pending Rescue Requests
                            </h2>

                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Requests waiting for a rescuer team assignment.
                            </p>
                        </div>

                        <span className="text-sm font-semibold text-yellow-700 dark:text-yellow-300">
                            {pendingRequests.length} Pending
                        </span>
                    </div>

                    {pendingRequests.length === 0 ? (
                        <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                            No pending rescue requests.
                        </div>
                    ) : (

                        <div className="space-y-4">

                            {pendingRequests.map((request) => (

                                <div
                                    key={request.id}
                                    className="border border-gray-200 dark:border-gray-800 rounded-xl p-4"
                                >

                                    <div className="flex flex-col lg:flex-row lg:justify-between gap-4">

                                        {/* REQUEST DETAILS */}
                                        <div className="flex-1">

                                            <div className="flex flex-wrap items-center gap-2 mb-3">
                                                <h3 className="font-bold text-lg">
                                                    Request #{request.id}
                                                </h3>

                                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusStyle(request.status)}`}>
                                                    {formatStatus(request.status)}
                                                </span>

                                                <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                                    {request.urgency}
                                                </span>
                                            </div>

                                            <div className="grid sm:grid-cols-2 gap-3 text-sm">

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        Citizen
                                                    </p>
                                                    <p className="font-medium">
                                                        {request.citizen?.name || request.name || "Unknown"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        Phone
                                                    </p>
                                                    <p className="font-medium">
                                                        {request.citizen?.phone || request.phone || "N/A"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        Emergency Type
                                                    </p>
                                                    <p className="font-medium">
                                                        {request.emergencyType}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        People Affected
                                                    </p>
                                                    <p className="font-medium">
                                                        {request.peopleAffected}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        Location / PIN
                                                    </p>
                                                    <p className="font-medium">
                                                        {request.pin || "N/A"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-gray-500 dark:text-gray-400">
                                                        Submitted
                                                    </p>
                                                    <p className="font-medium">
                                                        {formatDate(request.createdAt)}
                                                    </p>
                                                </div>

                                            </div>


                                            {/* AWS DISPATCH FAILURE WARNING */}
                                            {request.dispatchFailureReason && (
                                                <div className="mt-4 p-4 rounded-lg border border-orange-300 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-800">

                                                    <div className="flex items-center gap-2 mb-2">
                                                        <i className="fa-solid fa-triangle-exclamation text-orange-600 dark:text-orange-400"></i>

                                                        <h4 className="font-bold text-orange-800 dark:text-orange-300">
                                                            Attention Required
                                                        </h4>
                                                    </div>

                                                    <p className="text-sm font-medium text-orange-800 dark:text-orange-300">
                                                        Automatic dispatch could not assign a rescue team.
                                                    </p>

                                                    <p className="text-sm text-orange-700 dark:text-orange-400 mt-2">
                                                        Reason: {request.dispatchFailureReason}
                                                    </p>

                                                    {request.dispatchFailureDetails && (
                                                        <div className="mt-3 text-sm text-orange-800 dark:text-orange-300">

                                                            {request.dispatchFailureDetails.unmappedTypes?.length > 0 && (
                                                                <p>
                                                                    <strong>Unmapped emergency types:</strong>{" "}
                                                                    {request.dispatchFailureDetails.unmappedTypes.join(", ")}
                                                                </p>
                                                            )}

                                                            {request.dispatchFailureDetails.requiredBoatCapacity != null && (
                                                                <p>
                                                                    <strong>Required boat capacity:</strong>{" "}
                                                                    {request.dispatchFailureDetails.requiredBoatCapacity}
                                                                </p>
                                                            )}

                                                            {request.dispatchFailureDetails.requiredResources && (
                                                                <div className="mt-2">
                                                                    <strong>Required resources:</strong>

                                                                    <ul className="list-disc ml-5 mt-1">
                                                                        {Object.entries(
                                                                            request.dispatchFailureDetails.requiredResources
                                                                        ).map(([resource, quantity]) => (
                                                                            <li key={resource}>
                                                                                {resource}: {quantity}
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-3">
                                                        Failed at: {formatDate(request.dispatchFailedAt)}
                                                    </p>

                                                </div>
                                            )}


                                            {request.description && (
                                                <div className="mt-3">
                                                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                                                        Description
                                                    </p>
                                                    <p className="text-sm mt-1">
                                                        {request.description}
                                                    </p>
                                                </div>
                                            )}

                                            {request.latitude != null && request.longitude != null && (
                                                <a
                                                    href={`https://www.google.com/maps?q=${request.latitude},${request.longitude}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-block text-sm text-blue-600 dark:text-blue-400 hover:underline mt-3"
                                                >
                                                    View Location on Map
                                                </a>
                                            )}

                                        </div>

                                        {/* MANUAL ASSIGNMENT */}
                                        <div className="lg:w-72 lg:border-l lg:border-gray-200 lg:dark:border-gray-800 lg:pl-5 flex flex-col justify-center">

                                            <h4 className="font-semibold mb-2">
                                                Assign Rescuer Team
                                            </h4>

                                            <select
                                                value={selectedTeams[request.id] || ""}
                                                onChange={(e) =>
                                                    setSelectedTeams(prev => ({
                                                        ...prev,
                                                        [request.id]: e.target.value
                                                    }))
                                                }
                                                className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm mb-3"
                                            >
                                                <option value="">
                                                    Select Available Team
                                                </option>

                                                {availableTeams.map((team) => (
                                                    <option
                                                        key={team.id}
                                                        value={team.id}
                                                    >
                                                        {team.name} ({team.membersCount} members)
                                                    </option>
                                                ))}

                                            </select>

                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                                                {availableTeams.length} available team(s)
                                            </p>

                                            <button
                                                onClick={() => handleManualAssignment(request.id)}
                                                disabled={
                                                    !selectedTeams[request.id] ||
                                                    assigningRequest === request.id ||
                                                    (data.autoAssignEnabled && !request.dispatchFailureReason)
                                                }
                                                className="w-full px-4 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition"
                                            >
                                                {assigningRequest === request.id
                                                    ? "Assigning..."
                                                    : "Assign Team"}
                                            </button>

                                            {data.autoAssignEnabled && !request.dispatchFailureReason && (
                                                <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">
                                                    Automatic dispatch is enabled. Manual assignment is unavailable for this request.
                                                </p>
                                            )}

                                            {data.autoAssignEnabled && request.dispatchFailureReason && (
                                                <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                                                    Manual assignment is allowed because automatic dispatch failed for this request.
                                                </p>
                                            )}

                                            {!data.autoAssignEnabled && (
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                                    Manual dispatch mode is enabled.
                                                </p>
                                            )}
                                        </div>

                                    </div>

                                </div>

                            ))}

                        </div>
                    )}

                </section>

                {/* RESCUER TEAM STATUS */}
                <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-6 shadow-sm">

                    <h2 className="text-xl font-bold mb-4">
                        Rescuer Team Availability
                    </h2>

                    {data.rescuers.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 py-5">
                            No rescuer teams found.
                        </p>
                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                                        <th className="py-3 px-3">Team</th>
                                        <th className="py-3 px-3">Members</th>
                                        <th className="py-3 px-3">Boat Capacity</th>
                                        <th className="py-3 px-3">Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {data.rescuers.map((team) => (
                                        <tr
                                            key={team.id}
                                            className="border-b border-gray-100 dark:border-gray-800"
                                        >
                                            <td className="py-3 px-3 font-medium">
                                                {team.name}
                                            </td>

                                            <td className="py-3 px-3">
                                                {team.membersCount}
                                            </td>

                                            <td className="py-3 px-3">
                                                {team.boatCapacity}
                                            </td>

                                            <td className="py-3 px-3">
                                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                                                    team.status === "AVAILABLE"
                                                        ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                                        : team.status === "DEPLOYED"
                                                            ? "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300"
                                                            : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                                }`}>
                                                    {formatStatus(team.status)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                        </div>
                    )}

                </section>

                {/* ALL OTHER REQUESTS */}
                <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-sm">

                    <h2 className="text-xl font-bold mb-4">
                        Other Rescue Operations
                    </h2>

                    {data.requests.filter(
                        request => !["PENDING"].includes(request.status)
                    ).length === 0 ? (

                        <p className="text-gray-500 dark:text-gray-400 py-5">
                            No other rescue operations available.
                        </p>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-left">

                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                                        <th className="py-3 px-3">Request ID</th>
                                        <th className="py-3 px-3">Emergency</th>
                                        <th className="py-3 px-3">Rescuer Team</th>
                                        <th className="py-3 px-3">Status</th>
                                        <th className="py-3 px-3">Submitted</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {data.requests
                                        .filter(request => request.status !== "PENDING")
                                        .map(request => (
                                            <tr
                                                key={request.id}
                                                className="border-b border-gray-100 dark:border-gray-800"
                                            >
                                                <td className="py-3 px-3 font-medium">
                                                    #{request.id}
                                                </td>

                                                <td className="py-3 px-3">
                                                    {request.emergencyType.join(", ")} 
                                                </td>

                                                <td className="py-3 px-3">
                                                    {request.rescuer?.name || "Not assigned"}
                                                </td>

                                                <td className="py-3 px-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusStyle(request.status)}`}>
                                                        {formatStatus(request.status)}
                                                    </span>
                                                </td>

                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    {formatDate(request.createdAt)}
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>

                            </table>

                        </div>
                    )}

                </section>

            </div>
        </div>
        </>
    );
}
