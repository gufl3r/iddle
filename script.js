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
    document.getElementById("virtual-keyboard")
    .addEventListener("click", function (e) {
    var key = e.target.dataset.key;
    if (!key) return;

    var ev = new KeyboardEvent("keydown", { key: key, bubbles: true });

    document.dispatchEvent(ev);
    });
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
        } else if (bgColor === "goldenrod") {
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

async function restoreState(keys) {
    for (let i = 0; i < keys.length; i++) {
        await new Promise(r => setTimeout(r, 0));
        const e = new KeyboardEvent("keydown", {
            key: keys[i],
            bubbles: true
        });
        e.origin = "save";
        document.dispatchEvent(e);
    }
}
function addKeyEvent(event) {
    attempts[todayDate].push(event);
    localStorage.setItem("attempts", JSON.stringify(attempts));
}
function removeLastKeyEvent() {
    attempts[todayDate].pop();
    localStorage.setItem("attempts", JSON.stringify(attempts));
}

String.prototype.replaceAt = function(index, replacement) {
    return this.substring(0, index) + replacement + this.substring(index + replacement.length);
}

async function applyResult(lineElements) {
    let greenAmount = 0;
    let newLineElementsColors = [];
    let todayIdCopy = todayCuber.ID;

    for (let i = 0; i < lineElements.length; i++) {
        const letter = lineElements[i].letter;
        if (letter === todayCuber.ID[i]) {
            greenAmount++;
            newLineElementsColors[i] = "green";
            todayIdCopy = todayIdCopy.replaceAt(i, "-");
        } else {
            newLineElementsColors[i] = lineElements[i];
        }
    }

    for (let i = 0; i < newLineElementsColors.length; i++) {
        const letter = newLineElementsColors[i].letter;
        if (letter) {
            if (todayIdCopy.includes(letter)) {
                newLineElementsColors[i] = "goldenrod";
                todayIdCopy = todayIdCopy.replace(letter, "-");
            } else {
                newLineElementsColors[i] = "gray";
            }
        }
    }

    for (let i = 0; i < lineElements.length; i++) {
        await new Promise(r => setTimeout(r, 200));
        lineElements[i].element.style.backgroundColor = newLineElementsColors[i];
    }

    if (greenAmount === lineElements.length) {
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
        const clues = document.querySelectorAll(".title-box");
        if (clues.length === 1) {
            const title = clues[0];
            const titleClone = title.cloneNode(true);
            title.after(titleClone);
            titleClone.innerHTML = getClueText("CLUE2");
        }
    }
}


document.addEventListener("keydown", (event) => {
    if(helpModal.style.display === "flex" || successModal.style.display === "flex") return;

    if (finished) return;
    
    const key = event.key
    const starting_next_line = editingLetterIndex % 10 === 0

    if (key === "Backspace" && !forceAllow) {
        removeLastKeyEvent()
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
        if (event.origin !== "save") addKeyEvent(event.key);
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

        const isSave = event.origin === "save";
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

        const currentCuberId = line_elements.map(e => e.letter).join("");
        
        if (isSave) {
            applyResult(line_elements);
            forceAllow = true;
            return;
        }

        fetch("https://api.codetabs.com/v1/proxy?quest=https://www.worldcubeassociation.org/persons/" + currentCuberId)
        .then(r => r.text())
        .then(html => {
            const t = TRANSLATIONS[LANGUAGE];

            const titleMatch = html.match(/<title>(.*?)<\/title>/i);
            const title = titleMatch ? titleMatch[1].trim() : "";

            if (title === "World Cube Association") {
                showNotification(t.error_wca, "error");
                return;
            }

            addKeyEvent(event.key);
            applyResult(line_elements);
            forceAllow = true;
        })
        .catch(() => {
            const t = TRANSLATIONS[LANGUAGE];
            showNotification(t.error_unexpected, "error");
        });
    }
})