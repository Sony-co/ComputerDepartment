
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
        },
                {
            keywords: [
                "where is sboa public school located",
                "where is the school located",
                "how do i reach sboa public school",
                "what city is the school in"
            ],
            answer: "SBOA Public School is in Guwahati. For the exact address and directions, please check the official school website or contact the school office."
        },
        {
            keywords: [
                "how can i contact the school",
                "school contact details",
                "how do i call the school",
                "what is the school's phone number"
            ],
            answer: "For the school's current phone number and contact details, please visit sboaschool.edu.in or contact the school office."
        },
        {
            keywords: [
                "what is the official website of the school",
                "give me the school website",
                "where can i find the school online"
            ],
            answer: "The official school website is sboaschool.edu.in."
        },
        {
            keywords: [
                "what information is available on the school website",
                "what can i find on your website",
                "where are school notices published"
            ],
            answer: "Please visit sboaschool.edu.in for the school's published information and announcements. If you cannot find something, the school office can guide you."
        },
        {
            keywords: [
                "how do i apply for admission",
                "how can my child get admission",
                "what is the admission process",
                "how do i enroll"
            ],
            answer: "For the current admission process, eligibility and application dates, please check sboaschool.edu.in or contact the school office."
        },
        {
            keywords: [
                "which classes are offered at the school",
                "what grades do you have",
                "which grades can study here",
                "what classes are available"
            ],
            answer: "Please check the school's official website or contact the school office for the current list of classes offered."
        },
        {
            keywords: [
                "which education board is the school affiliated with",
                "what board is the school",
                "which curriculum do you follow"
            ],
            answer: "For the school's current affiliation and curriculum details, please refer to its official website or ask the school office."
        },
        {
            keywords: [
                "what languages are taught at the school",
                "which languages can students learn",
                "what languages are offered"
            ],
            answer: "The current language options can vary by class. Please check the school's published curriculum or ask the school office for accurate details."
        },
        {
            keywords: [
                "what subjects do students study",
                "which subjects are taught",
                "what do students learn here"
            ],
            answer: "Subjects depend on the class and curriculum. Please refer to the school's academic information or contact the school office for the exact subject list."
        },
        {
            keywords: [
                "what are the school timings",
                "when does school start",
                "when does school finish",
                "what time do students arrive"
            ],
            answer: "For the latest school timings, please check the official school website or contact the school office. Timings may differ for different classes or activities."
        },
        {
            keywords: [
                "is the school open on weekends",
                "are classes held on saturday",
                "is school open on sunday"
            ],
            answer: "Weekend schedules can change depending on the academic calendar and events. Please confirm with the school office."
        },
        {
            keywords: [
                "when does the academic session begin",
                "when does the new session start",
                "what is the academic session start date"
            ],
            answer: "Please check the latest academic calendar on the school website or contact the school office for the current session dates."
        },
        {
            keywords: [
                "where can i find the school calendar",
                "show me the school calendar",
                "where are holidays listed"
            ],
            answer: "Please check sboaschool.edu.in or contact the school office for the latest academic calendar and holiday information."
        },
        {
            keywords: [
                "does the school organise sports activities",
                "what sports are available",
                "do students play sports",
                "which games can students participate in"
            ],
            answer: "For details about the sports offered and the current activity schedule, please contact the school or check its official announcements."
        },
        {
            keywords: [
                "does the school have extracurricular activities",
                "what activities happen beyond classes",
                "are there clubs in school"
            ],
            answer: "Please contact the school office or refer to official school announcements for the current clubs and extracurricular activities."
        },
        {
            keywords: [
                "does the school organise cultural programmes",
                "are cultural events organised",
                "do students perform on stage"
            ],
            answer: "Please check the school's official announcements for information about cultural programmes, celebrations and performances."
        },
        {
            keywords: [
                "how can parents receive school announcements",
                "where are school announcements shared",
                "how do parents get updates"
            ],
            answer: "Please use the official communication channels shared by the school. The school office can confirm the currently active channels."
        },
        {
            keywords: [
                "where can i find information about school fees",
                "what are the school fees",
                "how can i pay the fees",
                "where is the fee structure"
            ],
            answer: "For the latest fee structure and payment instructions, please contact the school office. Please rely on official school information for fee details."
        },
        {
            keywords: [
                "does the school provide transportation",
                "is school bus facility available",
                "are buses provided",
                "what are the bus routes"
            ],
            answer: "For route availability, timings and transport fees, please contact the school office. These details should be confirmed directly with the school."
        },
        {
            keywords: [
                "does the school have a library",
                "can students use a library",
                "tell me about the library"
            ],
            answer: "For details about the school's library facilities and access rules, please check with the school office or a staff member."
        },
        {
            keywords: [
                "what laboratory facilities are available",
                "which labs does the school have",
                "are science labs available"
            ],
            answer: "Please ask a school staff member for the current list of laboratories and facilities available to students."
        },
        {
            keywords: [
                "does the school have computer facilities",
                "is there a computer lab",
                "can students use computers"
            ],
            answer: "For details about the school's computer labs, devices and student access, please ask the Computer Science Department or school office."
        },
        {
            keywords: [
                "where can visitors ask for help on campus",
                "who can guide visitors",
                "where is the help desk",
                "i need assistance"
            ],
            answer: "Please approach a teacher, staff member or the designated help desk for assistance while on campus."
        },
        {
            keywords: [
                "where are the washrooms for visitors",
                "where is the restroom",
                "where can i find a washroom"
            ],
            answer: "Please ask a school staff member or event volunteer to guide you to the nearest visitor washroom."
        },
        {
            keywords: [
                "is drinking water available for visitors",
                "where can i get drinking water",
                "is there a water station"
            ],
            answer: "Please ask an event volunteer or school staff member where drinking water is available for visitors."
        },
        {
            keywords: [
                "where can visitors park",
                "is parking available",
                "where should i park my vehicle"
            ],
            answer: "Please follow the parking instructions given by the school or event volunteers. Do not park in restricted areas or block entrances."
        },
        {
            keywords: [
                "is visitor registration required",
                "do visitors need to register",
                "how do i register for entry"
            ],
            answer: "Please follow the entry and registration instructions displayed at the venue or provided by school staff."
        },
        {
            keywords: [
                "can parents and family members visit the exhibition",
                "can parents attend firgun",
                "is the exhibition open to families"
            ],
            answer: "Please follow the visitor entry guidelines announced by the school for FIRGUN 2.0. School staff can confirm who may attend."
        },
        {
            keywords: [
                "is photography allowed at the exhibition",
                "can i take photos",
                "is photography permitted"
            ],
            answer: "Please follow the school's photography and privacy rules. Ask an event volunteer before taking photographs, especially of students."
        },
        {
            keywords: [
                "is food available at the exhibition",
                "will refreshments be available",
                "can visitors buy food"
            ],
            answer: "Please ask an event volunteer or check the venue notices for information about food and refreshments."
        },
        {
            keywords: [
                "how long should i plan to visit the exhibition",
                "how much time do i need",
                "how long is firgun open"
            ],
            answer: "FIRGUN 2.0 is scheduled from 9 AM to 4 PM. You can plan your visit within those published exhibition hours."
        },
        {
            keywords: [
                "what does firgun mean",
                "what is the meaning of firgun",
                "why is it called firgun"
            ],
            answer: "FIRGUN 2.0 is the name of our interdisciplinary school exhibition. For the organisers' explanation of the name, please ask the event team."
        },
        {
            keywords: [
                "why is the exhibition called firgun 2.0",
                "why firgun 2.0",
                "why is it named firgun"
            ],
            answer: "FIRGUN 2.0 is the title of this edition of our school exhibition. For the story behind the name and edition, please ask the organisers."
        },
        {
            keywords: [
                "what is the main idea behind the exhibition theme",
                "explain the exhibition theme",
                "what does the theme mean"
            ],
            answer: "The theme, The Architecture of Human Possibilities, invites visitors to explore how ideas, creativity and learning can shape what people are able to do."
        },
        {
            keywords: [
                "what is the computer science department showcasing",
                "what are the cs projects about",
                "what is being shown by computer science"
            ],
            answer: "The Computer Science Department presents projects inspired by the five human senses: hearing, taste, smell, sight and touch."
        },
        {
            keywords: [
                "how many projects are in the computer science display",
                "how many cs projects are there",
                "how many models are displayed"
            ],
            answer: "The Computer Science display features five projects, each representing one of the five human senses."
        },
        {
            keywords: [
                "what are the five computer science project names",
                "name all five projects",
                "what are the project titles"
            ],
            answer: "The five projects are The Listening Lotus, The Hungry Pitcher, The Smelling Butterfly, Medusa's Gaze and Touch Me Not."
        },
        {
            keywords: [
                "which project represents hearing",
                "which is the hearing project",
                "tell me about the listening lotus"
            ],
            answer: "The Listening Lotus represents hearing. It uses a sound sensor to detect sound and a servo motor to move the lotus model."
        },
        {
            keywords: [
                "how does the listening lotus work",
                "how does the lotus detect sound",
                "what happens when the lotus hears sound"
            ],
            answer: "The Listening Lotus uses a sound sensor connected to an Arduino. When sound crosses a set threshold, a servo motor opens the lotus; after a period of quiet, it closes."
        },
        {
            keywords: [
                "which project represents taste",
                "which project is about taste",
                "tell me about the hungry pitcher"
            ],
            answer: "The Hungry Pitcher represents taste. It uses a pH sensor to demonstrate how acidity and alkalinity can be measured."
        },
        {
            keywords: [
                "does the hungry pitcher actually taste food",
                "can the pitcher taste things",
                "does it identify sweet or sour food"
            ],
            answer: "No. The Hungry Pitcher does not identify flavours. Its pH sensor measures acidity or alkalinity as a science-based representation of the taste sense."
        },
        {
            keywords: [
                "which project represents smell",
                "which project is about smell",
                "tell me about the smelling butterfly"
            ],
            answer: "The Smelling Butterfly represents smell. It uses an MQ-2 gas sensor to detect certain gases or smoke and trigger a response."
        },
        {
            keywords: [
                "can the smelling butterfly detect every dangerous gas",
                "does it detect all gases",
                "can it detect any poisonous gas"
            ],
            answer: "No. The MQ-2 sensor responds to certain gases and smoke; it cannot identify every hazardous substance and is not a substitute for a certified safety detector."
        },
        {
            keywords: [
                "which project represents sight",
                "which project is about vision",
                "tell me about medusas gaze"
            ],
            answer: "Medusa's Gaze represents sight. It uses a camera and image-processing logic to detect movement in the camera view."
        },
        {
            keywords: [
                "does medusas gaze recognise people or objects",
                "does it recognise faces",
                "can it identify objects"
            ],
            answer: "No. The current demonstration focuses on detecting movement between camera frames. It is not an AI system for identifying people or objects."
        },
        {
            keywords: [
                "which project represents touch",
                "which project is about touch",
                "tell me about touch me not"
            ],
            answer: "Touch Me Not represents touch. It is inspired by the Mimosa pudica plant, whose leaves fold in response to touch."
        },
        {
            keywords: [
                "why is touch me not inspired by a plant",
                "what is mimosa pudica",
                "why did you choose this plant"
            ],
            answer: "Mimosa pudica is known for folding its leaves when touched. The project uses this natural response as inspiration for an interactive digital model."
        },
        {
            keywords: [
                "are the computer science projects interactive",
                "can visitors try the projects",
                "can i interact with the models"
            ],
            answer: "The displays include interactive demonstrations. Please ask the project team at each exhibit how you can try its model safely."
        },
        {
            keywords: [
                "who can explain the computer science projects",
                "who made these projects",
                "can a student explain the models"
            ],
            answer: "The student team members presenting each project can explain how it works. You can ask the volunteers at the Computer Science display for help."
        },
        {
            keywords: [
                "what should i do if i have more questions",
                "who should i ask for more information",
                "where can i get more details"
            ],
            answer: "You can ask a student presenter, teacher or event volunteer. For official school information, please contact the school office or visit sboaschool.edu.in."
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
