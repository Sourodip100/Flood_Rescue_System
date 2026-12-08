"use client";
import ProfileDetails from "@/components/ProfileDetails";
import Header from "@/components/Header";
import SlideBar from "@/components/Slidebar";
import { useState } from "react";

export default function ProfilePage() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const sidebarItems = [
            { url: "/operator", text: "Dashboard", state: {} },
            { url: "/operator/addOperators", text: "Add Operator", state: {} },
            { url: "/operator/addRescuer", text: "Register New Rescuer", state: {} },
            { url: "/operator/addCitizen", text: "Register New Citizen", state: {} },
            { url: "/operator/users/operators", text: "Manage Operators", state: {} },
            { url: "/operator/users/rescuers", text: "Manage Rescue Teams", state: {} },
            { url: "/operator/users/citizens", text: "Manage Citizens", state: {} },
    ];
    return (
        <>
            <Header showMenu={true} onMenuClick={() => setSidebarOpen((previous) => !previous)}>
                {/* <button type="button" onClick={logOut} disabled={loggingOut} className="rounded-lg bg-red-500 px-5 py-2.5 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60">
                    {loggingOut ? "Logging out..." : "Log Out"}
                </button> */}
            </Header>
            <div className="flex min-h-[calc(100vh-80px)]">
                <SlideBar
                    array={sidebarItems}
                    isOpen={sidebarOpen}
                    onNavigate={() => setSidebarOpen(false)}
                />
                <main className="min-h-screen w-full bg-slate-100 dark:bg-slate-800">
                    <ProfileDetails />
                </main>
            </div>
        </>
    );
}