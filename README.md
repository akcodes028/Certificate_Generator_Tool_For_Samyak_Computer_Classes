# Samyak Computer Classes Certificate Generator

Internal MVP for generating Samyak certificates from a single form entry or Excel/CSV bulk data.

## Structure

- `html/` contains all pages, sections, and reusable HTML components.
- `css/` contains split styles for base, layout, forms, certificate, and responsive behavior.
- `js/` contains browser modules for routing, storage, rendering, import, export, and verification.
- `backend/Code.gs` contains the Google Apps Script API skeleton for Google Sheets.
- `data/google-sheet-structure.csv` documents the certificate sheet columns.

## Run Locally

Start a static server from the project root and open `http://localhost:8000/html/index.html`.

```powershell
python -m http.server 8000
```

The frontend uses SheetJS, QRCode, html2canvas, jsPDF, JSZip, and lucide from CDN.

## Google Apps Script Web App URL

Frontend sync is configured in `js/api.js`:

```text
https://script.google.com/macros/s/AKfycbzaifkv9oUT9sCd81z1QxSsuM32_zWiOSc6DkzvyU1Oui-uLSsfZpZ2SzQlt4eWMLOk/exec
```

Deploy Apps Script with:

```text
Execute as: Me
Who has access: Anyone
```

If the URL opens a Google sign-in page, redeploy the Apps Script Web App and select public access again.

## Bulk Upload Columns

Recommended Excel/CSV columns:

```text
studentName, courseName, grade, totalMarks, percentage, result, joiningDate, endingDate
```

For examination certificates, use:

```text
studentName, courseName, grade, totalMarks, percentage, result
```

For course completion certificates, use:

```text
studentName, courseName, grade, joiningDate, endingDate
```

The course completion certificate uses the title `Certificate of Excellence` and includes the highlighted wording for live project based internship with training.
"# Certificate_Generator_Tool_For_Samyak_Computer_Classes" 
"# Certificate_Generator_Tool_For_Samyak_Computer_Classes" 
