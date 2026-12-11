import { CitizenLanguageProvider } from "@/components/CitizenLanguageContext";

export default function CitizenLayout({ children }) {
    return (
        <CitizenLanguageProvider>
            {children}
        </CitizenLanguageProvider>
    );
}