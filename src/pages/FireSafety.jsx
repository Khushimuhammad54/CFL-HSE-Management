
import RecordModule from "../components/RecordModule";

function FireSafety() {
    return (
        <RecordModule
            title="Fire Safety Management"
            subtitle="Fire equipment inspection and maintenance records"
            storageKey="cflFireSafety"
            fields={[
                {
                    name: "equipmentType",
                    label: "Equipment Type",
                    type: "select",
                    options: [
                        "Fire Extinguisher",
                        "Hydrant",
                        "Hose Reel",
                        "Fire Pump",
                        "Fire Alarm Panel",
                        "Emergency Exit"
                    ],
                    required: true
                },
                {
                    name: "equipmentId",
                    label: "Equipment ID",
                    required: true
                },
                {
                    name: "location",
                    label: "Location / Department",
                    required: true
                },
                {
                    name: "inspectionDate",
                    label: "Inspection Date",
                    type: "date",
                    required: true
                },
                {
                    name: "nextDueDate",
                    label: "Next Due Date",
                    type: "date",
                    required: true
                },
                {
                    name: "condition",
                    label: "Condition",
                    type: "select",
                    options: [
                        "Good",
                        "Faulty",
                        "Due"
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
    { key: "equipmentType", label: "Equipment" },
    { key: "equipmentId", label: "ID" },
    { key: "location", label: "Location" },
    { key: "inspectionDate", label: "Inspection Date" },
    { key: "nextDueDate", label: "Next Due" },
    { key: "condition", label: "Condition" }
]}
            categoryStats={[
                {
                    label: "Good Condition",
                    field: "condition",
                    value: "Good",
                    icon: "✅"
                },
                {
                    label: "Faulty Equipment",
                    field: "condition",
                    value: "Faulty",
                    icon: "⚠️"
                }
            ]}
        />
    );
}

export default FireSafety;
