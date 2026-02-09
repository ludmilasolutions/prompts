// App State
const state = {
    problem: '',
    helpType: 'corregir',
    files: []
};

// DOM Elements
const problemTextarea = document.getElementById('problem');
const helpTypeSelect = document.getElementById('help-type');
const filesContainer = document.getElementById('files-container');
const emptyFilesState = document.getElementById('empty-files-state');
const promptOutput = document.getElementById('prompt-output');
const addFileBtn = document.getElementById('add-file-btn');
const generateBtn = document.getElementById('generate-btn');
const copyBtn = document.getElementById('copy-btn');
const clearBtn = document.getElementById('clear-btn');
const problemCharCount = document.getElementById('problem-char-count');
const fileTemplate = document.getElementById('file-template');

// App Constants
const STORAGE_KEY = 'promptBuilderState';
const HELP_TYPES = {
    corregir: 'Corregir error',
    optimizar: 'Optimizar código',
    refactorizar: 'Refactorizar',
    explicar: 'Explicar funcionamiento',
    revisar: 'Revisar seguridad'
};

// Initialize the app
function initApp() {
    loadState();
    setupEventListeners();
    updateUI();
    updatePrompt();
}

// Load state from localStorage
function loadState() {
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState) {
        try {
            const parsedState = JSON.parse(savedState);
            state.problem = parsedState.problem || '';
            state.helpType = parsedState.helpType || 'corregir';
            state.files = parsedState.files || [];
        } catch (e) {
            console.error('Error loading state from localStorage:', e);
            // Reset to default state if there's an error
            resetState();
        }
    }
}

// Save state to localStorage
function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error('Error saving state to localStorage:', e);
    }
}

// Reset state to default
function resetState() {
    state.problem = '';
    state.helpType = 'corregir';
    state.files = [];
}

// Setup event listeners
function setupEventListeners() {
    // Problem textarea
    problemTextarea.addEventListener('input', function() {
        state.problem = this.value;
        updateCharCount(problemCharCount, this.value.length);
        saveState();
        updatePrompt();
    });

    // Help type select
    helpTypeSelect.addEventListener('change', function() {
        state.helpType = this.value;
        saveState();
        updatePrompt();
    });

    // Add file button
    addFileBtn.addEventListener('click', addNewFile);

    // Generate prompt button
    generateBtn.addEventListener('click', updatePrompt);

    // Copy button
    copyBtn.addEventListener('click', copyPromptToClipboard);

    // Clear button
    clearBtn.addEventListener('click', clearAll);
}

// Update character count display
function updateCharCount(element, count) {
    element.textContent = `${count} caracteres`;
}

// Add a new file to the state and UI
function addNewFile() {
    const newFile = {
        id: Date.now().toString(),
        name: '',
        content: ''
    };
    
    state.files.push(newFile);
    saveState();
    renderFiles();
    updateEmptyState();
    updatePrompt();
    
    // Focus on the new file's name input
    setTimeout(() => {
        const lastFile = filesContainer.lastElementChild;
        if (lastFile) {
            const nameInput = lastFile.querySelector('.file-name');
            if (nameInput) nameInput.focus();
        }
    }, 10);
}

// Remove a file by ID
function removeFile(id) {
    const fileIndex = state.files.findIndex(file => file.id === id);
    if (fileIndex > -1) {
        state.files.splice(fileIndex, 1);
        saveState();
        renderFiles();
        updateEmptyState();
        updatePrompt();
    }
}

// Render all files in the UI
function renderFiles() {
    // Clear the container
    filesContainer.innerHTML = '';
    
    // Render each file
    state.files.forEach(file => {
        const fileElement = createFileElement(file);
        filesContainer.appendChild(fileElement);
    });
}

