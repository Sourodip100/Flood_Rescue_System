
"use client";

import { useEffect, useState } from "react";

export default function ProfileDetails() {
    const [profile, setProfile] = useState(null);

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: ""
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState("");

    async function fetchProfile() {
        try {
            const response = await fetch("/api/profile");
            const data = await response.json();

            if (!response.ok) {
                setMessage(data.error || "Unable to load profile");
                return;
            }

            setProfile(data.profile);

            setForm({
                name: data.profile.name,
                email: data.profile.email,
                phone: data.profile.phone
            });
        } catch {
            setMessage("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchProfile();
    }, []);

    function handleChange(e) {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));

        // Remove the previous error while editing the field.
        setErrors((previous) => ({
            ...previous,
            [name]: ""
        }));
    }

    async function handleSave(e) {
        e.preventDefault();

        setSaving(true);
        setErrors({});
        setMessage("");

        try {
            const response = await fetch("/api/profile", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(form)
            });

            const data = await response.json();

            if (!response.ok) {
                if (data.errors) {
                    setErrors(data.errors);

                    // Popup notification
                    alert(
                        Object.values(data.errors).filter(Boolean).join("\n")
                    );
                } else {
                    setMessage(data.error || "Profile update failed");
                    alert(data.error || "Profile update failed");
                }

                return;
            }

            setMessage(data.message);
            setEditing(false);
            setErrors({});

            await fetchProfile();

        } catch (error) {
            setMessage("Unable to connect to server");
            alert("Unable to connect to server");
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="p-10 text-center text-slate-500">
                Loading profile...
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="p-6 text-center text-red-500">
                {message || "Unable to load profile"}
            </div>
        );
    }

    const fields = [
        { label: "Full Name", name: "name", icon: "fa-user" },
        { label: "Email Address", name: "email", icon: "fa-envelope" },
        { label: "Mobile Number", name: "phone", icon: "fa-phone" }
    ];

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6">

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">

                <div className="bg-cyan-700 p-6 text-white">
                    <h1 className="text-2xl font-bold">
                        Profile Details
                    </h1>

                    <p className="text-cyan-100 mt-1">
                        View and manage your account information
                    </p>
                </div>

                <div className="p-6 sm:p-8">

                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                                Personal Information
                            </h2>

                            <p className="text-sm text-slate-500">
                                Account type: {profile.role}
                            </p>
                        </div>

                        {!editing && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditing(true);
                                    setErrors({});
                                    setMessage("");
                                }}
                                className="px-4 py-2 rounded-lg bg-cyan-600 text-white hover:bg-cyan-700"
                            >
                                <i className="fa-solid fa-pen mr-2" />
                                Edit
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleSave} className="space-y-5">

                        {fields.map((field) => (
                            <div key={field.name}>

                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    {field.label}
                                </label>

                                <div className={`flex items-center gap-3 border rounded-xl px-4 ${
                                    errors[field.name]
                                        ? "border-red-500 ring-1 ring-red-200"
                                        : "border-slate-300 dark:border-slate-600"
                                }`}>
                                    <i className={`fa-solid ${field.icon} text-slate-400`} />

                                    <input
                                        type={field.name === "email" ? "email" : "text"}
                                        name={field.name}
                                        value={form[field.name]}
                                        onChange={handleChange}
                                        disabled={!editing || saving}
                                        required={
                                            field.name !== "phone" ||
                                            profile.role === "Rescuer"
                                        }
                                        className="w-full py-3 outline-none bg-transparent text-slate-800 dark:text-white disabled:opacity-80"
                                    />
                                </div>

                                {/* Inline red error */}
                                {errors[field.name] && (
                                    <p className="text-red-500 text-sm mt-1 font-medium">
                                        <i className="fa-solid fa-circle-exclamation mr-1" />
                                        {errors[field.name]}
                                    </p>
                                )}

                            </div>
                        ))}

                        {profile.role === "Rescuer" && (
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-5">

                                <h2 className="font-bold text-slate-800 dark:text-white mb-4">
                                    Rescue Team Information
                                </h2>

                                <div className="grid grid-cols-2 gap-4">
                                    <ReadOnly label="Team Members" value={profile.membersCount} />
                                    <ReadOnly label="Team Status" value={profile.status} />
                                    <ReadOnly label="Boat Capacity" value={profile.boatCapacity} />
                                    {/* <ReadOnly
                                        label="Resources"
                                        value={JSON.stringify(profile.resources)}
                                    /> */}
                                    <ReadOnly label="Resources" value={JSON.stringify(profile.resources).length} />
                                </div>
                            </div>
                        )}

                        <div className="text-sm text-slate-500">
                            Account created:{" "}
                            {new Date(profile.createdAt).toLocaleDateString()}
                        </div>

                        {message && (
                            <div className="p-3 rounded-lg text-sm bg-green-50 text-green-700">
                                {message}
                            </div>
                        )}

                        {editing && (
                            <div className="flex gap-3 pt-3">

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-400 text-white py-3 rounded-xl font-bold"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => {
                                        setForm({
                                            name: profile.name,
                                            email: profile.email,
                                            phone: profile.phone
                                        });

                                        setErrors({});
                                        setMessage("");
                                        setEditing(false);
                                    }}
                                    className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-white"
                                >
                                    Cancel
                                </button>

                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}

function ReadOnly({ label, value }) {
    return (
        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
            <p className="text-xs text-slate-500 mb-1">{label}</p>

            <p className="font-semibold text-slate-800 dark:text-white break-words">
                {String(value ?? "-")}
            </p>
        </div>
    );
}
