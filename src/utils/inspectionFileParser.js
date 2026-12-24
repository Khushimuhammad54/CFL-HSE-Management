
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

function normalizeHeader(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const aliases = {
    category: ["category", "inspectioncategory", "inspectiontype"],
    inspectionMonth: ["inspectionmonth", "month"],
    inspectionDate: ["inspectiondate", "date"],
    department: ["department", "dept"],
    location: ["location", "area"],
    inspector: ["inspector", "inspectorname", "checkedby"],
    totalChecked: ["totalchecked", "total", "totalinspected"],
    satisfactory: ["satisfactory", "ok", "satisfactorycount"],
    unsatisfactory: ["unsatisfactory", "notok", "unsatisfactorycount"],
    findings: ["findings", "ncdetails", "inspectionfindings"],
    correctiveAction: ["correctiveaction", "actiontaken"],
    responsiblePerson: ["responsibleperson", "assignedto"],
    targetDate: ["targetdate", "duedate"],
    status: ["status", "actionstatus"]
};

function mapRow(row) {
    const normalized = {};

    Object.entries(row).forEach(([key, value]) => {
        normalized[normalizeHeader(key)] = value;
    });

    const record = {};

    Object.entries(aliases).forEach(([field, possibleNames]) => {
        const matched = possibleNames.find(
            (name) => normalized[name] !== undefined
        );

        record[field] = matched
            ? String(normalized[matched] ?? "").trim()
            : "";
    });

    const status = record.status.toLowerCase();

    record.status =
        status.includes("closed") ? "Closed" :
        status.includes("progress") ? "In Progress" :
        status.includes("open") ? "Open" : "";

    return record;
}

async function readExcel(file) {
    const buffer = await file.arrayBuffer();

    const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true
    });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    if (!sheet) {
        throw new Error("Excel file mein worksheet nahi mili.");
    }

    return XLSX.utils.sheet_to_json(sheet, {
        defval: "",
        raw: false
    })
        .map(mapRow)
        .filter((record) =>
            Object.values(record).some((value) => String(value).trim())
        );
}

async function readWord(file) {
    const buffer = await file.arrayBuffer();

    const result = await mammoth.extractRawText({
        arrayBuffer: buffer
    });

    if (!result.value.trim()) {
        throw new Error("Word file mein readable text nahi mila.");
    }

    return [{
        findings: result.value.trim(),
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

    let extractedText = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        extractedText += content.items
            .map((item) => item.str)
            .join(" ") + "\n";
    }

    if (!extractedText.trim()) {
        throw new Error(
            "PDF mein readable text nahi mila. Scanned PDF ke liye OCR required hai."
        );
    }

    return [{
        findings: extractedText.trim(),
        status: "Open"
    }];
}

export async function parseInspectionFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    let records;

    if (["xlsx", "xls", "csv"].includes(extension)) {
        records = await readExcel(file);
    } else if (extension === "docx") {
        records = await readWord(file);
    } else if (extension === "pdf") {
        records = await readPDF(file);
    } else {
        throw new Error(
            "Only Excel, CSV, Word DOCX and PDF files are supported."
        );
    }

    return records.map((record) => ({
        ...record,
        id: crypto.randomUUID()
    }));
}
