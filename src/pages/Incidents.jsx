
import RecordModule from "../components/RecordModule";

function Incidents() {
    return (
        <RecordModule
            title="Incident Management"
            subtitle="Combined Fabrics Limited — HSE incident records"
            storageKey="cflIncidents"
            fields={[
                {
                    name: "category",
                    label: "Incident Category",
                    type: "select",
                    options: ["Major", "Minor"],
                    required: true
                },
                {
                    name: "incidentDate",
                    label: "Incident Date",
                    type: "date",
                    required: true
                },
                {
                    name: "incidentTime",
                    label: "Incident Time",
                    type: "time",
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
                    name: "employeeName",
                    label: "Employee Name"
                },
                {
                    name: "incidentType",
                    label: "Incident Type",
                    type: "select",
                    options: [
                        "Injury",
                        "Fire",
                        "Near Miss",
                        "Property Damage",
                        "Equipment Damage",
                        "Chemical Spill",
                        "Other"
                    ],
                    required: true
                },
                {
                    name: "description",
                    label: "Incident Description",
                    type: "textarea",
                    required: true
                },
                {
                    name: "immediateAction",
                    label: "Immediate Action Taken",
                    type: "textarea"
                },
                {
                    name: "rootCause",
                    label: "Root Cause / Investigation Findings",
                    type: "textarea"
                },
                {
                    name: "correctiveAction",
                    label: "Corrective / Preventive Action",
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
    { key: "incidentDate", label: "Date" },
    { key: "incidentTime", label: "Time" },
    { key: "department", label: "Department" },
    { key: "location", label: "Location" },
    { key: "incidentType", label: "Type" },
    { key: "status", label: "Status" }
]}
            categoryStats={[
                {
                    label: "Major Incidents",
                    field: "category",
                    value: "Major",
                    icon: "🔴"
                },
                {
                    label: "Minor Incidents",
                    field: "category",
                    value: "Minor",
                    icon: "🟡"
                },
                {
                    label: "Closed Incidents",
                    field: "status",
                    value: "Closed",
                    icon: "✅"
                }
            ]}
        />
    );
}

export default Incidents;
