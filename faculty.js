const form = document.querySelector("#faculty-application-form");
const statusMessage = document.querySelector("#faculty-application-status");
const resumeInput = form.elements.namedItem("resume");
const submitButton = form.querySelector('button[type="submit"]');
const maximumResumeBytes = 5 * 1024 * 1024;
let uploadedResume = null;
let resumeToken = "";

function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("is-error", isError);
    statusMessage.classList.toggle("is-success", Boolean(message) && !isError);
}

async function readJson(response) {
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || "Your application could not be submitted. Please try again.");
    }
    return result;
}

resumeInput.addEventListener("change", () => {
    uploadedResume = null;
    resumeToken = "";
    showStatus("");
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
        return;
    }

    const resume = resumeInput.files[0];
    if (!resume || (!resume.type.includes("pdf") && !resume.name.toLowerCase().endsWith(".pdf"))) {
        showStatus("Please choose your CV as a PDF.", true);
        return;
    }
    if (resume.size > maximumResumeBytes) {
        showStatus("Your CV must be 5 MB or smaller.", true);
        return;
    }

    submitButton.disabled = true;
    try {
        if (!resumeToken || uploadedResume !== resume) {
            showStatus("Uploading your CV…");
            const uploadResponse = await fetch("/api/faculty-applications/resume", {
                method: "POST",
                headers: { "Content-Type": "application/pdf" },
                body: resume,
            });
            const uploadResult = await readJson(uploadResponse);
            resumeToken = uploadResult.resumeToken;
            uploadedResume = resume;
        }

        showStatus("Submitting your application…");
        const fields = Object.fromEntries(new FormData(form).entries());
        const application = {
            fullName: fields.fullName,
            phone: fields.phone,
            email: fields.email,
            position: fields.position,
            qualification: fields.qualification,
            experienceYears: fields.experienceYears,
            address: fields.address,
            message: fields.message,
            consent: fields.consent,
            resumeToken,
        };
        const response = await fetch("/api/faculty-applications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(application),
        });
        const result = await readJson(response);
        form.reset();
        uploadedResume = null;
        resumeToken = "";
        showStatus(result.message);
    } catch (error) {
        console.error(error);
        showStatus(error.message, true);
    } finally {
        submitButton.disabled = false;
    }
});
