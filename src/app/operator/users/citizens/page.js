
import AccountManagementPage from "@/components/AccountManagementPage";

export default function CitizensPage() {
    return (
        <AccountManagementPage
            title="Citizen Management"
            endpoint="/api/operator/users/citizens"
            dataKey="citizens"
            recordDescription="citizen"
            fields={[
                { key: "name", label: "Full Name" },
                { key: "email", label: "Email" },
                {
                    key: "phone",
                    label: "Phone Number",
                    required: false
                }
            ]}
        />
    );
}
