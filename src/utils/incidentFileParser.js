
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

function normalizeHeader(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const fieldAliases = {
    category: ["category", "incidentcategory", "severity"],
    incidentDate: ["incidentdate", "date", "reporteddate"],
    incidentTime: ["incidenttime", "time"],
    department: ["department", "dept"],
    location: ["location", "incidentlocation", "area"],
    employeeName: ["employeename", "employee", "victimname"],
    incidentType: ["incidenttype", "type"],
    description: ["description", "incidentdescription", "details"],
    immediateAction: ["immediateaction", "actiontaken"],
    rootCause: ["rootcause", "cause", "investigationfindings"],
    correctiveAction: ["correctiveaction", "preventiveaction"],
    responsiblePerson: ["responsibleperson", "assignedto"],
    targetDate: ["targetdate", "duedate"],
    status: ["status", "actionstatus"]
};

function mapIncidentRow(row) {
    const normalizedRow = {};

    Object.entries(row).forEach(([key, value]) => {
        normalizedRow[normalizeHeader(key)] = value;
    });

    const incident = {};

    Object.entries(fieldAliases).forEach(([field, aliases]) => {
        const matchedKey = aliases.find(
            (alias) => normalizedRow[alias] !== undefined
        );

        incident[field] = matchedKey
            ? String(normalizedRow[matchedKey] ?? "").trim()
            : "";
    });

    incident.category = /major/i.test(incident.category)
        ? "Major"
        : /minor/i.test(incident.category)
            ? "Minor"
            : incident.category;

    incident.status = /closed/i.test(incident.status)
        ? "Closed"
        : /progress/i.test(incident.status)
            ? "In Progress"
            : incident.status || "Open";

    return incident;
}

function extractDate(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }

    return String(value ?? "").trim();
}

async function readExcel(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    return XLSX.utils.sheet_to_json(sheet, {
        defval: "",
        raw: false
    }).map(mapIncidentRow);
}

async function readWord(file) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });

    return [{
        description: result.value.trim(),
        status: "Open"
    }];
}

async function readPDF(file) {
    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
        useWorkerFetch: false,
        isEvalSupported: false
    }).promise;

    let text = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        text += content.items
            .map((item) => item.str)
            .join(" ") + "\n";
    }

    if (!text.trim()) {
        throw new Error(
            "PDF mein readable text nahi mila. Scanned PDF ke liye OCR required hai."
        );
    }

    return [{
        description: text.trim(),
        status: "Open"
    }];
}

export async function parseIncidentFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    let records;

    if (["xlsx", "xls", "csv"].includes(extension)) {
        records = await readExcel(file);
    } else if (extension === "docx") {
        records = await readWord(file);
    } else if (extension === "pdf") {
        records = await readPDF(file);
    } else {
        throw new Error("Only Excel, Word DOCX, CSV and PDF files are supported.");
    }

    return records.map((record) => ({
        ...record,
        incidentDate: extractDate(record.incidentDate),
        id: crypto.randomUUID()
    }));
}
