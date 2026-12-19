
document.addEventListener("DOMContentLoaded", function () {
    const panel = document.getElementById("neurobot-panel");
    const toggle = document.getElementById("neurobot-toggle");
    const close = document.getElementById("neurobot-close");

    const form = document.getElementById("neurobot-form");
    const input = document.getElementById("neurobot-input");
    const mic = document.getElementById("neurobot-mic");
    const messages = document.getElementById("neurobot-messages");

    if (!panel || !toggle || !form || !input || !mic || !messages) {
        console.error("NEUROBOT: One or more required HTML elements are missing.");
        return;
    }

    // Create the status element if home.html does not contain it.
    let status = document.getElementById("neurobot-status");

    if (!status) {
        status = document.createElement("div");
        status.id = "neurobot-status";
        status.className = "neurobot-note";
        status.setAttribute("aria-live", "polite");

        const note = panel.querySelector(".neurobot-note");
        if (note) {
            note.replaceWith(status);
        } else {
            panel.appendChild(status);
        }
    }

    function setStatus(message) {
        if (status) status.textContent = message;
    }

    // =========================================
    // SCHOOL KNOWLEDGE BASE
    // =========================================

    const knowledge = [
        {
            keywords: ["school name", "name school", "which school"],
            answer: "I am the digital companion of SBOA Public School, Guwahati."
        },
        {
            keywords: ["principal", "principal name"],
            answer: "Our principal is Anghshurekha Choudhury."
        },
        {
            keywords: ["firgun", "exhibition"],
            answer: "FIRGUN 2.0 is our interdisciplinary school exhibition, celebrating human possibilities."
        },
        {
            keywords: ["when firgun", "firgun date", "exhibition date", "date exhibition"],
            answer: "FIRGUN 2.0 is scheduled for 24 December 2026."
        },
        {
            keywords: ["firgun time", "exhibition time", "exhibition timing", "what time"],
            answer: "The exhibition runs from 9 AM to 4 PM."
        },
        {
            keywords: ["where firgun", "exhibition venue", "where exhibition", "venue"],
            answer: "The venue is the SBOA Public School campus in Guwahati."
        },
        {
            keywords: ["theme", "firgun theme", "school theme", "exhibition theme"],
            answer: "The theme of FIRGUN 2.0 is The Architecture of Human Possibilities."
        },
        {
            keywords: ["tagline", "slogan"],
            answer: "Evolve, Emerge, Explore with Boundaries Unbounded."
        },
        {
            keywords: ["computer science theme", "department theme", "digital nervous system"],
            answer: "Our Computer Science department presents the Digital Nervous System. Sensors collect information, processors interpret it, and output devices respond."
        },
        {
            keywords: ["project teams", "department teams", "teams"],
            answer: "Our department has four teams: model making, sensors, game development and room decoration."
        },
        {
            keywords: ["school website", "website address"],
            answer: "Our school website is sboaschool.edu.in."
        },
        {
            keywords: ["admission", "admission details"],
            answer: "For admission information, please visit sboaschool.edu.in or contact the school office."
        },
        {
            keywords: ["otto", "otto robot", "robot"],
            answer: "Otto is a small educational robot. A typical Otto uses servo motors to walk and dance, and an ultrasonic sensor to detect obstacles."
        }
    ];

    // =========================================
    // OPEN / CLOSE
    // =========================================

    toggle.addEventListener("click", function () {
        const isOpen = panel.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(isOpen));

        if (isOpen) input.focus();
    });

    if (close) {
        close.addEventListener("click", function () {
            panel.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
            stopListening();

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }
        });
    }

    // =========================================
    // QUESTION MATCHING
    // =========================================

    function normalize(text) {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function findAnswer(question) {
        const query = normalize(question);

        if (!query) return null;

        const queryWords = query.split(" ");

        let bestMatch = null;
        let bestScore = 0;

        for (const item of knowledge) {
            for (const keyword of item.keywords) {
                const phrase = normalize(keyword);

                if (query.includes(phrase) || phrase.includes(query)) {
                    return item.answer;
                }

                const phraseWords = phrase.split(" ");
                const common = phraseWords.filter(word =>
                    queryWords.includes(word)
                ).length;

                const score = common / Math.max(phraseWords.length, queryWords.length);

                if (score > bestScore) {
                    bestScore = score;
                    bestMatch = item.answer;
                }
            }
        }

        return bestScore >= 0.5 ? bestMatch : null;
    }

    // =========================================
    // CHAT MESSAGES
    // =========================================

    function addMessage(text, sender) {
        const message = document.createElement("div");

        message.className = "neurobot-message " + sender;
        message.textContent = text;

        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
    }

    // =========================================
    // TEXT TO SPEECH
    // =========================================

    function speak(text) {
        if (!("speechSynthesis" in window)) {
            setStatus("Text reply displayed. Speech output is unavailable in this browser.");
            return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = "en-IN";
        utterance.rate = 0.95;
        utterance.pitch = 1;

        utterance.onstart = function () {
            setStatus("NEUROBOT is speaking...");
        };

        utterance.onend = function () {
            setStatus("Ready for your next question!");
        };

        utterance.onerror = function () {
            setStatus("Reply displayed. Audio playback was unavailable.");
        };

        window.speechSynthesis.speak(utterance);
    }

    // =========================================
    // PROCESS QUESTIONS
    // =========================================

    function askQuestion(question) {
        const cleanQuestion = question.trim();

        if (!cleanQuestion) {
            setStatus("Please type or speak a question.");
            return;
        }

        panel.classList.add("open");
        toggle.setAttribute("aria-expanded", "true");

        addMessage(cleanQuestion, "user");
        input.value = "";

        setStatus("Thinking...");

        const answer = findAnswer(cleanQuestion) ||
            "I'm sorry, I don't have that information yet. Try asking about our school, principal, FIRGUN 2.0, exhibition or Computer Science Department.";

        addMessage(answer, "bot");
        speak(answer);
    }

    // =========================================
    // TYPED QUESTIONS
    // =========================================

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        askQuestion(input.value);
    });

    // =========================================
    // QUICK QUESTIONS
    // =========================================

    document.querySelectorAll(".neurobot-suggestion").forEach(button => {
        button.addEventListener("click", function () {
            askQuestion(button.dataset.question || button.textContent);
        });
    });

    // =========================================
    // VOICE RECOGNITION
    // =========================================

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    let recognition = null;
    let listening = false;

    function stopListening() {
        if (recognition && listening) {
            recognition.stop();
        }
    }

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = function () {
            listening = true;
            mic.classList.add("listening");
            mic.textContent = "■";
            setStatus("Listening... Speak your question.");
        };

        recognition.onresult = function (event) {
            const spokenQuestion = event.results[0][0].transcript;
            askQuestion(spokenQuestion);
        };

        recognition.onerror = function (event) {
            if (event.error === "not-allowed") {
                setStatus("Microphone permission denied. Allow microphone access in your browser.");
            } else if (event.error === "no-speech") {
                setStatus("I couldn't hear anything. Please try again.");
            } else {
                setStatus("Voice recognition error: " + event.error);
            }
        };

        recognition.onend = function () {
            listening = false;
            mic.classList.remove("listening");
            mic.textContent = "🎙";
        };

    } else {
        mic.disabled = true;
        mic.title = "Voice recognition is not supported in this browser.";
        setStatus("Voice recognition is unavailable in this browser. You can still type questions.");
    }

    mic.addEventListener("click", function () {
        if (!recognition) return;

        if (listening) {
            stopListening();
            setStatus("Voice recognition stopped.");
            return;
        }

        try {
            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }

            recognition.start();
        } catch (error) {
            setStatus("Unable to start the microphone. Please try again.");
            console.error("NEUROBOT microphone error:", error);
        }
    });

    // Stop microphone and speech when leaving the page.
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            stopListening();

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }
        }
    });

    setStatus("Ready! Ask me something about the school.");
    console.log("NEUROBOT initialized successfully.");
});
