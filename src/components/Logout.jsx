// export async function logout(router) {
//     try {
//         const response = await fetch("/api/auth/logout", {
//             method: "GET",
//             cache: "no-store",
//         });

//         if (!response.ok) {
//             throw new Error("Logout failed");
//         }

//         router.replace("/");
//         router.refresh();

//     } catch (error) {
//         console.error("Logout error:", error);
//         alert("Unable to logout. Please try again.");
//     }
// }

export async function logout(router) {
    try {
        const response = await fetch("/api/auth/logout", {
            method: "GET",
            cache: "no-store",
        });

        const responseText = await response.text();

        console.log("Logout API status:", response.status);
        console.log("Logout API response:", responseText);

        if (!response.ok) {
            throw new Error("Logout API failed");
        }

        router.replace("/");
        router.refresh();

    } catch (error) {
        console.error("Logout error:", error);
        alert(error.message || "Unable to logout");
    }
}