
"use client";

import { createContext, useContext, useEffect, useState } from "react";

import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import pa from "../../messages/pa.json";
import bn from "../../messages/bn.json";

const dictionaries = {
    en,
    hi,
    pa,
    bn,
};

const CitizenLanguageContext = createContext(null);

export function CitizenLanguageProvider({ children }) {
    const [language, setLanguage] = useState("en");
    const [loaded, setLoaded] = useState(false);

    // Load previously selected language
    useEffect(() => {
        const savedLanguage = localStorage.getItem("citizenLanguage");

        if (savedLanguage && dictionaries[savedLanguage]) {
            setLanguage(savedLanguage);
        }

        setLoaded(true);
    }, []);

    // Change and save language
    function changeLanguage(newLanguage) {
        if (!dictionaries[newLanguage]) return;

        setLanguage(newLanguage);
        localStorage.setItem("citizenLanguage", newLanguage);
    }

    // Get translated text
    function t(key) {
        return (
            dictionaries[language]?.Citizen?.[key] ??
            dictionaries.en?.Citizen?.[key] ??
            key
        );
    }

    return (
        <CitizenLanguageContext.Provider
            value={{ language, setLanguage: changeLanguage, t, loaded }}
        >
            {children}
        </CitizenLanguageContext.Provider>
    );
}

export function useCitizenLanguage() {
    const context = useContext(CitizenLanguageContext);

    if (!context) {
        throw new Error(
            "useCitizenLanguage must be used inside CitizenLanguageProvider"
        );
    }

    return context;
}
