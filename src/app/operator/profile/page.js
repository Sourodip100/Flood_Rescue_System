"use client";
import ProfileDetails from "@/components/ProfileDetails";
import Header from "@/components/Header";
import SlideBar from "@/components/Slidebar";
import { useState } from "react";

export default function ProfilePage() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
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