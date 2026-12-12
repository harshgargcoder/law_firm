# Internship applications in Google Sheets

1. Create a Google Sheet and open **Extensions → Apps Script**.
2. Paste `internship-applications.gs` into the editor. Set `DRIVE_FOLDER_ID` if CV files should be saved to a Google Drive folder.
3. Deploy it as **Web app** with **Execute as: Me** and **Who has access: Anyone**. Copy the web app URL.
4. Add the URL to the server environment as `GOOGLE_SHEETS_WEBHOOK_URL`.

## Admin panel access

Set these server environment variables:

```env
ADMIN_PASSWORD=choose-a-strong-admin-password
ADMIN_SESSION_SECRET=choose-another-long-random-secret
GOOGLE_SHEETS_READ_TOKEN=choose-a-third-long-random-token
```

Put the same `GOOGLE_SHEETS_READ_TOKEN` value in the Apps Script `READ_TOKEN` constant. Redeploy the Apps Script after changing it. Open `/admin`; you will be redirected to the admin sign-in page. The dashboard and applications page then fetch live data from the sheet.

The script creates an `Internship Form Submission` tab automatically with this table:

| Application ID | Submitted At | Full Name | Email Address | Phone Number | Area of Interest / Legal Role | Cover Letter / Statement of Purpose | CV/Resume Name | CV/Resume URL | Status |
|---|---|---|---|---|---|---|---|---|---|

The CV itself is uploaded to Drive when `DRIVE_FOLDER_ID` is set; the sheet stores its link. Without a folder ID, the applicant details are still saved, but the CV URL stays blank.
