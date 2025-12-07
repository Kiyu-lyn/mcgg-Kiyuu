// Data awal
const defaultPlayers = ["Adalos", "Budi", "Caca", "Dedi", "Eka", "Fani", "Gani"];
const defaultMonsters = ["Monster A", "Monster B"];

// Konfigurasi default untuk reset
const defaultConfig = {
    stages: 3,
    currentRound: { stage: 1, round: 1 },
    opponents: [],
    matchHistory: [],
    playerCycle: [...defaultPlayers],
    monsterCycle: [...defaultMonsters],
    monsterCounter: 0,
    playerCounter: 0,
    deadPlayers: []
};

// Konfigurasi saat ini
let config = JSON.parse(JSON.stringify(defaultConfig));

// DOM Elements
const currentRoundEl = document.getElementById('currentRound');
const phaseTypeEl = document.getElementById('phaseType');
const nextOpponentEl = document.getElementById('nextOpponent');
const statusInfoEl = document.getElementById('statusInfo');
const matchHistoryEl = document.getElementById('matchHistory');
const nextRoundBtn = document.getElementById('nextRoundBtn');
const resetBtn = document.getElementById('resetBtn');
const saveBtn = document.getElementById('saveBtn');
const addStageBtn = document.getElementById('addStageBtn');
const removeStageBtn = document.getElementById('removeStageBtn');
const roundsGrid = document.getElementById('roundsGrid');
const applyCycleBtn = document.getElementById('applyCycleBtn');
const applyMonstersBtn = document.getElementById('applyMonstersBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const statusListEl = document.getElementById('statusList');

// Player cycle inputs
const playerCycleInputs = [
    document.getElementById('playerCycle1'),
    document.getElementById('playerCycle2'),
    document.getElementById('playerCycle3'),
    document.getElementById('playerCycle4'),
    document.getElementById('playerCycle5'),
    document.getElementById('playerCycle6'),
    document.getElementById('playerCycle7')
];

// Monster inputs
const monster1Input = document.getElementById('monster1');
const monster2Input = document.getElementById('monster2');

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    // Add color based on type
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    
    notification.style.borderLeftColor = colors[type] || colors.info;
    
    // Remove existing notifications
    document.querySelectorAll('.notification').forEach(n => {
        n.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => n.remove(), 300);
    });
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 2700);
}

