
import useLocalRecords from "../hooks/useLocalRecords";

function Reports() {
    const [employees] = useLocalRecords("cflEmployees");
    const [inspections] = useLocalRecords("cflInspections");
    const [ncs] = useLocalRecords("cflNCs");
    const [trainings] = useLocalRecords("cflTrainings");
    const [incidents] = useLocalRecords("cflIncidents");
    const [fire] = useLocalRecords("cflFireSafety");
    const [ppe] = useLocalRecords("cflPPE");

    const rows = [
        ["Employees", employees.length],
        ["Inspections", inspections.length],
        ["Non-Conformities", ncs.length],
        ["Training Records", trainings.length],
        ["Incidents", incidents.length],
        ["Fire Safety Records", fire.length],
        ["PPE Records", ppe.length]
    ];

    function exportCSV() {
        const csv = [
            "Module,Total Records",
            ...rows.map((row) => row.join(","))
        ].join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "CFL-HSE-Summary-Report.csv";
        link.click();

        URL.revokeObjectURL(url);
    }

    return (
        <section className="dashboard">
            <h1>HSE Reports</h1>
            <p>Summary of records saved in this browser</p>

            <div className="employee-table">
                <h2>Module Summary</h2>

                <table>
                    <thead>
                        <tr>
                            <th>Module</th>
                            <th>Total Records</th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.map(([name, total]) => (
                            <tr key={name}>
                                <td>{name}</td>
                                <td>{total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <button
                    className="report-button"
                    type="button"
                    onClick={exportCSV}
                >
                    Export Summary CSV
                </button>
            </div>
        </section>
    );
}

export default Reports;
