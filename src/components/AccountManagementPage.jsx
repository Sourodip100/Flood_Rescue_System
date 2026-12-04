"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "./Header";
import Slidebar from "./Slidebar";
import { useRouter } from "next/navigation";
import { logout } from "@/components/Logout";

export default function AccountManagementPage({
    title,
    endpoint,
    dataKey,
    fields,
    recordDescription
}) {
    const [records, setRecords] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [confirmationEmail, setConfirmationEmail] = useState("");
    const [confirmationText, setConfirmationText] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const router = useRouter();

    const fetchRecords = useCallback(async () => {
        try {
            setLoading(true);

            const response = await fetch(endpoint);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load accounts");
            }

            setRecords(data[dataKey] || []);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }, [endpoint, dataKey]);

    useEffect(() => {
        fetchRecords();
    }, [fetchRecords]);

    const filteredRecords = records.filter((record) => {
        const searchText = search.toLowerCase();

        return fields.some((field) =>
            String(record[field.key] ?? "")
                .toLowerCase()
                .includes(searchText)
        );
    });

    const openEdit = (record) => {
        const values = {};

        fields.forEach((field) => {
            values[field.key] = record[field.key] ?? "";
        });

        setEditing({ id: record.id, ...values });
        setMessage("");
    };

    const handleSave = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setMessage("");

            const payload = { ...editing };

            fields.forEach((field) => {
                if (field.type === "number") {
                    payload[field.key] = Number(payload[field.key]);
                }
            });

            const response = await fetch(endpoint, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Update failed");
            }

            setEditing(null);
            setMessage(data.message || "Account updated successfully");
            await fetchRecords();
        } catch (error) {
            setMessage(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        try {
            setSaving(true);
            setMessage("");

            const response = await fetch(endpoint, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id: deleting.id,
                    confirmationEmail,
                    confirmationText
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Deletion failed");
            }

            setDeleting(null);
            setConfirmationEmail("");
            setConfirmationText("");
            setMessage(data.message || "Account deleted successfully");

            await fetchRecords();
        } catch (error) {
            setMessage(error.message);
        } finally {
            setSaving(false);
        }
    };

    const closeDelete = () => {
        setDeleting(null);
        setConfirmationEmail("");
        setConfirmationText("");
    };

    return (
        <>
        <Header showMenu={true} onMenuClick={() =>setSidebarOpen((previous) => !previous)}>
            <button type="button" onClick={() => logout(router)} className="bg-blue-500 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded">Log Out</button>
        </Header>
        <div className="flex flex-row">
            <Slidebar array={[
                { url: "/operator", text: "Dashboard", state: {} },
                { url: "/operator/addOperators", text: "Add Operator", state: {} },
                { url: "/operator/addRescuer", text: "Register New Rescuer", state: {} },
                { url: "/operator/addCitizen", text: "Register New Citizen", state: {} },
                { url: "/operator/users/operators", text: "Manage Operators", state: {} },
                { url: "/operator/users/rescuers", text: "Manage Rescue Teams", state: {} },
                { url: "/operator/users/citizens", text: "Manage Citizens", state: {} },
            ]} isOpen={sidebarOpen} onNavigate={() => setSidebarOpen(false)}/>
        <main className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8 w-full">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
                            {title}
                        </h1>
                        <p className="text-gray-500 mt-1">
                            Manage registered {recordDescription} accounts.
                        </p>
                    </div>

                    <a
                        href="/operator"
                        className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                        ← Back to Dashboard
                    </a>
                </div>

                {message && (
                    <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 p-3">
                        {message}
                        <button
                            onClick={() => setMessage("")}
                            className="float-right font-bold"
                        >
                            ×
                        </button>
                    </div>
                )}

                <section className="bg-white border border-gray-200 rounded-xl shadow-sm">
                    <div className="p-4 sm:p-5 border-b flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-semibold text-gray-800">
                                Registered Accounts
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                Total: {records.length}
                            </p>
                        </div>

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search accounts..."
                            className="w-full sm:w-72 border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 text-gray-800"
                        />
                    </div>

                    {loading ? (
                        <div className="p-10 text-center text-gray-500">
                            Loading accounts...
                        </div>
                    ) : filteredRecords.length === 0 ? (
                        <div className="p-10 text-center text-gray-500">
                            No accounts found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-600">
                                    <tr>
                                        <th className="px-5 py-4">ID</th>

                                        {fields.map((field) => (
                                            <th
                                                key={field.key}
                                                className="px-5 py-4 whitespace-nowrap text-gray-800"
                                            >
                                                {field.label}
                                            </th>
                                        ))}

                                        <th className="px-5 py-4">Registered</th>
                                        <th className="px-5 py-4">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y">
                                    {filteredRecords.map((record) => (
                                        <tr
                                            key={record.id}
                                            className="hover:bg-gray-50 "
                                        >
                                            <td className="px-5 py-4 text-gray-800">
                                                {record.id}
                                            </td>

                                            {fields.map((field) => (
                                                <td
                                                    key={field.key}
                                                    className="px-5 py-4 whitespace-nowrap text-gray-700"
                                                >
                                                    {record[field.key] ?? "—"}
                                                </td>
                                            ))}

                                            <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                                                {record.createdAt
                                                    ? new Date(record.createdAt).toLocaleDateString()
                                                    : "—"}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => openEdit(record)}
                                                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        onClick={() => {
                                                            setDeleting(record);
                                                            setMessage("");
                                                        }}
                                                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            {/* Edit modal */}
            {editing && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <form
                        onSubmit={handleSave}
                        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6"
                    >
                        <h2 className="text-xl font-bold text-gray-800 mb-5">
                            Edit {recordDescription} Details
                        </h2>

                        <div className="space-y-4">
                            {fields.map((field) => (
                                <div key={field.key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        {field.label}
                                    </label>

                                    <input
                                        type={field.type === "number" ? "number" : "text"}
                                        min={field.type === "number" ? field.min ?? 0 : undefined}
                                        required={field.required !== false}
                                        value={editing[field.key]}
                                        onChange={(event) =>
                                            setEditing((previous) => ({
                                                ...previous,
                                                [field.key]: event.target.value
                                            }))
                                        }
                                        className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-400 text-gray-800"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end gap-3 mt-7">
                            <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="px-4 py-2 rounded-lg border text-gray-700"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Multi-step delete confirmation */}
            {deleting && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <h2 className="text-xl font-bold text-red-700">
                            Delete Account?
                        </h2>

                        <p className="text-gray-600 text-sm mt-2">
                            You are about to delete {recordDescription}:
                        </p>

                        <p className="font-semibold text-gray-800 mt-2">
                            {deleting.name} ({deleting.email})
                        </p>

                        <p className="text-sm text-red-600 mt-3">
                            This action cannot be undone. Related rescue records
                            may prevent deletion.
                        </p>

                        <div className="mt-5 space-y-3">
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Step 1: Enter the account email
                                </label>

                                <input
                                    type="email"
                                    value={confirmationEmail}
                                    onChange={(event) =>
                                        setConfirmationEmail(event.target.value)
                                    }
                                    placeholder="Enter exact account email"
                                    className="w-full border rounded-lg px-3 py-2 text-gray-800"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Step 2: Type DELETE
                                </label>

                                <input
                                    type="text"
                                    value={confirmationText}
                                    onChange={(event) =>
                                        setConfirmationText(event.target.value)
                                    }
                                    placeholder="Type DELETE"
                                    className="w-full border rounded-lg px-3 py-2 text-gray-800"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={closeDelete}
                                className="px-4 py-2 rounded-lg border"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleDelete}
                                disabled={
                                    saving ||
                                    confirmationEmail.trim().toLowerCase() !==
                                        deleting.email.toLowerCase() ||
                                    confirmationText.trim() !== "DELETE"
                                }
                                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
                            >
                                {saving ? "Deleting..." : "Confirm Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
        </div>
        </>
    );
}