// Create a file element from template
function createFileElement(file) {
    const templateClone = fileTemplate.content.cloneNode(true);
    const fileElement = templateClone.querySelector('.file-item');
    
    // Set file ID as data attribute
    fileElement.dataset.fileId = file.id;
    
    // Get elements
    const fileNameInput = fileElement.querySelector('.file-name');
    const fileContentTextarea = fileElement.querySelector('.file-content');
    const deleteBtn = fileElement.querySelector('.delete-file-btn');
    const charCount = fileElement.querySelector('.char-count');
    
    // Set initial values
    fileNameInput.value = file.name;
    fileContentTextarea.value = file.content;
    updateCharCount(charCount, file.content.length);
    
    // Add event listeners
    fileNameInput.addEventListener('input', function() {
        file.name = this.value.trim();
        saveState();
        updatePrompt();
    });
    
    fileContentTextarea.addEventListener('input', function() {
        file.content = this.value;
        updateCharCount(charCount, this.value.length);
        saveState();
        updatePrompt();
    });
    
    deleteBtn.addEventListener('click', function() {
        removeFile(file.id);
    });
    
    return fileElement;
}

// Update empty state visibility
function updateEmptyState() {
    if (state.files.length === 0) {
        emptyFilesState.style.display = 'block';
        filesContainer.style.display = 'none';
    } else {
        emptyFilesState.style.display = 'none';
        filesContainer.style.display = 'block';
    }
}

// Update the prompt output
function updatePrompt() {
    // Update UI with current state
    problemTextarea.value = state.problem;
    helpTypeSelect.value = state.helpType;
    updateCharCount(problemCharCount, state.problem.length);
    
    // Build the prompt
    let prompt = `CONTEXTO
Esta es una aplicación para generar prompts para IAs que asisten en tareas de programación.

PROBLEMA A RESOLVER
${state.problem || '[Describe tu problema aquí]'}

ARCHIVOS RELACIONADOS\n`;

    // Add files section
    if (state.files.length > 0) {
        state.files.forEach(file => {
            const fileName = file.name || 'sin_nombre.txt';
            const fileContent = file.content || '[Código no proporcionado]';
            prompt += `\n--- ${fileName} ---\n${fileContent}\n`;
        });
    } else {
        prompt += '\n[No se han agregado archivos]\n';
    }

    prompt += `\nREQUERIMIENTOS
- No inventar código inexistente
- Respetar la estructura actual
- Explicar los cambios realizados
- Tipo de ayuda solicitada: ${HELP_TYPES[state.helpType]}`;

    // Update the prompt output
    promptOutput.textContent = prompt;
}

// Copy prompt to clipboard
function copyPromptToClipboard() {
    const promptText = promptOutput.textContent;
    
    navigator.clipboard.writeText(promptText)
        .then(() => {
            // Show notification
            showCopyNotification();
        })
        .catch(err => {
            console.error('Error copying to clipboard:', err);
            // Fallback method for older browsers
            copyWithFallback(promptText);
        });
}

// Show copy notification
function showCopyNotification() {
    // Remove existing notification
    const existingNotification = document.querySelector('.copy-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = 'copy-notification';
    notification.textContent = 'Prompt copiado al portapapeles ✓';
    
    document.body.appendChild(notification);
    
    // Remove notification after animation
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Fallback copy method for older browsers
function copyWithFallback(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    
    try {
        document.execCommand('copy');
        showCopyNotification();
    } catch (err) {
        console.error('Fallback copy failed:', err);
        alert('No se pudo copiar al portapapeles. Por favor, copia manualmente.');
    }
    
    document.body.removeChild(textarea);
}

// Clear all data
function clearAll() {
    if (confirm('¿Estás seguro de que quieres borrar todo el contenido? Esto no se puede deshacer.')) {
        resetState();
        saveState();
        renderFiles();
        updateEmptyState();
        updatePrompt();
    }
}

// Update UI based on state
function updateUI() {
    problemTextarea.value = state.problem;
    helpTypeSelect.value = state.helpType;
    updateCharCount(problemCharCount, state.problem.length);
    renderFiles();
    updateEmptyState();
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);