// Show modal
function showModal(title, message, buttons) {
    const modalContainer = document.getElementById('modalContainer');
    
    // Remove existing modal
    const existingModal = modalContainer.querySelector('.modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">${message}</div>
            <div class="modal-footer">
                ${buttons.map(btn => 
                    `<button class="btn btn-${btn.type}" id="modalBtn-${btn.id}">${btn.text}</button>`
                ).join('')}
            </div>
        </div>
    `;
    
    modalContainer.appendChild(modal);
    
    // Add event listeners
    modal.querySelector('.modal-close').addEventListener('click', () => {
        modal.remove();
    });
    
    buttons.forEach(btn => {
        document.getElementById(`modalBtn-${btn.id}`).addEventListener('click', () => {
            btn.callback();
            modal.remove();
        });
    });
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    // Close on Escape key
    const handleEscape = (e) => {
        if (e.key === 'Escape') {
            modal.remove();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);
    
    return modal;
}

// Show confirm modal
function showConfirmModal(message, onConfirm, onCancel = () => {}) {
    return showModal('Konfirmasi', message, [
        {
            id: 'cancel',
            type: 'secondary',
            text: 'Batal',
            callback: onCancel
        },
        {
            id: 'confirm',
            type: 'danger',
            text: 'Ya, Reset',
            callback: onConfirm
        }
    ]);
}

// Inisialisasi aplikasi
function init() {
    loadConfig();
    updatePlayerCycleInputs();
    updateMonsterInputs();
    generateRoundsGrid();
    updateDisplay();
    showNotification('Aplikasi Magic Chess Opponent Setup siap digunakan!', 'success');
}

// Update player cycle inputs dari config
function updatePlayerCycleInputs() {
    for (let i = 0; i < 7; i++) {
        if (playerCycleInputs[i] && config.playerCycle[i]) {
            playerCycleInputs[i].value = config.playerCycle[i];
        }
    }
}

// Update monster inputs dari config
function updateMonsterInputs() {
    if (config.monsterCycle[0]) monster1Input.value = config.monsterCycle[0];
    if (config.monsterCycle[1]) monster2Input.value = config.monsterCycle[1];
}

// Cek apakah player masih hidup
function isPlayerAlive(playerName) {
    return !config.deadPlayers.includes(playerName);
}

// Dapatkan player hidup berikutnya dalam siklus
function getNextAlivePlayer(startIndex) {
    for (let i = 0; i < config.playerCycle.length; i++) {
        const index = (startIndex + i) % config.playerCycle.length;
        const player = config.playerCycle[index];
        if (isPlayerAlive(player)) {
            return { player, index: (index + 1) % config.playerCycle.length };
        }
    }
    return { player: null, index: startIndex };
}

// Generate grid untuk semua babak
function generateRoundsGrid() {
    roundsGrid.innerHTML = '';
    config.opponents = [];
    
    // Reset counters
    config.monsterCounter = 0;
    let playerCounter = 0;
    
    for (let stage = 1; stage <= config.stages; stage++) {
        const roundsInStage = (stage === 1) ? 4 : 6;
        
        for (let round = 1; round <= roundsInStage; round++) {
            const isMonsterRound = (stage === 1 && round === 1) || (stage > 1 && round === 3);
            
            let opponent = '';
            let phase = isMonsterRound ? 'Monster' : 'Player';
            let isDead = false;
            
            if (isMonsterRound) {
                // Monster round: gunakan monster cycle
                if (stage === 1 && round === 1) {
                    // Babak 1.1 selalu monster pertama
                    opponent = config.monsterCycle[0];
                } else {
                    // Untuk monster lainnya (2.3, 3.3, dst), gunakan monster kedua
                    opponent = config.monsterCycle[1];
                }
                config.monsterCounter++;
            } else {
                // Player round: cari player hidup berikutnya
                const result = getNextAlivePlayer(playerCounter);
                opponent = result.player || '(Tidak ada player hidup)';
                playerCounter = result.index;
                isDead = !isPlayerAlive(opponent);
            }
            
            // Simpan ke config
            config.opponents.push({
                stage,
                round,
                opponent: opponent,
                phase: phase,
                isDead: isDead
            });
            
            // Buat card untuk round ini
            const roundCard = document.createElement('div');
            roundCard.className = `round-card ${isMonsterRound ? 'monster' : ''} ${isDead ? 'dead-player' : ''}`;
            
            roundCard.innerHTML = `
                <div class="round-header">
                    <div class="round-title">${stage}.${round}</div>
                    <div class="round-phase ${isMonsterRound ? 'phase-monster' : isDead ? 'phase-dead' : ''}">
                        ${phase}${isDead ? ' (Mati)' : ''}
                    </div>
                </div>
                <input type="text" class="opponent-input" 
                       data-stage="${stage}" 
                       data-round="${round}"
                       value="${opponent}"
                       placeholder="Nama lawan..."
                       title="Babak ${stage}.${round} - ${phase}${isDead ? ' (Player sudah mati)' : ''}"
                       ${isDead ? 'disabled' : ''}>
            `;
            
            roundsGrid.appendChild(roundCard);
        }
        
        // Tambahkan pemisah antar babak
        if (stage < config.stages) {
            const separator = document.createElement('div');
            separator.style.gridColumn = '1 / -1';
            separator.style.height = '1px';
            separator.style.background = 'linear-gradient(90deg, transparent, #475569, transparent)';
            separator.style.margin = '10px 0';
            roundsGrid.appendChild(separator);
        }
    }
    
    // Tambahkan event listeners dengan efek visual
    document.querySelectorAll('.opponent-input:not([disabled])').forEach(input => {
        input.addEventListener('change', updateOpponent);
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.05)';
            this.parentElement.style.zIndex = '10';
        });
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
            this.parentElement.style.zIndex = '1';
        });
        
        // Add tooltip
        const stage = parseInt(input.dataset.stage);
        const round = parseInt(input.dataset.round);
        const roundInfo = config.opponents.find(o => o.stage === stage && o.round === round);
        if (roundInfo) {
            input.title = `Babak ${stage}.${round} - ${roundInfo.phase}`;
        }
    });
}

// Update lawan saat input berubah
function updateOpponent(e) {
    const stage = parseInt(e.target.dataset.stage);
    const round = parseInt(e.target.dataset.round);
    const opponent = e.target.value.trim();
    
    const index = config.opponents.findIndex(o => o.stage === stage && o.round === round);
    if (index !== -1) {
        config.opponents[index].opponent = opponent || 'Unnamed';
    }
    
    updateDisplay();
    showNotification(`Lawan babak ${stage}.${round} diubah menjadi: ${opponent}`);
}

// Update tampilan status player
function updatePlayerStatusDisplay() {
    statusListEl.innerHTML = '';
    
    // Tambahkan tombol untuk menghidupkan semua player
    const reviveAllBtn = document.createElement('button');
    reviveAllBtn.className = 'btn btn-status';
    reviveAllBtn.innerHTML = '<i class="fas fa-heartbeat"></i> Hidupkan Semua Player';
    reviveAllBtn.addEventListener('click', reviveAllPlayers);
    statusListEl.appendChild(reviveAllBtn);
    
    // Buat status untuk setiap player
    config.playerCycle.forEach(player => {
        const isAlive = isPlayerAlive(player);
        
        const statusItem = document.createElement('div');
        statusItem.className = 'status-item';
        statusItem.innerHTML = `
            <span class="status-player">${player}</span>
            <div class="status-indicator ${isAlive ? 'alive' : 'dead'}"></div>
            <span>${isAlive ? 'Hidup' : 'Mati'}</span>
        `;
        
        // Tambahkan event listener untuk toggle status
        statusItem.addEventListener('click', () => {
            togglePlayerStatus(player);
        });
        
        statusListEl.appendChild(statusItem);
    });
}

// Toggle status player
function togglePlayerStatus(playerName) {
    const index = config.deadPlayers.indexOf(playerName);
    if (index > -1) {
        // Player mati -> hidupkan
        config.deadPlayers.splice(index, 1);
        showNotification(`${playerName} dihidupkan kembali!`, 'success');
    } else {
        // Player hidup -> matikan
        config.deadPlayers.push(playerName);
        showNotification(`${playerName} dimatikan!`, 'warning');
    }
    
    // Regenerate grid untuk update status
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
}

// Hidupkan semua player
function reviveAllPlayers() {
    config.deadPlayers = [];
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
    showNotification('Semua player dihidupkan kembali!', 'success');
}

// Update tampilan
function updateDisplay() {
    const currentStage = config.currentRound.stage;
    const currentRound = config.currentRound.round;
    
    // Update current round display
    currentRoundEl.textContent = `Babak ${currentStage}.${currentRound}`;
    
    // Cari lawan untuk babak saat ini
    const currentOpponent = config.opponents.find(
        o => o.stage === currentStage && o.round === currentRound
    );
    
    if (currentOpponent) {
        phaseTypeEl.textContent = currentOpponent.phase === 'Monster' ? 'Melawan Monster' : 'Melawan Player';
        nextOpponentEl.textContent = currentOpponent.opponent;
        
        // Update status info
        if (currentOpponent.phase === 'Player') {
            const isAlive = isPlayerAlive(currentOpponent.opponent);
            statusInfoEl.textContent = `Status: ${isAlive ? 'Hidup' : 'Mati'}`;
            statusInfoEl.className = `status-info ${isAlive ? 'alive' : 'dead'}`;
            
            // Update tooltip
            nextOpponentEl.title = isAlive ? 'Player Hidup' : 'Player Sudah Mati (akan di-skip)';
        } else {
            statusInfoEl.textContent = 'Status: Monster';
            statusInfoEl.className = 'status-info';
            nextOpponentEl.title = 'Lawan Monster';
        }
    } else {
        // Jika tidak ada opponent untuk babak ini, reset ke awal
        config.currentRound = { stage: 1, round: 1 };
        updateDisplay();
    }
    
    // Update player status display
    updatePlayerStatusDisplay();
    
    // Update history
    renderMatchHistory();
}

// Render riwayat pertandingan
function renderMatchHistory() {
    matchHistoryEl.innerHTML = '';
    
    if (config.matchHistory.length === 0) {
        matchHistoryEl.innerHTML = '<div style="text-align: center; padding: 20px; color: #94a3b8;">Belum ada riwayat pertandingan</div>';
        return;
    }
    
    // Tampilkan maksimal 15 riwayat terbaru
    const recentHistory = config.matchHistory.slice(-15).reverse();
    
    recentHistory.forEach(match => {
        const historyItem = document.createElement('div');
        historyItem.className = `history-item ${match.phase ? match.phase.toLowerCase() : ''} ${match.status === 'dead' ? 'dead' : ''}`;
        
        let opponentText = match.opponent;
        if (match.status === 'dead') {
            opponentText += ' <span style="color: #ef4444;">(Mati)</span>';
        }
        
        historyItem.innerHTML = `
            <div>
                <span class="history-round">${match.round}</span>
                <span style="margin: 0 10px;">${!match.phase || match.phase === 'Selection' ? '' : 'vs'}</span>
                <span class="history-opponent">${opponentText}</span>
            </div>
            <div class="history-type">${match.phase || 'Unknown'}${match.status === 'dead' ? ' (Mati)' : ''}</div>
        `;
        matchHistoryEl.appendChild(historyItem);
    });
}

// Maju ke babak berikutnya
function advanceRound() {
    const currentStage = config.currentRound.stage;
    const currentRound = config.currentRound.round;
    const roundsInStage = (currentStage === 1) ? 4 : 6;
    
    // Cari lawan untuk babak saat ini
    const currentOpponent = config.opponents.find(
        o => o.stage === currentStage && o.round === currentRound
    );
    
    if (currentOpponent) {
        let status = 'alive';
        
        // Tentukan status player saat ini
        if (currentOpponent.phase === 'Player') {
            status = isPlayerAlive(currentOpponent.opponent) ? 'alive' : 'dead';
            
            // Tampilkan notifikasi jika player sudah mati
            if (status === 'dead') {
                showNotification(`${currentOpponent.opponent} sudah mati (akan di-skip di babak berikutnya)`, 'warning');
            }
        }
        
        // Tambahkan ke riwayat
        config.matchHistory.push({
            round: `Babak ${currentStage}.${currentRound}`,
            opponent: currentOpponent.opponent,
            phase: currentOpponent.phase,
            status: currentOpponent.phase === 'Player' ? status : null
        });
    }
    
    // Tentukan apakah ini akhir babak
    if (currentRound === roundsInStage) {
        // Akhir babak, lanjut ke babak berikutnya tanpa fase pemilihan
        config.currentRound.stage++;
        config.currentRound.round = 1;
        showNotification(`Berpindah ke Babak ${config.currentRound.stage}`, 'info');
    } else {
        // Lanjut ke ronde berikutnya
        config.currentRound.round++;
    }
    
    // Cek apakah babak melebihi yang tersedia
    if (config.currentRound.stage > config.stages) {
        // Tambahkan babak baru jika perlu
        config.stages++;
        generateRoundsGrid();
        showNotification(`Babak ${config.stages} ditambahkan!`, 'success');
    }
    
    // Regenerate grid untuk update status player (jika ada yang mati, akan di-skip)
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
}

// Tambah babak
function addStage() {
    config.stages++;
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
    showNotification(`Babak ${config.stages} berhasil ditambahkan!`, 'success');
}

// Kurangi babak (minimal 1 babak)
function removeStage() {
    if (config.stages > 1) {
        showConfirmModal(
            `Apakah Anda yakin ingin mengurangi babak menjadi ${config.stages - 1}?`,
            () => {
                config.stages--;
                
                // Jika stage saat ini lebih besar dari stage yang tersedia, reset ke stage terakhir
                if (config.currentRound.stage > config.stages) {
                    config.currentRound.stage = config.stages;
                    config.currentRound.round = 1;
                }
                
                generateRoundsGrid();
                updateDisplay();
                saveConfig();
                showNotification(`Babak dikurangi menjadi ${config.stages}`, 'warning');
            }
        );
    } else {
        showNotification('Minimal harus ada 1 babak!', 'error');
    }
}

// Terapkan siklus player ke semua babak
function applyPlayerCycle() {
    // Update player cycle dari input
    for (let i = 0; i < 7; i++) {
        config.playerCycle[i] = playerCycleInputs[i].value.trim() || `Player ${i+1}`;
    }
    
    // Regenerate grid
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
    showNotification('Siklus player telah diterapkan ke semua babak!', 'success');
}

// Terapkan monster ke semua babak
function applyMonsters() {
    // Update monster cycle
    config.monsterCycle[0] = monster1Input.value.trim() || "Monster A";
    config.monsterCycle[1] = monster2Input.value.trim() || "Monster B";
    
    // Update semua babak monster
    config.opponents.forEach(opponent => {
        if (opponent.phase === 'Monster') {
            if (opponent.stage === 1 && opponent.round === 1) {
                opponent.opponent = config.monsterCycle[0];
            } else {
                opponent.opponent = config.monsterCycle[1];
            }
        }
    });
    
    // Regenerate grid
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
    showNotification('Monster telah diterapkan ke semua babak!', 'success');
}

// Simpan konfigurasi ke localStorage
function saveConfig() {
    try {
        localStorage.setItem('magicChessConfig', JSON.stringify(config));
    } catch (e) {
        console.error('Error saving config:', e);
        showNotification('Gagal menyimpan konfigurasi', 'error');
    }
}

// Load konfigurasi dari localStorage
function loadConfig() {
    try {
        const saved = localStorage.getItem('magicChessConfig');
        if (saved) {
            const parsed = JSON.parse(saved);
            
            // Merge dengan default config untuk memastikan semua properti ada
            config = { ...defaultConfig, ...parsed };
            
            // Pastikan arrays ada
            if (!config.playerCycle || config.playerCycle.length === 0) {
                config.playerCycle = [...defaultPlayers];
            }
            if (!config.monsterCycle || config.monsterCycle.length === 0) {
                config.monsterCycle = [...defaultMonsters];
            }
            if (!config.opponents) {
                config.opponents = [];
            }
            if (!config.matchHistory) {
                config.matchHistory = [];
            }
            if (!config.deadPlayers) {
                config.deadPlayers = [];
            }
            if (!config.currentRound) {
                config.currentRound = { stage: 1, round: 1 };
            }
            if (!config.stages || config.stages < 1) {
                config.stages = 3;
            }
            
            // Validasi data
            if (config.currentRound.stage > config.stages) {
                config.currentRound.stage = config.stages;
            }
        }
    } catch (e) {
        console.error('Error loading config:', e);
        showNotification('Gagal memuat konfigurasi sebelumnya', 'error');
        // Reset ke default jika ada error
        resetToDefault();
    }
}

// Reset ke konfigurasi default
function resetToDefault() {
    config = JSON.parse(JSON.stringify(defaultConfig));
    localStorage.removeItem('magicChessConfig');
    init();
}

// Ekspor data
function exportData() {
    const data = {
        config: config,
        exportDate: new Date().toISOString(),
        version: '2.0.1'
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `magic-chess-config-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Data berhasil diekspor!', 'success');
}

// Impor data
function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                if (importedData.config) {
                    showConfirmModal(
                        'Impor data akan menggantikan konfigurasi saat ini. Lanjutkan?',
                        () => {
                            config = { ...defaultConfig, ...importedData.config };
                            saveConfig();
                            init();
                            showNotification('Data berhasil diimpor!', 'success');
                        }
                    );
                } else {
                    throw new Error('Format file tidak valid - tidak ada data config');
                }
            } catch (error) {
                showNotification('Gagal mengimpor data: ' + error.message, 'error');
            }
        };
        
        reader.onerror = () => {
            showNotification('Gagal membaca file', 'error');
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

// Reset semua - FIXED
function resetAll() {
    showConfirmModal(
        'Reset semua data? Riwayat dan pengaturan akan dihapus.',
        () => {
            // Reset config ke default
            config = JSON.parse(JSON.stringify(defaultConfig));
            
            // Hapus dari localStorage
            localStorage.removeItem('magicChessConfig');
            
            // Clear semua input fields
            playerCycleInputs.forEach((input, index) => {
                input.value = defaultPlayers[index] || `Player ${index + 1}`;
            });
            
            monster1Input.value = defaultMonsters[0];
            monster2Input.value = defaultMonsters[1];
            
            // Update semua tampilan
            generateRoundsGrid();
            updateDisplay();
            
            showNotification('Aplikasi telah direset ke keadaan awal!', 'success');
        }
    );
}

// Event Listeners dengan efek tambahan
nextRoundBtn.addEventListener('click', () => {
    // Add click animation
    nextRoundBtn.style.transform = 'scale(0.95)';
    nextRoundBtn.style.opacity = '0.8';
    setTimeout(() => {
        nextRoundBtn.style.transform = '';
        nextRoundBtn.style.opacity = '1';
        advanceRound();
    }, 150);
});

resetBtn.addEventListener('click', resetAll);

saveBtn.addEventListener('click', () => {
    saveConfig();
    // Add save animation
    const originalHTML = saveBtn.innerHTML;
    saveBtn.innerHTML = '<i class="fas fa-check"></i> Tersimpan!';
    saveBtn.disabled = true;
    setTimeout(() => {
        saveBtn.innerHTML = originalHTML;
        saveBtn.disabled = false;
    }, 1000);
    showNotification('Konfigurasi berhasil disimpan!', 'success');
});

addStageBtn.addEventListener('click', addStage);
removeStageBtn.addEventListener('click', removeStage);
applyCycleBtn.addEventListener('click', applyPlayerCycle);
applyMonstersBtn.addEventListener('click', applyMonsters);
exportBtn.addEventListener('click', exportData);
importBtn.addEventListener('click', importData);

// Event listener untuk player cycle inputs
playerCycleInputs.forEach(input => {
    input.addEventListener('change', () => {
        const index = parseInt(input.id.replace('playerCycle', '')) - 1;
        config.playerCycle[index] = input.value.trim() || `Player ${index + 1}`;
        // Regenerate grid saat nama player berubah
        generateRoundsGrid();
        updateDisplay();
        saveConfig();
    });
});

// Event listener untuk monster inputs
monster1Input.addEventListener('change', () => {
    config.monsterCycle[0] = monster1Input.value.trim() || "Monster A";
    // Regenerate grid saat monster berubah
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
});

monster2Input.addEventListener('change', () => {
    config.monsterCycle[1] = monster2Input.value.trim() || "Monster B";
    // Regenerate grid saat monster berubah
    generateRoundsGrid();
    updateDisplay();
    saveConfig();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Cek jika sedang fokus di input, jangan trigger shortcut
    if (e.target.matches('input, textarea, select, button')) {
        return;
    }
    
    // Space untuk next round
    if (e.code === 'Space') {
        e.preventDefault();
        nextRoundBtn.click();
    }
    
    // Ctrl+S untuk save
    if (e.ctrlKey && e.code === 'KeyS') {
        e.preventDefault();
        saveBtn.click();
    }
    
    // Ctrl+R untuk reset
    if (e.ctrlKey && e.code === 'KeyR') {
        e.preventDefault();
        resetBtn.click();
    }
    
    // Ctrl+E untuk ekspor
    if (e.ctrlKey && e.code === 'KeyE') {
        e.preventDefault();
        exportBtn.click();
    }
    
    // Ctrl+I untuk impor
    if (e.ctrlKey && e.code === 'KeyI') {
        e.preventDefault();
        importBtn.click();
    }
    
    // Arrow keys untuk navigation
    if (e.code === 'ArrowRight') {
        e.preventDefault();
        nextRoundBtn.click();
    }
    
    // Arrow left untuk kembali ke babak sebelumnya (opsional)
    if (e.code === 'ArrowLeft') {
        e.preventDefault();
        // Anda bisa menambahkan fungsi untuk kembali ke babak sebelumnya di sini
    }
});

// Cegah form submission
document.addEventListener('submit', (e) => {
    e.preventDefault();
});

// Inisialisasi aplikasi saat DOM siap
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Optional: Add modal CSS if not already included
if (!document.querySelector('link[href*="modal.css"]') && !document.querySelector('style[data-modal-css]')) {
    const style = document.createElement('style');
    style.setAttribute('data-modal-css', 'true');
    style.textContent = `
        .modal {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            animation: fadeIn 0.3s ease;
        }
        
        .modal-content {
            background: rgba(30, 41, 59, 0.95);
            border-radius: 15px;
            max-width: 500px;
            width: 90%;
            border: 2px solid #3b82f6;
            animation: slideUp 0.3s ease;
            max-height: 90vh;
            overflow-y: auto;
        }
        
        .modal-header {
            padding: 20px;
            border-bottom: 1px solid #334155;
            display: flex;
            justify-content: space-between;
            align-items: center;
            position: sticky;
            top: 0;
            background: rgba(30, 41, 59, 0.95);
            z-index: 1;
        }
        
        .modal-header h3 {
            margin: 0;
            color: #60a5fa;
            font-size: 1.3rem;
        }
        
        .modal-close {
            background: none;
            border: none;
            color: #94a3b8;
            font-size: 1.5rem;
            cursor: pointer;
            transition: color 0.3s;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
        }
        
        .modal-close:hover {
            color: #ef4444;
            background: rgba(239, 68, 68, 0.1);
        }
        
        .modal-body {
            padding: 20px;
            color: #cbd5e1;
            line-height: 1.5;
        }
        
        .modal-footer {
            padding: 20px;
            border-top: 1px solid #334155;
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            position: sticky;
            bottom: 0;
            background: rgba(30, 41, 59, 0.95);
        }
        
        .btn-secondary {
            background: #475569 !important;
        }
        
        .btn-secondary:hover {
            background: #374151 !important;
        }
        
        .btn-danger {
            background: #ef4444 !important;
        }
        
        .btn-danger:hover {
            background: #dc2626 !important;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
}