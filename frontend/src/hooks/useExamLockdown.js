import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Custom Hook: useExamLockdown
 * Enforces anti-cheating security protections during a live examination:
 * 1. Fullscreen Enforcement & Lock Overlay on exit
 * 2. Tab & Window Focus Protection with violation counter & auto-submission
 * 3. Shortcut & Context Menu Guard (disables right-click, copy, paste, F12, Alt+Tab, etc.)
 */
export function useExamLockdown({
    enabled = true,
    maxWarnings = 3,
    onAutoSubmit,
    isExamSubmitted = false
}) {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showFullscreenLock, setShowFullscreenLock] = useState(false);
    const [warningCount, setWarningCount] = useState(0);
    const [showWarningModal, setShowWarningModal] = useState(false);
    const [autoSubmittedDueToCheating, setAutoSubmittedDueToCheating] = useState(false);

    const warningCountRef = useRef(0);
    const lastViolationTimeRef = useRef(0);
    const isSubmittingRef = useRef(false);

    // Check if document is currently in fullscreen
    const checkIsFullscreen = () => {
        return !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
        );
    };

    // Request Fullscreen helper
    const requestFullscreenMode = useCallback(async () => {
        try {
            const elem = document.documentElement;
            if (elem.requestFullscreen) {
                await elem.requestFullscreen();
            } else if (elem.webkitRequestFullscreen) {
                await elem.webkitRequestFullscreen();
            } else if (elem.mozRequestFullScreen) {
                await elem.mozRequestFullScreen();
            } else if (elem.msRequestFullscreen) {
                await elem.msRequestFullscreen();
            }
            setIsFullscreen(true);
            setShowFullscreenLock(false);
        } catch (err) {
            console.warn("Fullscreen request blocked or failed:", err.message);
        }
    }, []);

    // Re-enter Fullscreen Handler
    const reEnterFullscreen = useCallback(() => {
        requestFullscreenMode();
    }, [requestFullscreenMode]);

    // 1. FULLSCREEN ENFORCEMENT & CHANGE LISTENER
    useEffect(() => {
        if (!enabled || isExamSubmitted) return;

        // Attempt initial fullscreen request
        requestFullscreenMode();

        const handleFullscreenChange = () => {
            const inFS = checkIsFullscreen();
            setIsFullscreen(inFS);
            if (!inFS && !isExamSubmitted && !isSubmittingRef.current) {
                setShowFullscreenLock(true);
            } else if (inFS) {
                setShowFullscreenLock(false);
            }
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
        document.addEventListener("mozfullscreenchange", handleFullscreenChange);
        document.addEventListener("MSFullscreenChange", handleFullscreenChange);

        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
            document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
            document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
            document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
        };
    }, [enabled, isExamSubmitted, requestFullscreenMode]);

    // 2. TAB & WINDOW FOCUS PROTECTION (VISIBILITYCHANGE & BLUR)
    const recordViolation = useCallback((reason) => {
        if (isExamSubmitted || isSubmittingRef.current) return;

        const now = Date.now();
        // Cooldown threshold (1500ms) to prevent double counting on simultaneous blur + visibilitychange
        if (now - lastViolationTimeRef.current < 1500) return;
        lastViolationTimeRef.current = now;

        const nextCount = warningCountRef.current + 1;
        warningCountRef.current = nextCount;
        setWarningCount(nextCount);

        if (nextCount < maxWarnings) {
            setShowWarningModal(true);
        } else {
            // Exceeded maximum allowed warnings -> Trigger Auto Submit
            isSubmittingRef.current = true;
            setAutoSubmittedDueToCheating(true);
            setShowWarningModal(false);
            setShowFullscreenLock(false);
            if (onAutoSubmit) {
                onAutoSubmit(`Anti-Cheating Policy Exceeded: ${reason} (Count: ${nextCount})`);
            }
        }
    }, [isExamSubmitted, maxWarnings, onAutoSubmit]);

    useEffect(() => {
        if (!enabled || isExamSubmitted) return;

        const handleVisibilityChange = () => {
            if (document.hidden && !isExamSubmitted && !isSubmittingRef.current) {
                recordViolation("Tab Switching / Minimizing");
            }
        };

        const handleWindowBlur = () => {
            if (!isExamSubmitted && !isSubmittingRef.current) {
                recordViolation("Window Focus Loss");
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("blur", handleWindowBlur);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("blur", handleWindowBlur);
        };
    }, [enabled, isExamSubmitted, recordViolation]);

    // 3. SHORTCUT & CONTEXT MENU GUARD
    useEffect(() => {
        if (!enabled || isExamSubmitted) return;

        // Block Context Menu (Right-click)
        const handleContextMenu = (e) => {
            e.preventDefault();
            return false;
        };

        // Block Clipboard Operations (Copy, Paste, Cut)
        const handleCopyPaste = (e) => {
            e.preventDefault();
            return false;
        };

        // Block Keyboard Shortcuts (Alt+Tab, F12, DevTools, Ctrl+C, Ctrl+V, etc.)
        const handleKeyDown = (e) => {
            const key = e.key ? e.key.toUpperCase() : "";
            const keyCode = e.keyCode || e.which;

            // F12 / DevTools
            if (key === "F12" || keyCode === 123) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }

            // Ctrl+Shift+I / J / C (DevTools) or Ctrl+U (View Source)
            if (e.ctrlKey && e.shiftKey && (key === "I" || key === "J" || key === "C")) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && key === "U") {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }

            // Copy/Paste/Cut (Ctrl+C, Ctrl+V, Ctrl+X, Cmd+C, Cmd+V, Cmd+X)
            if ((e.ctrlKey || e.metaKey) && (key === "C" || key === "V" || key === "X")) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }

            // Alt+Tab or Meta+Tab (Window switching attempt)
            if (e.altKey || e.metaKey) {
                if (key === "TAB" || keyCode === 9) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            }

            // Ctrl+S / Cmd+S (Save) or Ctrl+P / Cmd+P (Print)
            if ((e.ctrlKey || e.metaKey) && (key === "S" || key === "P")) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
        };

        document.addEventListener("contextmenu", handleContextMenu, true);
        document.addEventListener("copy", handleCopyPaste, true);
        document.addEventListener("paste", handleCopyPaste, true);
        document.addEventListener("cut", handleCopyPaste, true);
        window.addEventListener("keydown", handleKeyDown, true);

        return () => {
            document.removeEventListener("contextmenu", handleContextMenu, true);
            document.removeEventListener("copy", handleCopyPaste, true);
            document.removeEventListener("paste", handleCopyPaste, true);
            document.removeEventListener("cut", handleCopyPaste, true);
            window.removeEventListener("keydown", handleKeyDown, true);
        };
    }, [enabled, isExamSubmitted]);

    const dismissWarningModal = () => {
        setShowWarningModal(false);
    };

    return {
        isFullscreen,
        showFullscreenLock,
        reEnterFullscreen,
        warningCount,
        showWarningModal,
        dismissWarningModal,
        autoSubmittedDueToCheating
    };
}

export default useExamLockdown;
