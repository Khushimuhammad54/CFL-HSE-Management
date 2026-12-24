
import RecordModule from "../components/RecordModule";

function Training() {
    return (
        <RecordModule
            title="Training Management"
            subtitle="Employee training and attendance records"
            storageKey="cflTrainings"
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
                    name: "trainingTitle",
                    label: "Training Title",
                    required: true
                },
                {
                    name: "trainer",
                    label: "Trainer Name",
                    required: true
                },
                {
                    name: "trainingDate",
                    label: "Training Date",
                    type: "date",
                    required: true
                },
                {
                    name: "duration",
                    label: "Duration"
                },
                {
                    name: "status",
                    label: "Status",
                    type: "select",
                    options: [
                        "Scheduled",
                        "Completed",
                        "Absent"
                    ],
                    required: true
                }
            ]}
            columns={[
    { key: "employeeName", label: "Employee" },
    { key: "department", label: "Department" },
    { key: "trainingTitle", label: "Training" },
    { key: "trainer", label: "Trainer" },
    { key: "trainingDate", label: "Date" },
    { key: "status", label: "Status" }
]}
            categoryStats={[
                {
                    label: "Completed",
                    field: "status",
                    value: "Completed",
                    icon: "🎓"
                },
                {
                    label: "Absent",
                    field: "status",
                    value: "Absent",
                    icon: "❌"
                }
            ]}
        />
    );
}

export default Training;

