// 1. Definições de Elementos
const line = document.getElementById('timelineLine');
const modal = document.getElementById('eventModal');
const overlay = document.getElementById('overlay');

let events = JSON.parse(localStorage.getItem('myTimeline')) || [
    { id: '1', title: 'Início', date: 'Ano 0', x: 10, description: "", characterIds: [], media: [] },
    { id: '2', title: 'Clímax', date: 'Ano 25', x: 80, description: "", characterIds: [], media: [] }
];

let characters = JSON.parse(localStorage.getItem('myCharacters')) || [];
let currentEditId = null;
let currentEventMedia = [];
let currentEventChars = [];

// --- RENDERIZAÇÃO DA TIMELINE ---
function render() {
    line.innerHTML = '';
    events.forEach(ev => {
        const node = document.createElement('div');
        node.className = 'event-node';
        node.style.left = `${ev.x}%`;
        node.dataset.id = ev.id;
        node.innerHTML = `
            <div class="event-info event-title">${ev.title}</div>
            <div class="event-info event-date">${ev.date}</div>
        `;
        node.addEventListener('click', () => {
            if (node.dataset.dragged === "true") return;
            openModal(ev.id);
        });
        initDrag(node, ev);
        line.appendChild(node);
    });
}

function initDrag(node, eventObj) {
    let isDragging = false;
    node.addEventListener('mousedown', () => {
        isDragging = true;
        node.classList.add('active-drag');
        node.dataset.dragged = "false"; 
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        node.dataset.dragged = "true";
        const rect = line.getBoundingClientRect();
        let posX = ((e.clientX - rect.left) / rect.width) * 100;
        posX = Math.max(0, Math.min(100, posX));
        eventObj.x = posX; 
        node.style.left = `${posX}%`;
    });
    window.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            node.classList.remove('active-drag');
            saveToStorage();
        }
    });
}

// --- MODAL DE EVENTO ---
function openModal(id = null) {
    currentEditId = id;
    const charSelector = document.getElementById('charSelector');
    if (charSelector) charSelector.style.display = 'none';

    if (id) {
        const ev = events.find(e => e.id === id);
        document.getElementById('inputTitle').value = ev.title;
        document.getElementById('inputDate').value = ev.date;
        document.getElementById('inputDesc').value = ev.description || "";
        currentEventMedia = ev.media || [];
        currentEventChars = ev.characterIds || [];
        document.getElementById('btnDelete').style.display = 'block';
    } else {
        document.getElementById('inputTitle').value = '';
        document.getElementById('inputDate').value = '';
        document.getElementById('inputDesc').value = '';
        currentEventMedia = [];
        currentEventChars = [];
        document.getElementById('btnDelete').style.display = 'none';
    }
    renderEventMedias();
    renderRelatedChars();
    modal.style.display = 'block';
    overlay.style.display = 'block';
}

function saveEvent() {
    const title = document.getElementById('inputTitle').value;
    const date = document.getElementById('inputDate').value;
    if (!title) return alert("Título é obrigatório");
    if (!date) return alert("Data é obrigatória");

    if(!confirm("Deseja salvar as alterações neste evento?")) return;

    const eventData = {
        id: currentEditId || Date.now().toString(),
        title: title,
        date: date,
        description: document.getElementById('inputDesc').value,
        characterIds: currentEventChars,
        media: currentEventMedia,
        x: currentEditId ? events.find(e => e.id === currentEditId).x : 50
    };

    if (currentEditId) {
        const idx = events.findIndex(e => e.id === currentEditId);
        events[idx] = eventData;
    } else {
        events.push(eventData);
    }
    
    saveToStorage();
    render();
    closeModal();
}

function deleteEvent() {
    if(!confirm("Excluir este evento?")) return;
    events = events.filter(e => e.id !== currentEditId);
    saveToStorage();
    render();
    closeModal();
}

function closeModal() {
    modal.style.display = 'none';
    overlay.style.display = 'none';
}

// --- GESTÃO DE MÍDIA E PERSONAGENS NO EVENTO ---
function renderEventMedias() {
    const container = document.getElementById('eventMediaContainer');
    if (!container) return;
    const addBtn = container.querySelector('.add-media-btn');
    container.innerHTML = '';
    currentEventMedia.forEach((imgSrc, idx) => {
        const img = document.createElement('img');
        img.src = imgSrc;
        img.className = 'event-media-img';
        img.onclick = () => { if(confirm("Remover imagem?")) { currentEventMedia.splice(idx, 1); renderEventMedias(); }};
        container.appendChild(img);
    });
    if (addBtn) container.appendChild(addBtn);
}

function renderRelatedChars() {
    const container = document.getElementById('relatedCharsContainer');
    if (!container) return;
    container.innerHTML = '';
    currentEventChars.forEach(charId => {
        const char = characters.find(c => c.id == charId);
        if(char) {
            const div = document.createElement('div');
            div.className = 'char-related-item';
            div.innerHTML = `
                <img src="${char.image}" class="char-thumb" style="width:30px; height:30px;">
                <span style="font-size:0.8rem;">${char.name}</span>
                <button onclick="removeCharFromEvent(${char.id})" style="border:none; background:none; color:#ff4d4d; cursor:pointer;">✕</button>
            `;
            container.appendChild(div);
        }
    });
}

