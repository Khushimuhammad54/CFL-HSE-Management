import RecordModule from "../components/RecordModule";

function PPE() {
    return (
        <RecordModule
            title="PPE Management"
            subtitle="Personal protective equipment issue and inspection records"
            storageKey="cflPPE"
            fields={[
                {
                    name: "employeeName",
                    label: "Employee Name",
                    required: true
                },
                {
                    name: "department",
                    label: "Department",
                    required: true
                },
                {
                    name: "designation",
                    label: "Designation"
                },
                {
                    name: "ppeItem",
                    label: "PPE Item",
                    type: "select",
                    options: [
                        "Safety Shoes",
                        "Helmet",
                        "Safety Glasses",
                        "Chemical Gloves",
                        "Face Shield",
                        "Apron",
                        "Respirator",
                        "Ear Protection",
                        "Other"
                    ],
                    required: true
                },
                {
                    name: "quantity",
                    label: "Quantity",
                    type: "number",
                    min: "1",
                    required: true
                },
                {
                    name: "issueDate",
                    label: "Issue / Inspection Date",
                    type: "date",
                    required: true
                },
                {
                    name: "condition",
                    label: "Condition",
                    type: "select",
                    options: [
                        "New",
                        "Good",
                        "Damaged",
                        "Replace Required"
                    ],
                    required: true
                },
                {
                    name: "remarks",
                    label: "Remarks",
                    type: "textarea"
                }
            ]}
            columns={[
    { key: "employeeName", label: "Employee" },
    { key: "department", label: "Department" },
    { key: "ppeItem", label: "PPE Item" },
    { key: "quantity", label: "Quantity" },
    { key: "issueDate", label: "Date" },
    { key: "condition", label: "Condition" }
]}
            categoryStats={[
                {
                    label: "Replace Required",
                    field: "condition",
                    value: "Replace Required",
                    icon: "⚠️"
                }
            ]}
        />
    );
}

export default PPE;
