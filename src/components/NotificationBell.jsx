
"use client";

import { useEffect, useState } from "react";

export default function NotificationBell() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    async function fetchNotifications() {
        try {
            setLoading(true);

            const response = await fetch(
                "/api/rescuer/notifications",
                { cache: "no-store" }
            );

            if (!response.ok) return;

            const data = await response.json();

            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);

        } catch (error) {
            console.error("Notification fetch error:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchNotifications();

        const interval = setInterval(() => {
            fetchNotifications();
        }, 10000);

        return () => clearInterval(interval);
    }, []);

    async function markAsRead(notificationId) {
        try {
            const response = await fetch(
                `/api/rescuer/notifications/${notificationId}`,
                { method: "PATCH" }
            );

            if (response.ok) {
                setNotifications(prev =>
                    prev.map(item =>
                        item.id === notificationId
                            ? { ...item, isRead: true }
                            : item
                    )
                );

                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (error) {
            console.error("Mark as read error:", error);
        }
    }

    async function handleNotificationClick(notification) {
        if (!notification.isRead) {
            await markAsRead(notification.id);
        }

        setIsOpen(false);

        if (notification.requestId) {
            window.location.href =
                `/rescuer/requests/${notification.requestId}`;
        }
    }

    return (
        <div className="relative">

            {/* Notification Bell */}
            <button
                onClick={() => {
                    setIsOpen(!isOpen);
                    if (!isOpen) fetchNotifications();
                }}
                className="relative p-2 rounded-full hover:bg-gray-100 transition hover:text-gray-700"
                aria-label="Notifications"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10 21h4" />
                </svg>

                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Dropdown */}
            {isOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">

                    <div className="flex justify-between items-center p-4 border-b">
                        <h3 className="font-semibold text-gray-800">
                            Notifications
                        </h3>

                        <span className="text-sm text-gray-500">
                            {unreadCount} unread
                        </span>
                    </div>

                    <div className="max-h-96 overflow-y-auto">

                        {loading && notifications.length === 0 ? (
                            <p className="p-5 text-center text-gray-500">
                                Loading notifications...
                            </p>
                        ) : notifications.length === 0 ? (
                            <p className="p-5 text-center text-gray-500">
                                No notifications yet.
                            </p>
                        ) : (
                            notifications.map(notification => (
                                <button
                                    key={notification.id}
                                    onClick={() =>
                                        handleNotificationClick(notification)
                                    }
                                    className={`w-full text-left p-4 border-b hover:bg-gray-50 transition ${
                                        !notification.isRead
                                            ? "bg-blue-50"
                                            : "bg-white"
                                    }`}
                                >
                                    <div className="flex gap-3">

                                        <div className="mt-1">
                                            <span className="text-xl">
                                                {notification.type ===
                                                "RESCUE_ASSIGNED"
                                                    ? "🚨"
                                                    : "🔔"}
                                            </span>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between gap-2">
                                                <p className="font-semibold text-sm text-gray-800">
                                                    {notification.title}
                                                </p>

                                                {!notification.isRead && (
                                                    <span className="w-2 h-2 mt-1.5 rounded-full bg-blue-600 shrink-0" />
                                                )}
                                            </div>

                                            <p className="text-sm text-gray-600 mt-1">
                                                {notification.message}
                                            </p>

                                            <p className="text-xs text-gray-400 mt-2">
                                                {new Date(
                                                    notification.createdAt
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}

                    </div>

                    <div className="p-3 border-t text-center">
                        <button
                            onClick={fetchNotifications}
                            className="text-sm text-blue-600 hover:underline"
                        >
                            Refresh notifications
                        </button>
                    </div>

                </div>
            )}
        </div>
    );
}
