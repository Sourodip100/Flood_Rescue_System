
"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import Slidebar from "@/components/Slidebar";
import Link from "next/link";

const initialForm = {
    id: null,
    name: "",
    email: "",
    contactNumber: "",
    password: "",
};

export default function OperatorsManagement() {
    const [operators, setOperators] = useState([]);
    const [currentOperatorId, setCurrentOperatorId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");

    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState(initialForm);

    const [deletingOperator, setDeletingOperator] = useState(null);
    const [confirmationEmail, setConfirmationEmail] = useState("");
    const [confirmationText, setConfirmationText] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const fetchOperators = useCallback(async () => {
        try {
            setLoading(true);

            const response = await fetch(
                "/api/operator/users/operators",
                { cache: "no-store" }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch operators");
            }

            setOperators(data.operators || []);
            setCurrentOperatorId(data.currentOperatorId);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOperators();
    }, [fetchOperators]);

    const filteredOperators = operators.filter((operator) => {
        const searchValue = search.toLowerCase();

        return (
            operator.name.toLowerCase().includes(searchValue) ||
            operator.email.toLowerCase().includes(searchValue) ||
            (operator.contactNumber || "").toLowerCase().includes(searchValue)
        );
    });

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const openEdit = (operator) => {
        setForm({
            id: operator.id,
            name: operator.name,
            email: operator.email,
            contactNumber: operator.contactNumber || "",
            password: "",
        });

        setEditing(true);
        setError("");
        setMessage("");
    };

    const closeEdit = () => {
        setEditing(false);
        setForm(initialForm);
    };

    const saveOperator = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const response = await fetch(
                "/api/operator/users/operators",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(form),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Update failed");
            }

            setMessage(data.message);
            closeEdit();
            await fetchOperators();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const openDelete = (operator) => {
        setDeletingOperator(operator);
        setConfirmationEmail("");
        setConfirmationText("");
        setError("");
        setMessage("");
    };

    const closeDelete = () => {
        setDeletingOperator(null);
        setConfirmationEmail("");
        setConfirmationText("");
    };

    const deleteOperator = async () => {
        if (!deletingOperator) return;

        try {
            setSaving(true);
            setError("");

            const response = await fetch(
                "/api/operator/users/operators",
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        id: deletingOperator.id,
                        confirmationEmail,
                        confirmationText,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Deletion failed");
            }

            closeDelete();
            setMessage(data.message);
            await fetchOperators();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
        <Header showMenu={true} onMenuClick={() =>setSidebarOpen((previous) => !previous)}>
            <button className='bg-blue-500 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded' onClick={() => router.push("auth/login")}>Log Out</button>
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
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8 w-full">

            {/* Header */}
            <div className="max-w-7xl mx-auto">

                <Link
                    href="/operator"
                    className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 mb-5"
                >
                    ← Back to Operator Dashboard
                </Link>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">

                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
                            Registered Operators
                        </h1>

                        <p className="text-gray-500 mt-1">
                            Manage operator accounts and their information.
                        </p>
                    </div>

                    <div className="bg-white border rounded-xl px-5 py-3">
                        <p className="text-xs text-gray-500">
                            Total Operators
                        </p>

                        <p className="text-2xl font-bold text-gray-800">
                            {operators.length}
                        </p>
                    </div>
                </div>

                {/* Notifications */}
                {message && (
                    <div className="mb-5 p-3 rounded-lg bg-green-50 text-green-700 border border-green-200">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-5 p-3 rounded-lg bg-red-50 text-red-700 border border-red-200">
                        {error}
                    </div>
                )}

                {/* Search */}
                <div className="bg-white border rounded-xl p-4 mb-5">

                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by operator name, email or contact..."
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                        />
                    </div>

                    <p className="text-xs text-gray-500 mt-2">
                        Showing {filteredOperators.length} of {operators.length} operators
                    </p>
                </div>

                {/* Operators Table */}
                <div className="bg-white border rounded-xl overflow-hidden">

                    {loading ? (
                        <div className="p-12 text-center text-gray-500">
                            Loading operators...
                        </div>
                    ) : filteredOperators.length === 0 ? (
                        <div className="p-12 text-center text-gray-500">
                            No operators found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-left">

                                <thead className="bg-gray-100 text-gray-600">
                                    <tr>
                                        <th className="px-5 py-4">Operator</th>
                                        <th className="px-5 py-4">Email</th>
                                        <th className="px-5 py-4">Contact</th>
                                        <th className="px-5 py-4">Registered</th>
                                        <th className="px-5 py-4">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y">

                                    {filteredOperators.map((operator) => (
                                        <tr
                                            key={operator.id}
                                            className="hover:bg-gray-50"
                                        >

                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">

                                                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                                                        {operator.name.charAt(0).toUpperCase()}
                                                    </div>

                                                    <div>
                                                        <p className="font-semibold text-gray-800">
                                                            {operator.name}
                                                        </p>

                                                        <p className="text-xs text-gray-400">
                                                            ID: {operator.id}
                                                        </p>
                                                    </div>

                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {operator.email}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {operator.contactNumber || "Not provided"}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {new Date(operator.createdAt).toLocaleDateString()}
                                            </td>

                                            <td className="px-5 py-4">

                                                <div className="flex items-center gap-2">

                                                    <button
                                                        onClick={() => openEdit(operator)}
                                                        className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium"
                                                    >
                                                        Edit
                                                    </button>

                                                    {operator.id !== currentOperatorId ? (
                                                        <button
                                                            onClick={() => openDelete(operator)}
                                                            className="px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-medium"
                                                        >
                                                            Delete
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs text-gray-400 px-2">
                                                            Your account
                                                        </span>
                                                    )}

                                                </div>

                                            </td>
                                        </tr>
                                    ))}

                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {editing && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

                    <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">

                        <div className="p-6 border-b">
                            <h2 className="text-xl font-bold text-gray-800">
                                Edit Operator
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                Update operator account information.
                            </p>
                        </div>

                        <form onSubmit={saveOperator} className="p-6 space-y-4">

                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Full Name
                                </label>

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Contact Number
                                </label>

                                <input
                                    name="contactNumber"
                                    value={form.contactNumber}
                                    onChange={handleChange}
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    New Password
                                </label>

                                <input
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    placeholder="Leave blank to keep current password"
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <p className="text-xs text-gray-400 mt-1">
                                    Only enter a password if you want to change it.
                                </p>
                            </div>

                            <div className="flex justify-end gap-3 pt-3">

                                <button
                                    type="button"
                                    onClick={closeEdit}
                                    disabled={saving}
                                    className="px-4 py-2.5 border rounded-lg hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                            </div>

                        </form>
                    </div>
                </div>
            )}

            {/* Multi-level Delete Confirmation */}
            {deletingOperator && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">

                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

                        <div className="bg-red-50 p-6 border-b border-red-100">

                            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl mb-3">
                                !
                            </div>

                            <h2 className="text-xl font-bold text-red-700">
                                Delete Operator Account?
                            </h2>

                            <p className="text-sm text-red-600 mt-2">
                                This action cannot be undone. Please verify the account carefully.
                            </p>
                        </div>

                        <div className="p-6 space-y-4">

                            <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500">
                                    Account being deleted
                                </p>

                                <p className="font-semibold text-gray-800 mt-1">
                                    {deletingOperator.name}
                                </p>

                                <p className="text-sm text-gray-600">
                                    {deletingOperator.email}
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Step 1: Enter the exact account email
                                </label>

                                <input
                                    value={confirmationEmail}
                                    onChange={(e) => setConfirmationEmail(e.target.value)}
                                    placeholder={deletingOperator.email}
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-400"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Step 2: Type DELETE to confirm
                                </label>

                                <input
                                    value={confirmationText}
                                    onChange={(e) => setConfirmationText(e.target.value)}
                                    placeholder="Type DELETE"
                                    className="w-full border rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-400"
                                />
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">

                                <button
                                    onClick={closeDelete}
                                    disabled={saving}
                                    className="px-4 py-2.5 border rounded-lg hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    onClick={deleteOperator}
                                    disabled={
                                        saving ||
                                        confirmationEmail.trim().toLowerCase() !== deletingOperator.email.toLowerCase() ||
                                        confirmationText !== "DELETE"
                                    }
                                    className="px-4 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {saving ? "Deleting..." : "Permanently Delete"}
                                </button>

                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
        </div>
        </>
    );
}
