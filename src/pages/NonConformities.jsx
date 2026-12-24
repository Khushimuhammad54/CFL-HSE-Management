import RecordModule from "../components/RecordModule";

function NonConformities() {
    return (
        <RecordModule
            title="Non-Conformity Management"
            subtitle="HSE findings, corrective actions and closure tracking"
            storageKey="cflNCs"
            fields={[
                {
                    name: "reference",
                    label: "NC Reference",
                    required: true
                },
                {
                    name: "department",
                    label: "Department",
                    required: true
                },
                {
                    name: "description",
                    label: "NC Description",
                    type: "textarea",
                    required: true
                },
                {
                    name: "responsible",
                    label: "Responsible Person",
                    required: true
                },
                {
                    name: "targetDate",
                    label: "Target Date",
                    type: "date",
                    required: true
                },
                {
                    name: "priority",
                    label: "Priority",
                    type: "select",
                    options: [
                        "Low",
                        "Medium",
                        "High",
                        "Critical"
                    ],
                    required: true
                },
                {
                    name: "status",
                    label: "Status",
                    type: "select",
                    options: [
                        "Open",
                        "In Progress",
                        "Closed"
                    ],
                    required: true
                },
                {
                    name: "actionTaken",
                    label: "Corrective Action",
                    type: "textarea"
                }
            ]}
            columns={[
    { key: "reference", label: "Reference" },
    { key: "department", label: "Department" },
    { key: "responsible", label: "Responsible" },
    { key: "targetDate", label: "Target Date" },
    { key: "priority", label: "Priority" },
    { key: "status", label: "Status" }
]}
            categoryStats={[
                {
                    label: "Open NCs",
                    field: "status",
                    value: "Open",
                    icon: "⚠️"
                },
                {
                    label: "Closed NCs",
                    field: "status",
                    value: "Closed",
                    icon: "✅"
                }
            ]}
        />
    );
}

export default NonConformities;
