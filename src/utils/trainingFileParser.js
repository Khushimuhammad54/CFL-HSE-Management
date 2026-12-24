
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

function normalizeHeader(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const aliases = {
    employeeName: ["employeename", "employee", "name", "participant"],
    department: ["department", "dept"],
    trainingTitle: ["trainingtitle", "training", "trainingname", "topic"],
    trainer: ["trainer", "trainername", "conductedby"],
    trainingDate: ["trainingdate", "date", "dateoftraining"],
    duration: ["duration", "trainingduration", "hours"],
    status: ["status", "trainingstatus", "attendancestatus"]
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
        status.includes("complete") ? "Completed" :
        status.includes("absent") ? "Absent" :
        status.includes("schedule") ? "Scheduled" : "";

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
            Object.values(record).some(
                (value) => String(value).trim()
            )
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
        trainingTitle: result.value.trim()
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
        trainingTitle: extractedText.trim()
    }];
}

export async function parseTrainingFile(file) {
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