function toggleCharSelector() {
    const selector = document.getElementById('charSelector');
    if(selector.style.display === 'block') { selector.style.display = 'none'; return; }
    selector.innerHTML = '';
    characters.forEach(char => {
        if(!currentEventChars.includes(char.id)) {
            const item = document.createElement('div');
            item.className = 'char-selector-item';
            item.innerHTML = `<img src="${char.image}" style="width:20px;height:20px;border-radius:50%"> ${char.name}`;
            item.onclick = () => {
                currentEventChars.push(char.id);
                selector.style.display = 'none';
                renderRelatedChars();
            };
            selector.appendChild(item);
        }
    });
    selector.style.display = 'block';
}

function removeCharFromEvent(id) {
    currentEventChars = currentEventChars.filter(cid => cid != id);
    renderRelatedChars();
}

// Listener para imagens do evento
const eventFileInput = document.getElementById('eventFile');
if(eventFileInput) {
    eventFileInput.addEventListener('change', function(e) {
        const files = Array.from(e.target.files);
        files.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                currentEventMedia.push(event.target.result);
                renderEventMedias();
            };
            reader.readAsDataURL(file);
        });
    });
}

// --- PERSONAGENS GLOBAIS ---
let currentImageData = "";

function openCharList() {
    renderCharList();
    document.getElementById('charListModal').style.display = 'block';
    overlay.style.display = 'block';
}

function renderCharList() {
    const container = document.getElementById('charListContainer');
    container.innerHTML = '';
    if (characters.length === 0) {
        container.innerHTML = '<p style="opacity: 0.5;">Nenhum personagem.</p>';
        return;
    }
    characters.forEach(char => {
        const div = document.createElement('div');
        div.className = 'char-item';
        div.onclick = () => openAddCharModal(char.id);
        div.innerHTML = `<img src="${char.image}" class="char-thumb"><span>${char.name}</span>`;
        container.appendChild(div);
    });
}

let currentCharEditId = null;
function openAddCharModal(id = null) {
    currentCharEditId = id;
    const btnDelete = document.getElementById('btnDeleteChar');
    if (id) {
        const char = characters.find(c => c.id === id);
        document.getElementById('charName').value = char.name;
        document.getElementById('charAge').value = char.age;
        document.getElementById('charOrigin').value = char.origin;
        document.getElementById('charSkills').value = char.skills;
        document.getElementById('charDesc').value = char.desc;
        currentImageData = char.image;
        document.getElementById('imagePreview').src = char.image;
        document.getElementById('imagePreviewContainer').style.display = 'block';
        btnDelete.style.display = "block";
    } else {
        clearCharInputs();
        btnDelete.style.display = "none";
    }
    document.getElementById('addCharModal').style.display = 'block';
}

function saveCharacter() {
    const name = document.getElementById('charName').value;
    if (!name || !confirm("Salvar personagem?")) return;
    const charData = {
        id: currentCharEditId || Date.now(),
        image: currentImageData || 'https://via.placeholder.com/50',
        name: name,
        age: document.getElementById('charAge').value,
        origin: document.getElementById('charOrigin').value,
        skills: document.getElementById('charSkills').value,
        desc: document.getElementById('charDesc').value
    };
    if (currentCharEditId) {
        const idx = characters.findIndex(c => c.id === currentCharEditId);
        characters[idx] = charData;
    } else {
        characters.push(charData);
    }
    localStorage.setItem('myCharacters', JSON.stringify(characters));
    closeAddCharModal();
    renderCharList();
}

function deleteCharacter() {
    if (confirm("Excluir personagem?")) {
        characters = characters.filter(c => c.id !== currentCharEditId);
        localStorage.setItem('myCharacters', JSON.stringify(characters));
        closeAddCharModal();
        renderCharList();
    }
}

// --- UTILITÁRIOS ---
function saveToStorage() { localStorage.setItem('myTimeline', JSON.stringify(events)); }
function closeModal() { modal.style.display = 'none'; overlay.style.display = 'none'; }
function closeCharListModal() { document.getElementById('charListModal').style.display = 'none'; overlay.style.display = 'none'; }
function closeAddCharModal() { document.getElementById('addCharModal').style.display = 'none'; }
function closeAllModals() { closeModal(); closeCharListModal(); closeAddCharModal(); }

function clearCharInputs() {
    currentImageData = "";
    document.getElementById('imagePreviewContainer').style.display = 'none';
    document.getElementById('charName').value = '';
    document.getElementById('charAge').value = '';
    document.getElementById('charOrigin').value = '';
    document.getElementById('charSkills').value = '';
    document.getElementById('charDesc').value = '';
}

document.getElementById('charFile').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            currentImageData = event.target.result;
            document.getElementById('imagePreview').src = currentImageData;
            document.getElementById('imagePreviewContainer').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

function toggleTheme() {
    const body = document.body;
    body.setAttribute('data-theme', body.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
}

function clearTimeline() {
    if (confirm("Apagar tudo?")) { events = []; saveToStorage(); render(); }
}

/**
 * Ordena os eventos permitindo números negativos (ex: -10000)
 * para representar datas Antes de Cristo.
 */
function sortEvents() {
    if (events.length <= 1) return;

    const getNum = (s) => {
        // A nova RegEx /-?\d+/ busca um sinal de menos opcional seguido de dígitos
        const matches = s.match(/-?\d+/g);
        
        if (matches) {
            // Retorna o primeiro número completo encontrado na string (incluindo o sinal)
            return parseInt(matches[0], 10);
        }
        return 0;
    };

    // 1. Ordena numericamente (números negativos maiores ficam mais à esquerda)
    events.sort((a, b) => getNum(a.date) - getNum(b.date));

    // 2. Redistribui visualmente na linha
    const gap = 100 / (events.length + 1);
    events.forEach((ev, i) => {
        ev.x = gap * (i + 1);
    });

    saveToStorage();
    render();
}

// Inicialização
render();