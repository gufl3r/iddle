const LANG_CONFIG = [
    { code: "PTBR", flag: "🇧🇷" },
    { code: "ENUS", flag: "🇺🇸" },
    { code: "ESES", flag: "🇪🇸" },
    { code: "FRFR", flag: "🇫🇷" },
    { code: "PLPL", flag: "🇵🇱" },
    { code: "DEDE", flag: "🇩🇪" },
    { code: "RURU", flag: "🇷🇺" },
    { code: "JPJP", flag: "🇯🇵" },
    { code: "CNCN", flag: "🇨🇳" }
];

let currentLangIndex = 0;

// Tente carregar do localStorage ou use PTBR
let savedLangCode = localStorage.getItem("IDDLE_lang_code");

if(savedLangCode) {
    const foundIndex = LANG_CONFIG.findIndex(l => l.code === savedLangCode);
    if(foundIndex !== -1) currentLangIndex = foundIndex;
}

let LANGUAGE = LANG_CONFIG[currentLangIndex].code; 
let CURRENT_FLAG = LANG_CONFIG[currentLangIndex].flag;

// Variável vazia, será preenchida pelo fetch
let TRANSLATIONS = {};

function getClueText(clueKey) {
    let text = todayCuber[LANGUAGE + clueKey];
    if (!text || text.trim() === "") {
        text = todayCuber["ENUS" + clueKey];
    }
    return text || "...";
}

// Inicializa o dropdown
function initLanguageDropdown() {
    const list = document.getElementById("lang-list");
    list.innerHTML = "";
    
    LANG_CONFIG.forEach((lang, index) => {
        const item = document.createElement("div");
        item.className = "lang-item";
        item.innerText = lang.flag;
        item.onclick = () => {
            changeLanguage(index);
        };
        list.appendChild(item);
    });
}

function changeLanguage(index) {
    currentLangIndex = index;
    LANGUAGE = LANG_CONFIG[currentLangIndex].code;
    CURRENT_FLAG = LANG_CONFIG[currentLangIndex].flag;
    localStorage.setItem("IDDLE_lang_code", LANGUAGE);
    updateUIText();
    // Feedback visual (remove foco)
    document.getElementById("lang-main-btn").blur();
}

function updateUIText() {
    // Se as traduções não carregaram ainda, não faz nada
    if (!TRANSLATIONS[LANGUAGE]) return;

    const t = TRANSLATIONS[LANGUAGE];
    
    // Atualiza botão principal
    document.getElementById("lang-main-btn").innerText = CURRENT_FLAG;
    
    // Fontes para CJK
    if (LANGUAGE === "JPJP" || LANGUAGE === "CNCN") {
        document.body.style.fontFamily = "'Noto Sans JP', 'Noto Sans SC', sans-serif";
    } else {
        document.body.style.fontFamily = "'Poppins', sans-serif";
    }

    document.getElementById("t-howtoplay").innerText = t.howtoplay;
    document.getElementById("t-guess-desc").innerHTML = t.guess_desc;
    document.getElementById("t-id-expl").innerHTML = t.id_expl;
    document.getElementById("t-examples").innerText = t.examples;
    document.getElementById("t-pos-correct").innerText = t.pos_correct;
    document.getElementById("t-pos-present").innerText = t.pos_present;
    document.getElementById("t-pos-absent").innerText = t.pos_absent;
    document.getElementById("t-win").innerText = t.win;
    document.getElementById("t-next").innerText = t.next;
    document.getElementById("share-btn").innerText = t.share_btn;

    if (todayCuber && todayCuber.ID) {
        const titleBoxes = document.querySelectorAll(".title-box");
        if (titleBoxes.length > 0) titleBoxes[0].textContent = getClueText("CLUE1");
        if (titleBoxes.length > 1) titleBoxes[1].textContent = getClueText("CLUE2");
    }
}

let editingLetterIndex = 0;
let forceAllow = true;
let todayCuber = {};
let finished = false;
let attempts = {};
let todayDate = "";

