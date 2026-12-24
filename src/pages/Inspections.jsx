
import RecordModule from "../components/RecordModule";

const categories = [
    "Fire Extinguisher Inspection",
    "Fire Hydrant Inspection",
    "Fire Hose Reel Inspection",
    "Emergency Eyewash Inspection",
    "Emergency Exit Door Inspection",
    "Fire Bucket Inspection",
    "Emergency Exit Light Inspection",
    "Lift Inspection",
    "Forklift Inspection",
    "Fire Alarm Panel Complete Inspection",
    "First Aid Box Inspection",
    "PPE Inspection",
    "Other Inspection"
];

function Inspections() {
    return (
        <RecordModule
            title="Monthly HSE Inspections"
            subtitle="Combined Fabrics Limited — Monthly Inspection Records"
            storageKey="cflInspections"
            fields={[
                {
                    name: "category",
                    label: "Inspection Category",
                    type: "select",
                    options: categories,
                    required: true
                },
                {
                    name: "inspectionMonth",
                    label: "Inspection Month",
                    type: "month",
                    required: true
                },
                {
                    name: "inspectionDate",
                    label: "Inspection Date",
                    type: "date",
                    required: true
                },
                {
                    name: "department",
                    label: "Department",
                    required: true
                },
                {
                    name: "location",
                    label: "Location",
                    required: true
                },
                {
                    name: "inspector",
                    label: "Inspector Name",
                    required: true
                },
                {
                    name: "totalChecked",
                    label: "Total Checked",
                    type: "number",
                    min: "0",
                    required: true
                },
                {
                    name: "satisfactory",
                    label: "Satisfactory / OK",
                    type: "number",
                    min: "0",
                    required: true
                },
                {
                    name: "unsatisfactory",
                    label: "Unsatisfactory / Not OK",
                    type: "number",
                    min: "0",
                    required: true
                },
                {
                    name: "findings",
                    label: "Findings / NC Details",
                    type: "textarea"
                },
                {
                    name: "correctiveAction",
                    label: "Corrective Action",
                    type: "textarea"
                },
                {
                    name: "responsiblePerson",
                    label: "Responsible Person"
                },
                {
                    name: "targetDate",
                    label: "Target Date",
                    type: "date"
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
                }
            ]}
            columns={[
    { key: "category", label: "Category" },
    { key: "inspectionMonth", label: "Month" },
    { key: "department", label: "Department" },
    { key: "inspector", label: "Inspector" },
    { key: "totalChecked", label: "Total" },
    { key: "unsatisfactory", label: "Not OK" },
    { key: "status", label: "Status" }
]}
            categoryStats={[
                {
                    label: "Open Records",
                    field: "status",
                    value: "Open",
                    icon: "⏳"
                },
                {
                    label: "Closed Records",
                    field: "status",
                    value: "Closed",
                    icon: "✅"
                }
            ]}
        />
    );
}

export default Inspections;
