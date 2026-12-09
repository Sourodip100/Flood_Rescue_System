"use client";
import ProfileDetails from "@/components/ProfileDetails";
import Header from "@/components/Header";
import SlideBar from "@/components/Slidebar";
import { useState } from "react";

export default function ProfilePage() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const sidebarItems = [
        { url: "/citizen", icon: <i className="fa-solid fa-house"></i>, text: "Dashboard" },
        { url: "/citizen/request", icon: <i className="fa-solid fa-plus"></i>, text: "Create Request" },
        { url: "/citizen/myRequests", icon: <i className="fa-solid fa-list"></i>, text: "My Requests" },
        { url: "/citizen/profile", icon: <i className="fa-solid fa-user"></i>, text: "Profile" },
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