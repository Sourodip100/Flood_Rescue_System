
import AccountManagementPage from "@/components/AccountManagementPage";

export default function RescuersPage() {
    return (
        <AccountManagementPage
            title="Rescue Team Management"
            endpoint="/api/operator/users/rescuers"
            dataKey="rescuers"
            recordDescription="rescue team"
            fields={[
                { key: "name", label: "Team Name" },
                { key: "email", label: "Email" },
                { key: "contactNumber", label: "Contact Number" },
                {
                    key: "membersCount",
                    label: "Team Members",
                    type: "number",
                    min: 1
                },
                {
                    key: "boatCapacity",
                    label: "Boat Capacity",
                    type: "number",
                    min: 0
                }
            ]}
        />
    );
}
