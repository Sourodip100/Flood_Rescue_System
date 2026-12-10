"use client";
import ProfileDetails from "@/components/ProfileDetails";
import Header from "@/components/Header";
import SlideBar from "@/components/Slidebar";
import { useState } from "react";

export default function ProfilePage() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const sidebarItems = [
        { text: "Dashboard", icon: <i className="fa-solid fa-house"></i>, url: "/rescuer" },
        { text: "Assigned Requests", icon: <i className="fas fa-tasks"></i>, url: "/rescuer#assigned" },
        { text: "Ongoing Requests", icon: <i className="fas fa-sync-alt"></i>, url: "/rescuer#ongoing" },
        { text: "Resource Inventory", icon: <i className="fas fa-boxes"></i>, url: "/rescuer#inventory" },
        { text: "Rescue History", icon: <i className="fas fa-history"></i>, url: "/rescuer#history" },
        { text: "Profile",  icon: <i className="fas fa-user"></i>, url: "/rescuer/profile" },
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