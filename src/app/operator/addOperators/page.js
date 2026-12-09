
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Slidebar from "@/components/Slidebar";

const sidebarItems = [
            { url: "/operator", icon: <i className="fa-solid fa-house"/>, text: "Dashboard", state: {} },
            { url: "/operator/addOperators", icon: <i className="fas fa-user-plus" />, text: "Add Operator", state: {} },
            { url: "/operator/addRescuer", icon: <i className="fas fa-user-md" />, text: "Register New Rescuer", state: {} },
            { url: "/operator/addCitizen", icon: <i className="fas fa-user-friends" />, text: "Register New Citizen", state: {} },
            { url: "/operator/users/operators", icon: <i className="fas fa-users" />, text: "Manage Operators", state: {} },
            { url: "/operator/users/rescuers", icon: <i className="fas fa-user-md" />, text: "Manage Rescue Teams", state: {} },
            { url: "/operator/users/citizens", icon: <i className="fas fa-user-friends" />, text: "Manage Citizens", state: {} },
            { url: "/operator/clusters", icon: <i className="fa-solid fa-people-carry-box"/>, text: "Rescue Clusters", state: {} },
            { url: "/operator/profile", icon: <i className="fas fa-user-circle" />, text: "Profile", state: {} },
];

export default function RegisterOperator() {
    const router = useRouter();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        contactNumber: "",
    });

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch("/api/operator/addOperators", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            setMessage("Operator registered successfully!");

            setForm({
                name: "",
                email: "",
                password: "",
                contactNumber: "",
            });

        } catch (error) {
            setMessage(error.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Header showMenu={true} onMenuClick={() => setSidebarOpen((previous) => !previous)}>
                <button
                    className="bg-blue-500 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded"
                    onClick={() => router.push("/auth/login")}
                >
                    Log Out
                </button>
            </Header>

            <div className="p-2 flex flex-row">
                <Slidebar array={sidebarItems} isOpen={sidebarOpen} onNavigate={() => setSidebarOpen(false)}/>

                <main className="min-h-screen flex-1 min-w-0 bg-gray-50 p-4 md:p-8">

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-800">
                            Register New Operator
                        </h1>
                        <p className="text-gray-500 mt-2">
                            Create a new operator account for the rescue management system.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="bg-white max-w-3xl mx-auto p-6 md:p-8 rounded-xl shadow-sm border space-y-5"
                    >

                        <h2 className="text-xl font-semibold text-gray-800">
                            Operator Information
                        </h2>

                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">
                                Full Name
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                placeholder="Enter operator name"
                                className="w-full border text-gray-950 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                required
                                placeholder="operator@example.com"
                                className="w-full text-gray-950 border rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">
                                Password
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                required
                                minLength={8}
                                placeholder="Minimum 8 characters"
                                className="w-full text-gray-950 border rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">
                                Contact Number
                            </label>
                            <input
                                type="tel"
                                name="contactNumber"
                                value={form.contactNumber}
                                onChange={handleChange}
                                placeholder="Enter contact number"
                                className="w-full text-gray-950 border rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>

                        {message && (
                            <p className={`text-sm font-medium ${
                                message.includes("successfully")
                                    ? "text-green-600"
                                    : "text-red-600"
                            }`}>
                                {message}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
                        >
                            {loading ? "Registering..." : "Register Operator"}
                        </button>

                    </form>
                </main>
            </div>
        </>
    );
}