// A inicialização agora acontece dentro da função assíncrona principal
(async () => {
    try {
        const transResponse = await fetch("translation.json");
        TRANSLATIONS = await transResponse.json();
        
        initLanguageDropdown();
        updateUIText();

    } catch (error) {
        console.error("Erro ao carregar translations.json", error);
    }

    const cubers_db = await fetch("cubers_to_guess.txt").then(r => r.text());
    const data = await fetch("https://worldtimeapi.org/api/timezone/America/Sao_Paulo").then(r => r.json());
    
    const serverNow = new Date(data.datetime);
    const serverMidnight = new Date(serverNow);
    serverMidnight.setHours(24, 0, 0, 0); 

    const msUntilMidnight = serverMidnight.getTime() - serverNow.getTime();
    const targetTimestamp = Date.now() + msUntilMidnight;

    function updateTimer() {
        const now = Date.now();
        const distance = targetTimestamp - now;

        if (distance < 0) {
            document.getElementById("countdown").innerText = "00:00:00";
            return;
        }

        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        document.getElementById("countdown").innerText = 
            `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    setInterval(updateTimer, 1000);
    updateTimer();

    const iso = data.datetime;
    const date = new Date(iso);
    const day   = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year  = date.getFullYear();
    todayDate = `${day}/${month}/${year}`;

    const cubers = cubers_db
    .split("CUBEREND")
    .map(o => o.replace("CUBERSTART", "").trim())
    .filter(o => o !== "")

    for (let i = 0; i < cubers.length; i++) {
        if (cubers[i].includes(todayDate)) {
            todayCuber = rawToObject(cubers[i])
            break
        }
    }
    
    // Garante que a dica seja atualizada assim que o cuber for carregado
    updateUIText(); 

    let attemptsRaw = localStorage.getItem("attempts");
    if (attemptsRaw) {
        attempts = JSON.parse(attemptsRaw);
    }

    if (attempts[todayDate]) {
        restoreState(attempts[todayDate]);
    } else {
        attempts[todayDate] = [];
    }
})();


const helpModal = document.getElementById("help-modal");
const successModal = document.getElementById("success-modal");

const helpBtn = document.getElementById("help-btn");
const closeHelpBtn = document.getElementById("close-help-btn");
const closeSuccessBtn = document.getElementById("close-success-btn");
const shareBtn = document.getElementById("share-btn");

helpBtn.onclick = () => helpModal.style.display = "flex";
closeHelpBtn.onclick = () => helpModal.style.display = "none";
closeSuccessBtn.onclick = () => successModal.style.display = "none";
window.onclick = function(event) {
    if (event.target == helpModal) helpModal.style.display = "none";
    if (event.target == successModal) successModal.style.display = "none";
}

shareBtn.onclick = () => {
    const t = TRANSLATIONS[LANGUAGE];
    
    const startDate = new Date("2026-01-01T00:00:00");
    const parts = todayDate.split("/");
    const currentDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
    const diffTime = Math.abs(currentDate - startDate);
    const dayDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; 

    const attemptsUsed = Math.ceil(editingLetterIndex / 10);

    let emojiGrid = "";
    const letterDivs = document.querySelectorAll(".letters > div");
    
    for (let i = 0; i < editingLetterIndex; i++) {
        if (i > 0 && i % 10 === 0) {
            emojiGrid += "\n";
        }
        const bgColor = letterDivs[i].style.backgroundColor;
        if (bgColor === "green") {
            emojiGrid += "🟩";
        } else if (bgColor === "gold") {
            emojiGrid += "🟨";
        } else {
            emojiGrid += "⬛";
        }
    }

    const shareText = `IDDLE® ${todayDate}\n` +
                        `${t.solved_label} ${attemptsUsed}/7!\n` +
                        emojiGrid + "\n" + 
                        window.location.href;

    navigator.clipboard.writeText(shareText).then(() => {
        showNotification(t.share_copy, "info");
    }).catch(err => {
        const textArea = document.createElement("textarea");
        textArea.value = shareText;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("Copy");
        textArea.remove();
        showNotification(t.share_copy, "info");
    });
};

function showNotification(message, type = "error") {
    const container = document.getElementById("notification-area");
    const toast = document.createElement("div");
    toast.className = `notification-toast ${type}`;
    toast.innerHTML = message.replace(/\n/g, "<br>");
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = "fadeOut 0.5s ease-out forwards";
        toast.addEventListener("animationend", () => { toast.remove(); });
    }, 4000);
}

function rawToObject(raw) {
    const obj = {};
    const lines = raw.split("\n");
    for (let line of lines) {
        line = line.trim();
        if (line === "") continue;
        if (line.endsWith(";")) line = line.slice(0, -1);
        const parts = line.split(":");
        if (parts.length < 2) continue;
        const key = parts[0].trim();
        const value = parts.slice(1).join(":").trim();
        obj[key] = value;
    }
    return obj;
}

function restoreState(events) {
    for (let i = 0; i < events.length; i++) {
        const e = new KeyboardEvent("keydown", {
            key: events[i].key,
            bubbles: true
        });
        document.dispatchEvent(e);
    }
}
function saveKeyEvent(event) {
    attempts[todayDate].push(event);
    localStorage.setItem("attempts", JSON.stringify(attempts));
}
function deleteLastEvent(event) {
    attempts[todayDate].pop();
    localStorage.setItem("attempts", JSON.stringify(attempts));
}

function applyResult(line_elements) {
    let greenAmount = 0;
    let todayIdCopy = todayCuber.ID;

    for (let i = 0; i < line_elements.length; i++) {
        const el = line_elements[i].element;
        const letter = line_elements[i].letter;

        el.style.backgroundColor = "gray";

        if (todayIdCopy.includes(letter)) {
            el.style.backgroundColor = "gold";
            todayIdCopy = todayIdCopy.replace(letter, "");
        }

        if (letter === todayCuber.ID[i]) {
            el.style.backgroundColor = "green";
            greenAmount++;
        }
    }

    if (greenAmount === line_elements.length) {
        const t = TRANSLATIONS[LANGUAGE];
        const finishMsg = todayCuber[LANGUAGE + "ONFINISH"] || todayCuber["ENUSONFINISH"] || "GG!"; 
        
        const msg = (greenAmount === 10 ? t.msg_correct + "<br>" : "") + finishMsg;
        
        document.getElementById("success-message").innerHTML = msg;
        successModal.style.display = "flex";
        finished = true;
    }

    if (editingLetterIndex === 80) {
        finished = true;
    }

    if (editingLetterIndex === 50) {
        const title = document.querySelector(".title-box");
        const titleClone = title.cloneNode(true);
        title.after(titleClone);
        titleClone.innerHTML = getClueText("CLUE2");
    }
}


document.addEventListener("keydown", (event) => {
    if(helpModal.style.display === "flex" || successModal.style.display === "flex") return;
    const eventMin = {key: event.key}

    if (finished) return;
    
    const key = event.key
    const starting_next_line = editingLetterIndex % 10 === 0

    if (key === "Backspace" && !forceAllow) {
        deleteLastEvent()
        editingLetterIndex--;
        let lettersContainer = document.querySelector(".letters");
        let currentLetterElement = lettersContainer.querySelector("div");
        for (let i = 0; i < editingLetterIndex; i++) {
            currentLetterElement = currentLetterElement.nextElementSibling;
        }
        currentLetterElement.innerHTML = "";
        if (editingLetterIndex % 10 === 0) forceAllow = true;
    }

    if (key.length === 1 && key.match(/[a-z0-9]/i) && (!starting_next_line || forceAllow)) {
        if (event.isTrusted) saveKeyEvent(eventMin);
        let lettersContainer = document.querySelector(".letters");
        let currentLetterElement = lettersContainer.querySelector("div");
        for (let i = 0; i < editingLetterIndex; i++) {
            currentLetterElement = currentLetterElement.nextElementSibling;
        }
        currentLetterElement.innerHTML = key.toUpperCase()
        forceAllow = false
        editingLetterIndex++;
    }
    
    if (key === "Enter" && starting_next_line && !forceAllow) {

        const isReplay = !event.isTrusted;
        let line_elements = [];
        let lettersContainer = document.querySelector(".letters");
        let currentLetterElement = lettersContainer.querySelector("div");
        for (let i = 0; i < editingLetterIndex; i++) {
            if (i >= editingLetterIndex - 10 && i < editingLetterIndex) {
                line_elements.push({
                    letter: currentLetterElement.innerHTML,
                    element: currentLetterElement
                });
            }
            currentLetterElement = currentLetterElement.nextElementSibling;
        }

        const attemptId = line_elements.map(e => e.letter).join("");
        
        if (isReplay) {
            applyResult(line_elements);
            forceAllow = true;
            return;
        }

        fetch("https://corsproxy.io/?url=https://www.worldcubeassociation.org/persons/" + attemptId)
        .then(response => {
            const t = TRANSLATIONS[LANGUAGE];

            if (response.status === 404) {
                showNotification(t.error_wca, "error");
                return;
            }

            if (!response.ok) {
                showNotification(t.error_unexpected + response.status, "error");
                return;
            }

            saveKeyEvent(eventMin);
            applyResult(line_elements);
            forceAllow = true;
        });
    }
})