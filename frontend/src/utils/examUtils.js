/**
 * Utility functions for calculating exam status (Upcoming, Active, Past),
 * date/time formatting, and status badge styling.
 */

export function parseExamDateTime(examDateVal, startTimeVal) {
    if (!examDateVal) return null;

    try {
        let year, month, day;
        if (Array.isArray(examDateVal)) {
            year = examDateVal[0];
            month = examDateVal[1];
            day = examDateVal[2];
        } else if (typeof examDateVal === "string") {
            const parts = examDateVal.split("T")[0].split("-").map(Number);
            year = parts[0];
            month = parts[1];
            day = parts[2];
        } else if (examDateVal instanceof Date) {
            year = examDateVal.getFullYear();
            month = examDateVal.getMonth() + 1;
            day = examDateVal.getDate();
        } else {
            const d = new Date(examDateVal);
            if (isNaN(d.getTime())) return null;
            year = d.getFullYear();
            month = d.getMonth() + 1;
            day = d.getDate();
        }

        let hours = 0;
        let minutes = 0;

        if (Array.isArray(startTimeVal)) {
            hours = startTimeVal[0] || 0;
            minutes = startTimeVal[1] || 0;
        } else if (typeof startTimeVal === "string") {
            const parts = startTimeVal.split(":").map(Number);
            hours = parts[0] || 0;
            minutes = parts[1] || 0;
        }

        return new Date(year, month - 1, day, hours, minutes, 0);
    } catch (e) {
        console.error("Error parsing exam date time:", e);
        return null;
    }
}

export function getExamCategory(exam) {
    if (!exam) return "UNKNOWN";

    if (exam.status === "DRAFT") {
        return "DRAFT";
    }

    if (exam.status === "COMPLETED") {
        return "PAST";
    }

    const now = new Date();
    const startDate = parseExamDateTime(exam.examDate, exam.startTime);

    if (!startDate) {
        return "UNKNOWN";
    }

    const duration = exam.durationMinutes || 60;
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    if (now < startDate) {
        return "UPCOMING";
    } else if (now >= startDate && now <= endDate) {
        return "ACTIVE";
    } else {
        return "PAST";
    }
}

export function formatExamDate(dateVal) {
    if (!dateVal) return "TBA";
    try {
        if (Array.isArray(dateVal)) {
            const [year, month, day] = dateVal;
            const dateObj = new Date(year, month - 1, day);
            return dateObj.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric"
            });
        }
        if (typeof dateVal === "string") {
            const parts = dateVal.split("T")[0].split("-").map(Number);
            if (parts.length === 3) {
                const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
                return dateObj.toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                });
            }
        }
        const dateObj = new Date(dateVal);
        if (!isNaN(dateObj.getTime())) {
            return dateObj.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric"
            });
        }
        return String(dateVal);
    } catch (e) {
        return String(dateVal || "TBA");
    }
}

export function formatExamTime(timeVal) {
    if (!timeVal) return "TBA";
    try {
        let hours = 0, minutes = 0;
        if (Array.isArray(timeVal)) {
            hours = timeVal[0] || 0;
            minutes = timeVal[1] || 0;
        } else if (typeof timeVal === "string") {
            const parts = timeVal.split(":").map(Number);
            hours = parts[0] || 0;
            minutes = parts[1] || 0;
        } else {
            return String(timeVal);
        }
        const period = hours >= 12 ? "PM" : "AM";
        const formattedHours = hours % 12 === 0 ? 12 : hours % 12;
        const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
        return `${formattedHours}:${formattedMinutes} ${period}`;
    } catch (e) {
        return String(timeVal || "TBA");
    }
}

export function getTimeStatusText(exam) {
    const category = getExamCategory(exam);
    const now = new Date();
    const startDate = parseExamDateTime(exam.examDate, exam.startTime);

    if (category === "DRAFT") return "Draft (Not Published)";
    if (!startDate) return "Date Pending";

    const duration = exam.durationMinutes || 60;
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    if (category === "UPCOMING") {
        const diffMs = startDate - now;
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        if (diffHrs > 24) {
            const days = Math.floor(diffHrs / 24);
            return `Starts in ${days} day${days > 1 ? "s" : ""}`;
        } else if (diffHrs > 0) {
            return `Starts in ${diffHrs}h ${diffMins}m`;
        } else {
            return `Starts in ${diffMins} min${diffMins > 1 ? "s" : ""}`;
        }
    } else if (category === "ACTIVE") {
        const diffMs = endDate - now;
        const diffMins = Math.max(0, Math.floor(diffMs / (1000 * 60)));
        return `ACTIVE • Ends in ${diffMins} min${diffMins !== 1 ? "s" : ""}`;
    } else {
        return `Concluded on ${formatExamDate(exam.examDate)}`;
    }
}
