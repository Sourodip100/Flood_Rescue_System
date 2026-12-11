"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

export default function ThemeProvider({ children }) {
    return (
        <NextThemesProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            storageKey="flood-rescue-theme"
            disableTransitionOnChange
            scriptProps={{ type: "application/json" }}
        >
            {children}
        </NextThemesProvider>
    );
}