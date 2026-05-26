/**
 * 3D Crossy Road Clone - game.js
 * Core game engine, 3D scenes, sounds, collision, procedural lanes, and UI management.
 */

// ==========================================
// 1. SOUNDS SYNTHESIZER (Web Audio API)
// ==========================================
const soundSynth = {
    ctx: null,
    muted: false,

    init() {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            
            this.masterVolume = this.ctx.createGain();
            this.masterVolume.gain.setValueAtTime(0.2, this.ctx.currentTime); // Soft volume
            this.masterVolume.connect(this.ctx.destination);
            
            // Check localStorage for mute preference
            const savedMute = localStorage.getItem('crossy_muted');
            if (savedMute === 'true') {
                this.setMuted(true);
            }
        } catch (e) {
            console.warn("Web Audio API not supported in this browser:", e);
        }
    },

    setMuted(muted) {
        this.muted = muted;
        localStorage.setItem('crossy_muted', muted);
        const btn = document.getElementById('btn-audio-toggle');
        if (btn) {
            btn.textContent = muted ? '🔇' : '🔊';
        }
    },

    toggleMute() {
        // Resume context if suspended (browser security autoplays)
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        if (!this.ctx) this.init();
        this.setMuted(!this.muted);
        this.playHop(); // Play brief sound as feedback
    },

    resumeContext() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playHop() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.08);
    },

    playCoin() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
        osc.frequency.setValueAtTime(783.99, this.ctx.currentTime + 0.07); // G5

        gain.gain.setValueAtTime(0.6, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.25);
    },

    playSplat() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        // Bass drop
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 0.35);

        gain.gain.setValueAtTime(0.9, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.35);

        // Noise overlay
        try {
            const bufferSize = this.ctx.sampleRate * 0.15;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const noiseFilter = this.ctx.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(250, this.ctx.currentTime);

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(this.masterVolume);
            noise.start();
        } catch (e) {}
    },

    playSplash() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        try {
            const bufferSize = this.ctx.sampleRate * 0.4;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(800, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.3);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(1.0, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterVolume);

            noise.start();
        } catch (e) {}
    },

    playTrainAlert() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'square';
        osc.frequency.setValueAtTime(750, this.ctx.currentTime);

        gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gain.gain.setValueAtTime(0, this.ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.4, this.ctx.currentTime + 0.24);
        gain.gain.setValueAtTime(0, this.ctx.currentTime + 0.36);
        gain.gain.setValueAtTime(0.4, this.ctx.currentTime + 0.48);
        gain.gain.setValueAtTime(0, this.ctx.currentTime + 0.60);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.7);
    },

    playEagle() {
        if (!this.ctx || this.muted) return;
        this.resumeContext();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1400, this.ctx.currentTime + 0.1);
        osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.4);

        gain.gain.setValueAtTime(0.7, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.45);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.45);
    }
};


// ==========================================
// 2. CHARACTER SHOP SYSTEM
// ==========================================
const CHARACTER_DATABASE = [
    { id: 'chicken', name: '닭', emoji: '🐔', price: 0, desc: '우리의 클래식 리더. 길 건너기 전문가.' },
    { id: 'frog', name: '개구리', emoji: '🐸', price: 0, desc: '폴짝 뛰어 오르는 매력의 초록 친구.' },
    { id: 'pigeon', name: '비둘기', emoji: '🐦', price: 30, desc: '코인 굽는 소리를 아는 구구 구우.' },
    { id: 'pig', name: '꿀꿀이', emoji: '🐷', price: 60, desc: '핑크빛 둥글둥글 귀여운 돼지.' },
    { id: 'zombie', name: '좀비', emoji: '🧟', price: 100, desc: '뇌를... 아니 코인을 찾아 헤맵니다.' },
    { id: 'robot', name: '로봇 3000', emoji: '🤖', price: 150, desc: '초고밀도 강철 바디. 에너지는 전기!' },
    { id: 'ninja', name: '그림자 닌자', emoji: '🥷', price: 200, desc: '어둠 속을 소리없이 민첩하게 이동합니다.' },
    { id: 'astronaut', name: '우주 비행사', emoji: '🧑‍🚀', price: 300, desc: '은하계를 지나 지구의 길을 개척 중.' }
];

let playerCoins = 0;
let unlockedCharacters = ['chicken', 'frog'];
let selectedCharacter = 'chicken';
let bestScore = 0;

function loadSaveData() {
    const savedCoins = localStorage.getItem('crossy_coins');
    if (savedCoins !== null) playerCoins = parseInt(savedCoins);

    const savedUnlocked = localStorage.getItem('crossy_unlocked');
    if (savedUnlocked !== null) unlockedCharacters = JSON.parse(savedUnlocked);

    const savedSelected = localStorage.getItem('crossy_selected');
    if (savedSelected !== null) selectedCharacter = savedSelected;

    const savedBest = localStorage.getItem('crossy_best');
    if (savedBest !== null) bestScore = parseInt(savedBest);

    updateUIBalances();
}

function saveGameData() {
    localStorage.setItem('crossy_coins', playerCoins);
    localStorage.setItem('crossy_unlocked', JSON.stringify(unlockedCharacters));
    localStorage.setItem('crossy_selected', selectedCharacter);
    localStorage.setItem('crossy_best', bestScore);
    updateUIBalances();
}

function updateUIBalances() {
    document.getElementById('best-score').textContent = bestScore;
    document.getElementById('final-best').textContent = bestScore;
    document.getElementById('hud-coins').textContent = playerCoins;
    document.getElementById('shop-coins').textContent = playerCoins;
}

function initShop() {
    const grid = document.getElementById('character-grid');
    grid.innerHTML = '';

    CHARACTER_DATABASE.forEach(char => {
        const isUnlocked = unlockedCharacters.includes(char.id);
        const isSelected = selectedCharacter === char.id;

        const card = document.createElement('div');
        card.className = `char-card ${isSelected ? 'selected' : ''}`;
        card.setAttribute('data-id', char.id);

        let statusClass = 'status-select';
        let statusText = '선택하기';

        if (isSelected) {
            statusClass = 'status-equipped';
            statusText = '선택됨';
        } else if (!isUnlocked) {
            statusClass = 'status-locked';
            statusText = `🪙 ${char.price}`;
        }

        card.innerHTML = `
            <div class="char-preview">${char.emoji}</div>
            <div class="char-name">${char.name}</div>
            <div class="char-status ${statusClass}">${statusText}</div>
        `;

        card.addEventListener('click', () => handleCharacterInteraction(char));
        grid.appendChild(card);
    });
}

function handleCharacterInteraction(char) {
    const isUnlocked = unlockedCharacters.includes(char.id);

    if (isUnlocked) {
        selectedCharacter = char.id;
        saveGameData();
        initShop();
        // Update character visual instantly if game exists
        if (gameEngine && gameEngine.player) {
            gameEngine.player.changeCharacter(char.id);
        }
    } else {
        if (playerCoins >= char.price) {
            playerCoins -= char.price;
            unlockedCharacters.push(char.id);
            selectedCharacter = char.id;
            saveGameData();
            initShop();
            soundSynth.playCoin();
            if (gameEngine && gameEngine.player) {
                gameEngine.player.changeCharacter(char.id);
            }
        } else {
            alert('코인이 부족합니다! 길을 건너며 코인을 모아보세요!');
        }
    }
}


// ==========================================
// 3. VOXEL MODELS GENERATOR (Three.js geometries)
// ==========================================
const voxelCreator = {
    // Basic voxel factory
    createBlock(w, h, d, colorHex, rx=0, ry=0, rz=0) {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mat = new THREE.MeshLambertMaterial({ color: colorHex, roughness: 0.8 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(rx, ry, rz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
    },

    // 3.1. Chicken Model
    createChicken() {
        const group = new THREE.Group();
        // Body (White)
        const body = this.createBlock(0.7, 0.7, 0.7, 0xffffff, 0, 0.45, 0);
        group.add(body);

        // Comb (Red on top)
        const comb = this.createBlock(0.15, 0.25, 0.35, 0xff2e2e, 0, 0.85, 0.05);
        group.add(comb);

        // Beak (Yellow in front)
        const beak = this.createBlock(0.25, 0.15, 0.2, 0xffa502, 0, 0.55, 0.42);
        group.add(beak);

        // Wattle (Red dangling below beak)
        const wattle = this.createBlock(0.12, 0.15, 0.12, 0xff2e2e, 0, 0.42, 0.38);
        group.add(wattle);

        // Eyes (Black)
        const eyeL = this.createBlock(0.1, 0.1, 0.1, 0x1e272e, -0.37, 0.58, 0.18);
        const eyeR = this.createBlock(0.1, 0.1, 0.1, 0x1e272e, 0.37, 0.58, 0.18);
        group.add(eyeL, eyeR);

        // Legs & Feet (Yellow/Orange)
        const legL = this.createBlock(0.08, 0.2, 0.08, 0xffa502, -0.18, 0.1, 0);
        const legR = this.createBlock(0.08, 0.2, 0.08, 0xffa502, 0.18, 0.1, 0);
        const footL = this.createBlock(0.18, 0.05, 0.22, 0xffa502, -0.18, 0.02, 0.05);
        const footR = this.createBlock(0.18, 0.05, 0.22, 0xffa502, 0.18, 0.02, 0.05);
        group.add(legL, legR, footL, footR);

        group.scale.set(1.2, 1.2, 1.2);
        return group;
    },

    // 3.2. Frog Model
    createFrog() {
        const group = new THREE.Group();
        // Body (Green)
        const body = this.createBlock(0.8, 0.45, 0.8, 0x2ed573, 0, 0.25, 0);
        group.add(body);

        // Belly (Light Green)
        const belly = this.createBlock(0.6, 0.05, 0.6, 0x7bed9f, 0, 0.05, 0.05);
        group.add(belly);

        // Eyes (Large globes on top)
        const eyeL = this.createBlock(0.2, 0.2, 0.2, 0xffffff, -0.25, 0.52, 0.2);
        const pupilL = this.createBlock(0.1, 0.1, 0.1, 0x1e272e, -0.25, 0.55, 0.26);
        const eyeR = this.createBlock(0.2, 0.2, 0.2, 0xffffff, 0.25, 0.52, 0.2);
        const pupilR = this.createBlock(0.1, 0.1, 0.1, 0x1e272e, 0.25, 0.55, 0.26);
        group.add(eyeL, pupilL, eyeR, pupilR);

        // Legs (Folded at sides)
        const thighL = this.createBlock(0.15, 0.3, 0.5, 0x26af5f, -0.45, 0.2, -0.1);
        const thighR = this.createBlock(0.15, 0.3, 0.5, 0x26af5f, 0.45, 0.2, -0.1);
        const footL = this.createBlock(0.22, 0.04, 0.3, 0x2ed573, -0.45, 0.02, 0.1);
        const footR = this.createBlock(0.22, 0.04, 0.3, 0x2ed573, 0.45, 0.02, 0.1);
        group.add(thighL, thighR, footL, footR);

        group.scale.set(1.1, 1.1, 1.1);
        return group;
    },

    // 3.3. Pigeon Model
    createPigeon() {
        const group = new THREE.Group();
        // Body (Grey)
        const body = this.createBlock(0.65, 0.55, 0.8, 0xa4b0be, 0, 0.45, -0.05);
        group.add(body);

        // Neck & Head (Dark Blue/Grey with Green accent)
        const neck = this.createBlock(0.3, 0.4, 0.3, 0x747d8c, 0, 0.75, 0.18);
        const collar = this.createBlock(0.32, 0.08, 0.32, 0x2ed573, 0, 0.70, 0.18); // Green feather patch
        group.add(neck, collar);

        // Beak (Peach/Pink)
        const beak = this.createBlock(0.1, 0.08, 0.18, 0xffa502, 0, 0.82, 0.34);
        group.add(beak);

        // Eyes (Orange circle with black center)
        const eyeL = this.createBlock(0.08, 0.08, 0.08, 0xff7f50, -0.17, 0.84, 0.22);
        const eyeR = this.createBlock(0.08, 0.08, 0.08, 0xff7f50, 0.17, 0.84, 0.22);
        group.add(eyeL, eyeR);

        // Wings (Slightly darker grey)
        const wingL = this.createBlock(0.12, 0.38, 0.6, 0x57606f, -0.38, 0.48, -0.1);
        const wingR = this.createBlock(0.12, 0.38, 0.6, 0x57606f, 0.38, 0.48, -0.1);
        group.add(wingL, wingR);

        // Feet (Pink)
        const footL = this.createBlock(0.12, 0.15, 0.18, 0xff6b81, -0.15, 0.1, 0.02);
        const footR = this.createBlock(0.12, 0.15, 0.18, 0xff6b81, 0.15, 0.1, 0.02);
        group.add(footL, footR);

        group.scale.set(1.2, 1.2, 1.2);
        return group;
    },

    // 3.4. Pig Model
    createPig() {
        const group = new THREE.Group();
        // Body (Pink)
        const body = this.createBlock(0.8, 0.65, 1.1, 0xffa8d8, 0, 0.45, 0);
        group.add(body);

        // Snout (Darker Pink)
        const snout = this.createBlock(0.35, 0.22, 0.15, 0xff70a6, 0, 0.38, 0.58);
        const nostrilL = this.createBlock(0.06, 0.08, 0.02, 0x7a2240, -0.08, 0.38, 0.66);
        const nostrilR = this.createBlock(0.06, 0.08, 0.02, 0x7a2240, 0.08, 0.38, 0.66);
        group.add(snout, nostrilL, nostrilR);

        // Head is combined in body for cuboid pig shape, let's add Ears
        const earL = this.createBlock(0.18, 0.15, 0.1, 0xff70a6, -0.38, 0.7, 0.2);
        const earR = this.createBlock(0.18, 0.15, 0.1, 0xff70a6, 0.38, 0.7, 0.2);
        group.add(earL, earR);

        // Eyes (Black & White pixel)
        const eyeL = this.createBlock(0.06, 0.12, 0.06, 0xffffff, -0.42, 0.52, 0.35);
        const pupilL = this.createBlock(0.06, 0.06, 0.06, 0x1e272e, -0.43, 0.55, 0.37);
        const eyeR = this.createBlock(0.06, 0.12, 0.06, 0xffffff, 0.42, 0.52, 0.35);
        const pupilR = this.createBlock(0.06, 0.06, 0.06, 0x1e272e, 0.43, 0.55, 0.37);
        group.add(eyeL, pupilL, eyeR, pupilR);

        // Legs (Stubby Pink)
        const legFL = this.createBlock(0.18, 0.2, 0.18, 0xff8ebd, -0.28, 0.1, 0.32);
        const legFR = this.createBlock(0.18, 0.2, 0.18, 0xff8ebd, 0.28, 0.1, 0.32);
        const legBL = this.createBlock(0.18, 0.2, 0.18, 0xff8ebd, -0.28, 0.1, -0.32);
        const legBR = this.createBlock(0.18, 0.2, 0.18, 0xff8ebd, 0.28, 0.1, -0.32);
        group.add(legFL, legFR, legBL, legBR);

        // Tail (Corkscrew curl)
        const tail = this.createBlock(0.08, 0.08, 0.2, 0xff70a6, 0, 0.5, -0.6);
        group.add(tail);

        group.scale.set(1.1, 1.1, 1.1);
        return group;
    },

    // 3.5. Zombie Model
    createZombie() {
        const group = new THREE.Group();
        // Legs (Blue pants)
        const legL = this.createBlock(0.2, 0.3, 0.2, 0x2f3542, -0.15, 0.15, 0);
        const legR = this.createBlock(0.2, 0.3, 0.2, 0x2f3542, 0.15, 0.15, 0);
        group.add(legL, legR);

        // Torso (Cyan/Teal shirt)
        const torso = this.createBlock(0.5, 0.45, 0.25, 0x05c46b, 0, 0.5, 0);
        group.add(torso);

        // Head (Pale Green Zombie Skin)
        const head = this.createBlock(0.42, 0.42, 0.42, 0x7bed9f, 0, 0.9, 0);
        group.add(head);

        // Hair (Dark Moss Green)
        const hair = this.createBlock(0.44, 0.1, 0.44, 0x2ed573, 0, 1.1, 0);
        group.add(hair);

        // Arms (Reaching straight out forward!)
        const armL = this.createBlock(0.14, 0.14, 0.5, 0x7bed9f, -0.3, 0.6, 0.2);
        const armR = this.createBlock(0.14, 0.14, 0.5, 0x7bed9f, 0.3, 0.6, 0.2);
        group.add(armL, armR);

        // Eyes (Sunken half-closed white/red pixels)
        const eyeL = this.createBlock(0.1, 0.06, 0.04, 0xffffff, -0.12, 0.92, 0.21);
        const pupilL = this.createBlock(0.04, 0.04, 0.02, 0xff4757, -0.12, 0.92, 0.23);
        const eyeR = this.createBlock(0.1, 0.06, 0.04, 0xffffff, 0.12, 0.92, 0.21);
        const pupilR = this.createBlock(0.04, 0.04, 0.02, 0xff4757, 0.12, 0.92, 0.23);
        group.add(eyeL, pupilL, eyeR, pupilR);

        group.scale.set(1.2, 1.2, 1.2);
        return group;
    },

    // 3.6. Robot Model
    createRobot() {
        const group = new THREE.Group();
        // Body (Dark Metal Box)
        const body = this.createBlock(0.65, 0.65, 0.65, 0x747d8c, 0, 0.5, 0);
        group.add(body);

        // Rivets/Glow Details
        const screen = this.createBlock(0.45, 0.15, 0.05, 0x00d2d3, 0, 0.6, 0.33); // Cyan screen
        const meter = this.createBlock(0.3, 0.1, 0.02, 0xff9f43, 0, 0.35, 0.34); // Yellow meter
        group.add(screen, meter);

        // Head (Small cubic scanner)
        const neck = this.createBlock(0.2, 0.1, 0.2, 0x2f3542, 0, 0.85, 0);
        const head = this.createBlock(0.4, 0.35, 0.4, 0x57606f, 0, 1.05, 0);
        group.add(neck, head);

        // Visor Light (Bright red laser eye)
        const visor = this.createBlock(0.3, 0.08, 0.05, 0xff4757, 0, 1.1, 0.21);
        group.add(visor);

        // Antenna
        const antPole = this.createBlock(0.05, 0.25, 0.05, 0xa4b0be, 0, 1.35, 0);
        const antBall = this.createBlock(0.12, 0.12, 0.12, 0xffa502, 0, 1.5, 0);
        group.add(antPole, antBall);

        // Legs (Metal rods with tracks)
        const legL = this.createBlock(0.12, 0.2, 0.12, 0x2f3542, -0.18, 0.12, 0);
        const legR = this.createBlock(0.12, 0.2, 0.12, 0x2f3542, 0.18, 0.12, 0);
        const footL = this.createBlock(0.2, 0.08, 0.3, 0x1e272e, -0.18, 0.04, 0.05);
        const footR = this.createBlock(0.2, 0.08, 0.3, 0x1e272e, 0.18, 0.04, 0.05);
        group.add(legL, legR, footL, footR);

        // Arms (Piston claws)
        const armL = this.createBlock(0.08, 0.3, 0.08, 0xa4b0be, -0.38, 0.52, 0);
        const armR = this.createBlock(0.08, 0.3, 0.08, 0xa4b0be, 0.38, 0.52, 0);
        const handL = this.createBlock(0.15, 0.1, 0.15, 0x2f3542, -0.38, 0.35, 0);
        const handR = this.createBlock(0.15, 0.1, 0.15, 0x2f3542, 0.38, 0.35, 0);
        group.add(armL, armR, handL, handR);

        group.scale.set(1.2, 1.2, 1.2);
        return group;
    },

    // 3.7. Ninja Model
    createNinja() {
        const group = new THREE.Group();
        // Legs (Black pants)
        const legL = this.createBlock(0.2, 0.28, 0.2, 0x111111, -0.15, 0.14, 0);
        const legR = this.createBlock(0.2, 0.28, 0.2, 0x111111, 0.15, 0.14, 0);
        group.add(legL, legR);

        // Torso (Black gi with red sash)
        const gi = this.createBlock(0.5, 0.45, 0.25, 0x222222, 0, 0.5, 0);
        const sash = this.createBlock(0.52, 0.08, 0.27, 0xff2e2e, 0, 0.42, 0); // Red belt
        group.add(gi, sash);

        // Head (Black mask)
        const head = this.createBlock(0.42, 0.42, 0.42, 0x1e1e1e, 0, 0.9, 0);
        // Face skin showing through slit
        const faceSlit = this.createBlock(0.3, 0.12, 0.03, 0xffddc1, 0, 0.94, 0.21);
        group.add(head, faceSlit);

        // Red headband tails
        const bandWrap = this.createBlock(0.44, 0.06, 0.44, 0xff2e2e, 0, 1.05, 0);
        const bandTail = this.createBlock(0.06, 0.3, 0.06, 0xff2e2e, -0.15, 0.9, -0.23);
        group.add(bandWrap, bandTail);

        // Eyes (Squinting slits inside the mask)
        const eyeL = this.createBlock(0.08, 0.03, 0.02, 0x000000, -0.07, 0.95, 0.23);
        const eyeR = this.createBlock(0.08, 0.03, 0.02, 0x000000, 0.07, 0.95, 0.23);
        group.add(eyeL, eyeR);

        // Katana on back
        const scabbard = this.createBlock(0.08, 0.7, 0.08, 0x111111, 0.15, 0.65, -0.18, 0, 0, 0.4);
        const hilt = this.createBlock(0.06, 0.2, 0.06, 0xffd700, 0.25, 0.95, -0.18, 0, 0, 0.4);
        group.add(scabbard, hilt);

        group.scale.set(1.2, 1.2, 1.2);
        return group;
    },

    // 3.8. Astronaut Model
    createAstronaut() {
        const group = new THREE.Group();
        // Legs & Feet (Thick white space boots)
        const legL = this.createBlock(0.24, 0.28, 0.24, 0xf1f2f6, -0.16, 0.14, 0);
        const legR = this.createBlock(0.24, 0.28, 0.24, 0xf1f2f6, 0.16, 0.14, 0);
        group.add(legL, legR);

        // Torso (Puffy space suit with badge)
        const body = this.createBlock(0.65, 0.5, 0.4, 0xffffff, 0, 0.52, 0);
        const badge = this.createBlock(0.12, 0.12, 0.05, 0xff4757, -0.16, 0.6, 0.21); // NASA-like patch
        group.add(body, badge);

        // Life support backpack
        const pack = this.createBlock(0.5, 0.45, 0.2, 0xe4e7eb, 0, 0.55, -0.28);
        group.add(pack);

        // Helmet (Round white bulb)
        const helmet = this.createBlock(0.52, 0.52, 0.52, 0xffffff, 0, 0.98, 0.02);
        group.add(helmet);

        // Dark Blue/Black Visor (Glossy shield)
        const visorGeo = new THREE.BoxGeometry(0.42, 0.3, 0.1);
        const visorMat = new THREE.MeshStandardMaterial({ color: 0x12121e, metalness: 0.9, roughness: 0.1 });
        const visorMesh = new THREE.Mesh(visorGeo, visorMat);
        visorMesh.position.set(0, 0.98, 0.26);
        visorMesh.castShadow = true;
        group.add(visorMesh);

        // Visor gold reflection bar
        const goldBar = this.createBlock(0.35, 0.04, 0.02, 0xffd700, 0, 1.04, 0.315);
        group.add(goldBar);

        group.scale.set(1.15, 1.15, 1.15);
        return group;
    },

    // 3.9. Obstacles and scenery
    createTree() {
        const group = new THREE.Group();
        // Trunk
        const trunk = this.createBlock(0.45, 1.5, 0.45, 0x747d8c, 0, 0.75, 0); // Charcoal trunk
        trunk.material.color.setHex(0x57606f);
        group.add(trunk);
        
        // Leaves (Layered boxy structure)
        const leavesBottom = this.createBlock(1.5, 0.9, 1.5, 0x2ed573, 0, 1.6, 0);
        const leavesMid = this.createBlock(1.1, 0.7, 1.1, 0x26af5f, 0, 2.3, 0);
        const leavesTop = this.createBlock(0.7, 0.6, 0.7, 0x1f904e, 0, 2.8, 0);
        
        group.add(leavesBottom, leavesMid, leavesTop);
        return group;
    },

    createRock() {
        const group = new THREE.Group();
        // Main block
        const rockMain = this.createBlock(1.2, 0.8, 1.0, 0x747d8c, 0, 0.4, 0);
        // Small side blocks
        const rockSide1 = this.createBlock(0.6, 0.5, 0.6, 0x57606f, -0.6, 0.25, 0.2);
        const rockSide2 = this.createBlock(0.5, 0.4, 0.5, 0x8f9aa7, 0.5, 0.2, -0.3);
        group.add(rockMain, rockSide1, rockSide2);
        return group;
    },

    createCar(colorHex) {
        const group = new THREE.Group();
        // Lower body
        const lower = this.createBlock(1.5, 0.45, 2.4, colorHex, 0, 0.35, 0);
        group.add(lower);

        // Upper cabin (Windows)
        const upper = this.createBlock(1.25, 0.45, 1.4, 0x2f3542, 0, 0.75, -0.15); // Dark glass area
        group.add(upper);

        // Roof color cap
        const roof = this.createBlock(1.25, 0.05, 1.3, colorHex, 0, 0.98, -0.15);
        group.add(roof);

        // Bumpers
        const bFront = this.createBlock(1.4, 0.15, 0.1, 0x1e272e, 0, 0.22, 1.22);
        const bBack = this.createBlock(1.4, 0.15, 0.1, 0x1e272e, 0, 0.22, -1.22);
        group.add(bFront, bBack);

        // Headlights
        const lightL = this.createBlock(0.2, 0.12, 0.05, 0xffffff, -0.5, 0.38, 1.21);
        const lightR = this.createBlock(0.2, 0.12, 0.05, 0xffffff, 0.5, 0.38, 1.21);
        group.add(lightL, lightR);

        // Wheels
        const wFL = this.createBlock(0.25, 0.4, 0.4, 0x111111, -0.76, 0.2, 0.7);
        const wFR = this.createBlock(0.25, 0.4, 0.4, 0x111111, 0.76, 0.2, 0.7);
        const wBL = this.createBlock(0.25, 0.4, 0.4, 0x111111, -0.76, 0.2, -0.7);
        const wBR = this.createBlock(0.25, 0.4, 0.4, 0x111111, 0.76, 0.2, -0.7);
        group.add(wFL, wFR, wBL, wBR);

        return group;
    },

    createTruck() {
        const group = new THREE.Group();
        // Cabin front
        const cabin = this.createBlock(1.5, 1.1, 1.1, 0xff4757, 0, 0.65, 1.0);
        // Windshield
        const glass = this.createBlock(1.4, 0.35, 0.4, 0x2f3542, 0, 0.95, 1.2);
        // Cargo bed (metal grey)
        const container = this.createBlock(1.6, 1.3, 2.2, 0xced6e0, 0, 0.85, -0.6);
        group.add(cabin, glass, container);

        // Grill & Bumpers
        const grill = this.createBlock(0.9, 0.25, 0.05, 0x111111, 0, 0.25, 1.56);
        const bFront = this.createBlock(1.5, 0.15, 0.1, 0x57606f, 0, 0.15, 1.56);
        group.add(grill, bFront);

        // Wheels (6 wheels)
        const wFL = this.createBlock(0.25, 0.48, 0.48, 0x111111, -0.78, 0.24, 1.0);
        const wFR = this.createBlock(0.25, 0.48, 0.48, 0x111111, 0.78, 0.24, 1.0);
        
        const wML = this.createBlock(0.25, 0.48, 0.48, 0x111111, -0.78, 0.24, -0.4);
        const wMR = this.createBlock(0.25, 0.48, 0.48, 0x111111, 0.78, 0.24, -0.4);
        
        const wBL = this.createBlock(0.25, 0.48, 0.48, 0x111111, -0.78, 0.24, -1.2);
        const wBR = this.createBlock(0.25, 0.48, 0.48, 0x111111, 0.78, 0.24, -1.2);
        group.add(wFL, wFR, wML, wMR, wBL, wBR);

        return group;
    },

    createTrain() {
        const group = new THREE.Group();
        // A train is composed of a long segment (represented as 3 linked voxel cars or 1 massive chassis)
        const length = 11;
        const color = 0x2f3542; // Metallic dark blue/grey
        
        // Main locomotive body
        const body = this.createBlock(1.6, 1.4, length, color, 0, 0.9, 0);
        group.add(body);

        // Top stripe accent (Red)
        const stripe = this.createBlock(1.64, 0.1, length - 0.2, 0xff4757, 0, 1.2, 0);
        group.add(stripe);

        // Driver Cabin (slightly elevated segment at the back)
        const cab = this.createBlock(1.6, 0.4, 2.5, 0x57606f, 0, 1.8, -length/2 + 1.8);
        const cabGlass = this.createBlock(1.4, 0.2, 1.5, 0x7bed9f, 0, 1.8, -length/2 + 2.8); // Glowing green windows
        group.add(cab, cabGlass);

        // Chimney (steam vent) in front
        const chimney = this.createBlock(0.4, 0.5, 0.4, 0x111111, 0, 1.85, length/2 - 1.5);
        group.add(chimney);

        // Huge Front Light (Yellow glowing headlight)
        const light = this.createBlock(0.8, 0.5, 0.1, 0xffeaa7, 0, 0.7, length/2 + 0.51);
        group.add(light);

        // Wheels: long grid of small wheels underneath
        for (let offset = -length/2 + 1; offset <= length/2 - 1; offset += 1.8) {
            const wheelL = this.createBlock(0.2, 0.5, 0.5, 0x111111, -0.82, 0.25, offset);
            const wheelR = this.createBlock(0.2, 0.5, 0.5, 0x111111, 0.82, 0.25, offset);
            group.add(wheelL, wheelR);
        }

        return group;
    },

    createLog(lengthUnits) {
        const group = new THREE.Group();
        const thickness = 0.7;
        
        // Brown wood log
        const log = this.createBlock(thickness * 1.5, thickness * 0.9, lengthUnits, 0x8b4513, 0, 0.1, 0); // Raised slightly
        log.material.color.setHex(0x5c3d2e);
        group.add(log);

        // Ends of the log (Light brown concentric wood cut pattern)
        const cutFront = this.createBlock(thickness * 1.3, thickness * 0.7, 0.05, 0xd7a15c, 0, 0.1, lengthUnits / 2);
        const cutBack = this.createBlock(thickness * 1.3, thickness * 0.7, 0.05, 0xd7a15c, 0, 0.1, -lengthUnits / 2);
        group.add(cutFront, cutBack);

        // Small green leaf sprouting from log (details!)
        const twig = this.createBlock(0.08, 0.2, 0.08, 0x5c3d2e, 0.4, 0.5, 0.5);
        const leaf = this.createBlock(0.2, 0.05, 0.25, 0x2ed573, 0.4, 0.6, 0.6, 0.3, 0, 0.2);
        group.add(twig, leaf);

        return group;
    },

    createLilypad() {
        const group = new THREE.Group();
        // Rounded flat leaf
        const leaf = this.createBlock(1.4, 0.06, 1.4, 0x2ed573, 0, 0.02, 0);
        // Cutout slice (classic lilypad)
        const cut = this.createBlock(0.4, 0.08, 0.8, 0x0097e6, 0.6, 0.02, 0, 0, 0.5, 0); // blends with water
        group.add(leaf);
        
        // Pink small flower
        const petal = this.createBlock(0.3, 0.12, 0.3, 0xff70a6, -0.2, 0.08, -0.2);
        group.add(petal);

        return group;
    },

    createCoin() {
        const group = new THREE.Group();
        const goldColor = 0xffd700;
        
        // Gold disc
        const coin = this.createBlock(0.5, 0.5, 0.12, goldColor, 0, 0.35, 0);
        group.add(coin);

        // Raised inner rim
        const rim = this.createBlock(0.3, 0.3, 0.15, 0xffae00, 0, 0.35, 0);
        group.add(rim);

        return group;
    },

    createEagle() {
        const group = new THREE.Group();
        
        // Large Eagle Body (Dark Brown/Grey)
        const body = this.createBlock(1.8, 0.7, 1.8, 0x2f3542, 0, 0, 0);
        group.add(body);

        // White Head
        const head = this.createBlock(0.9, 0.7, 0.8, 0xf1f2f6, 0, 0.2, 1.1);
        group.add(head);

        // Big Yellow Beak
        const beak = this.createBlock(0.4, 0.4, 0.5, 0xffa502, 0, 0.1, 1.6);
        group.add(beak);

        // Claws (Yellow)
        const clawL = this.createBlock(0.3, 0.2, 0.4, 0xffa502, -0.4, -0.4, 0.2);
        const clawR = this.createBlock(0.3, 0.2, 0.4, 0xffa502, 0.4, -0.4, 0.2);
        group.add(clawL, clawR);

        // Wings (Flapping parts)
        // We will keep references to wings to rotate them in update
        const wingL = this.createBlock(2.2, 0.15, 1.5, 0x1e272e, -2.0, 0.1, 0);
        const wingR = this.createBlock(2.2, 0.15, 1.5, 0x1e272e, 2.0, 0.1, 0);
        
        // Set hinges pivots
        wingL.position.set(-0.9, 0.1, 0);
        wingR.position.set(0.9, 0.1, 0);
        
        // Adjust children positions relative to parent pivot
        wingL.geometry.translate(-1.1, 0, 0);
        wingR.geometry.translate(1.1, 0, 0);

        group.add(wingL, wingR);
        group.userData = { wingL, wingR }; // Cache wings for animation

        group.scale.set(1.4, 1.4, 1.4);
        return group;
    }
};


// ==========================================
// 4. GAME ENGINE
// ==========================================
let gameEngine = null;

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.lights = {};
        
        // Game States
        this.state = 'MENU'; // MENU, PLAYING, PAUSED, GAMEOVER
        this.score = 0;
        this.maxZReached = 0;
        this.coinsEarnedThisRun = 0;

        // Player & Map
        this.player = null;
        this.lanes = {}; // Map of Z -> Lane
        this.laneCounter = 5; // Pre-generate up to Z = 5 (behind)
        this.frontGenerationTarget = -25; // Generate ahead (Z decreases, e.g. -25)
        
        // Eagle Timer (Timeout check)
        this.timeSinceLastProgress = 0;
        this.eagleTriggered = false;
        this.eagleMesh = null;

        // Animation / Clock
        this.clock = new THREE.Clock();
        this.lastTime = 0;

        // Visual Effects / Particles
        this.particles = [];

        this.initThree();
        this.setupLights();
        this.resetGameScene();
        this.setupInput();

        // Start render loop
        this.animate();
    }

    initThree() {
        // Orthographic Camera for classic isometric projection
        const aspect = window.innerWidth / window.innerHeight;
        const d = 6.5; // Frustum size modifier
        this.camera = new THREE.OrthographicCamera(
            -d * aspect, d * aspect, 
            d, -d, 
            1, 1000
        );
        
        // Position camera looking down at 45 degree angles
        this.camera.position.set(10, 12, 10);
        this.camera.lookAt(0, 0.3, 0);

        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xa5b1c2); // Soft fog grey/blue sky
        this.scene.fog = new THREE.FogExp2(0xa5b1c2, 0.022);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Resize handler
        window.addEventListener('resize', () => {
            const aspect = window.innerWidth / window.innerHeight;
            const d = 6.5;
            this.camera.left = -d * aspect;
            this.camera.right = d * aspect;
            this.camera.top = d;
            this.camera.bottom = -d;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupLights() {
        // Ambient Light
        this.lights.ambient = new THREE.AmbientLight(0xffffff, 0.55);
        this.scene.add(this.lights.ambient);

        // Directional Light with Shadows
        this.lights.dir = new THREE.DirectionalLight(0xffffff, 0.65);
        this.lights.dir.position.set(20, 30, 15);
        this.lights.dir.castShadow = true;
        
        // Define shadow bounds
        this.lights.dir.shadow.camera.left = -15;
        this.lights.dir.shadow.camera.right = 15;
        this.lights.dir.shadow.camera.top = 20;
        this.lights.dir.shadow.camera.bottom = -20;
        this.lights.dir.shadow.camera.near = 1;
        this.lights.dir.shadow.camera.far = 100;
        this.lights.dir.shadow.mapSize.width = 1024;
        this.lights.dir.shadow.mapSize.height = 1024;

        this.scene.add(this.lights.dir);
    }

    resetGameScene() {
        // Clear old scene meshes except basic structures if any
        if (this.lanes) {
            Object.values(this.lanes).forEach(lane => this.destroyLane(lane));
        }
        if (this.player && this.player.mesh) {
            this.scene.remove(this.player.mesh);
        }
        if (this.eagleMesh) {
            this.scene.remove(this.eagleMesh);
            this.eagleMesh = null;
        }
        this.particles.forEach(p => this.scene.remove(p.mesh));
        this.particles = [];

        this.lanes = {};
        this.laneCounter = 5; // Rows behind: starts at positive Z
        this.frontGenerationTarget = -25; // Rows ahead: negative Z

        // 1. Recreate Lanes
        // Always generate a safe grass pad starting at Z=5 down to Z=-5
        for (let z = 5; z >= -5; z--) {
            this.createLane(z, 'GRASS', true); // true = safe lane (no trees on spawn path)
        }

        // Generate rest up to target
        this.generateLanesAhead(-5);

        // 2. Create Player
        this.player = new Player(selectedCharacter, this);
        this.scene.add(this.player.mesh);

        // Reset game stats
        this.score = 0;
        this.maxZReached = 0;
        this.coinsEarnedThisRun = 0;
        this.timeSinceLastProgress = 0;
        this.eagleTriggered = false;

        document.getElementById('current-score').textContent = 0;

        // Position camera to start point
        this.updateCamera(0); // instant snap
    }

    // ==========================================
    // PROCEDURAL LEVEL GENERATION
    // ==========================================
    generateLanesAhead(startZ) {
        let currentZ = startZ - 1;
        const targetZ = this.player ? this.player.gridZ - 25 : this.frontGenerationTarget;

        while (currentZ > targetZ) {
            // Pick a lane type based on random weights
            const rand = Math.random();
            let type = 'GRASS';

            if (rand < 0.25) {
                type = 'GRASS';
            } else if (rand < 0.60) {
                type = 'ROAD';
            } else if (rand < 0.85) {
                type = 'RIVER';
            } else {
                type = 'TRACKS';
            }

            // We can group lanes of same type for a better feel (e.g. 2-4 roads in a row, or a double river)
            let clusterLength = 1;
            if (type === 'ROAD') clusterLength = Math.floor(Math.random() * 3) + 2; // 2-4 roads
            if (type === 'RIVER') clusterLength = Math.floor(Math.random() * 2) + 2; // 2-3 rivers
            if (type === 'TRACKS') clusterLength = 1; // single tracks are best

            for (let i = 0; i < clusterLength; i++) {
                const zVal = currentZ;
                if (!this.lanes[zVal]) {
                    this.createLane(zVal, type, false);
                }
                currentZ--;
            }
        }
    }

    createLane(z, type, forceSafe = false) {
        const laneGroup = new THREE.Group();
        laneGroup.position.set(0, 0, z);
        this.scene.add(laneGroup);

        const laneWidth = 30; // covers side visuals

        // Visual base block representation
        let matColor = 0x4cd137; // Grass
        let geometryHeight = 0.5;
        let yOffset = -0.25;

        if (type === 'ROAD') {
            matColor = 0x353b48; // Dark Road
        } else if (type === 'RIVER') {
            matColor = 0x0097e6; // Blue Water
            geometryHeight = 0.45;
            yOffset = -0.275;
        } else if (type === 'TRACKS') {
            matColor = 0x222f3e; // Rail ties gravel path
        }

        const geo = new THREE.BoxGeometry(laneWidth, geometryHeight, 1);
        const mat = new THREE.MeshLambertMaterial({ color: matColor });
        const baseMesh = new THREE.Mesh(geo, mat);
        baseMesh.position.set(0, yOffset, 0);
        baseMesh.receiveShadow = true;
        laneGroup.add(baseMesh);

        // Setup individual lane parameters
        const lane = {
            z: z,
            type: type,
            mesh: laneGroup,
            obstacles: [], // array of spawned cars, logs, or trees
            coins: [], // spawned gold coins
            direction: Math.random() < 0.5 ? -1 : 1,
            speed: 0,
            spawnTimer: 0,
            spawnInterval: 0,
            trainActive: false,
            trainWarningLight: null,
            trainTimer: 0
        };

        // Add details per lane type
        if (type === 'GRASS') {
            // Spawn static objects (trees/rocks)
            const count = forceSafe ? 0 : Math.floor(Math.random() * 4) + 1; // 1 to 4 trees
            const takenSlots = new Set();
            
            // Keep center (X=0) and near areas clear on starting zones
            if (forceSafe) {
                // do nothing
            } else {
                for (let i = 0; i < count; i++) {
                    // Grid cells from X = -8 to X = 8 (leaving center X=0, -1, 1 safe if possible on very early lanes)
                    let slotX = Math.floor(Math.random() * 15) - 7;
                    if (z > -6 && Math.abs(slotX) <= 1) continue; // keep early pathway clear

                    if (!takenSlots.has(slotX)) {
                        takenSlots.add(slotX);
                        const isTree = Math.random() < 0.85;
                        const obstacleMesh = isTree ? voxelCreator.createTree() : voxelCreator.createRock();
                        obstacleMesh.position.set(slotX, 0, 0);
                        laneGroup.add(obstacleMesh);
                        
                        lane.obstacles.push({
                            mesh: obstacleMesh,
                            gridX: slotX,
                            isStatic: true,
                            isTree: isTree
                        });
                    }
                }
            }

            // Spawn dynamic decorative flowers/grass clumps
            const grassClumps = Math.floor(Math.random() * 5);
            for (let i = 0; i < grassClumps; i++) {
                const clumpX = Math.random() * 20 - 10;
                const clump = voxelCreator.createBlock(0.12, Math.random() * 0.15 + 0.05, 0.12, 0x44bd32, clumpX, 0.02, Math.random() * 0.8 - 0.4);
                laneGroup.add(clump);
            }

        } else if (type === 'ROAD') {
            // Road stripes (yellow/white dashes)
            for (let x = -14; x <= 14; x += 4) {
                const stripe = voxelCreator.createBlock(0.8, 0.02, 0.08, 0xffeb3b, x, 0.01, 0);
                laneGroup.add(stripe);
            }

            // Speed and spawn details
            // Increase speed slightly as score gets higher
            const scoreMultiplier = Math.min(1.6, 1.0 + (this.maxZReached / -60));
            lane.speed = (Math.random() * 2 + 2) * scoreMultiplier;
            lane.spawnInterval = Math.random() * 1.5 + 2.0; // seconds
            lane.spawnTimer = Math.random() * lane.spawnInterval; // random starting offset

            // Pre-populate some cars in the lane so it's not empty when player first sees it
            const numPreSpawn = Math.floor(Math.random() * 2) + 1;
            for (let i = 0; i < numPreSpawn; i++) {
                const carX = (Math.random() * 20 - 10) * lane.direction;
                const isCar = Math.random() < 0.7;
                const car = isCar ? voxelCreator.createCar(this.getRandomCarColor()) : voxelCreator.createTruck();
                car.position.set(carX, 0, 0);
                
                // Flip vehicle mesh to point in moving direction
                if (lane.direction === -1) {
                    car.rotation.y = Math.PI; // point left
                }
                
                laneGroup.add(car);
                lane.obstacles.push({
                    mesh: car,
                    isStatic: false,
                    isLog: false,
                    width: isCar ? 2.4 : 3.8
                });
            }

        } else if (type === 'RIVER') {
            lane.speed = Math.random() * 1.2 + 1.2;
            lane.spawnInterval = Math.random() * 2.0 + 2.2;
            lane.spawnTimer = Math.random() * lane.spawnInterval;

            // Pre-populate logs
            const numPreSpawn = Math.floor(Math.random() * 2) + 1;
            for (let i = 0; i < numPreSpawn; i++) {
                const logX = (Math.random() * 18 - 9) * lane.direction;
                const logLen = Math.random() < 0.6 ? 4.5 : 6;
                const log = voxelCreator.createLog(logLen);
                log.position.set(logX, 0, 0);
                laneGroup.add(log);
                
                lane.obstacles.push({
                    mesh: log,
                    isStatic: false,
                    isLog: true,
                    width: logLen
                });
            }

        } else if (type === 'TRACKS') {
            // Metallic rails (two parallel stripes)
            const railL = voxelCreator.createBlock(30, 0.08, 0.08, 0x7f8c8d, 0, 0.06, 0.28);
            const railR = voxelCreator.createBlock(30, 0.08, 0.08, 0x7f8c8d, 0, 0.06, -0.28);
            laneGroup.add(railL, railR);

            // Wood ties
            for (let x = -14; x <= 14; x += 1.5) {
                const tie = voxelCreator.createBlock(0.18, 0.04, 0.8, 0x5c3d2e, x, 0.02, 0);
                laneGroup.add(tie);
            }

            // Warning lights
            const warningPole = voxelCreator.createBlock(0.12, 1.2, 0.12, 0x3d3d3d, 6.5, 0.6, 0.4);
            const warningHead = voxelCreator.createBlock(0.3, 0.3, 0.3, 0x1e272e, 6.5, 1.2, 0.4);
            const warningBulb = voxelCreator.createBlock(0.15, 0.15, 0.06, 0x571111, 6.5, 1.2, 0.55); // Red light
            
            laneGroup.add(warningPole, warningHead, warningBulb);
            lane.trainWarningLight = warningBulb;
            
            lane.trainActive = false;
            lane.trainTimer = Math.random() * 5 + 6.0; // Train arrives every 6-11 seconds
        }

        // 3. Spawns coins on GRASS or on moving LOGS (15% chance)
        if (!forceSafe && Math.random() < 0.16) {
            let coinX = Math.floor(Math.random() * 11) - 5; // middle region
            
            // Check if tree is present on Grass at this X
            const treeConflict = lane.obstacles.find(o => o.isStatic && o.gridX === coinX);
            if (!treeConflict) {
                const coinMesh = voxelCreator.createCoin();
                
                if (type === 'RIVER') {
                    // On logs, place it on one of the active logs if possible
                    const log = lane.obstacles[0];
                    if (log) {
                        coinMesh.position.set(log.mesh.position.x, 0.25, 0);
                        log.mesh.add(coinMesh); // parent coin directly to log!
                        lane.coins.push({
                            mesh: coinMesh,
                            parentedToLog: true,
                            logRef: log,
                            gridX: null // tracked dynamically
                        });
                    }
                } else {
                    // Normal grass/road coin
                    coinMesh.position.set(coinX, 0.15, 0);
                    laneGroup.add(coinMesh);
                    lane.coins.push({
                        mesh: coinMesh,
                        parentedToLog: false,
                        gridX: coinX
                    });
                }
            }
        }

        this.lanes[z] = lane;
    }

    getRandomCarColor() {
        const carColors = [
            0x2980b9, // Blue
            0xe74c3c, // Red
            0xe67e22, // Orange
            0x9b59b6, // Purple
            0x1abc9c, // Teal
            0xf1c40f  // Yellow
        ];
        return carColors[Math.floor(Math.random() * carColors.length)];
    }

    destroyLane(lane) {
        // Remove from scene
        this.scene.remove(lane.mesh);
        
        // Traverse and dispose geometries and materials
        lane.mesh.traverse(child => {
            if (child.isMesh) {
                child.geometry.dispose();
                if (child.material.dispose) child.material.dispose();
            }
        });
    }

    // Clean up far behind lanes to optimize rendering
    recycleLanes() {
        const playerZ = this.player.gridZ;
        const threshold = playerZ + 9; // 9 lanes behind the player

        Object.keys(this.lanes).forEach(zStr => {
            const z = parseInt(zStr);
            if (z > threshold) {
                this.destroyLane(this.lanes[z]);
                delete this.lanes[z];
            }
        });
    }


    // ==========================================
    // GAME INPUT SYSTEM
    // ==========================================
    setupInput() {
        // Keyboard arrow/WASD listeners
        window.addEventListener('keydown', e => {
            if (this.state !== 'PLAYING') return;

            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    this.player.move('FORWARD');
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    this.player.move('BACKWARD');
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.player.move('LEFT');
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.player.move('RIGHT');
                    break;
                case ' ': // Spacebar
                    this.player.move('FORWARD');
                    break;
            }
        });

        // Mobile touch controls setup
        document.getElementById('ctrl-up').addEventListener('click', () => {
            if (this.state === 'PLAYING') this.player.move('FORWARD');
        });
        document.getElementById('ctrl-down').addEventListener('click', () => {
            if (this.state === 'PLAYING') this.player.move('BACKWARD');
        });
        document.getElementById('ctrl-left').addEventListener('click', () => {
            if (this.state === 'PLAYING') this.player.move('LEFT');
        });
        document.getElementById('ctrl-right').addEventListener('click', () => {
            if (this.state === 'PLAYING') this.player.move('RIGHT');
        });

        // Tap on screen center to hop forward (mobile ease of play)
        this.container.addEventListener('pointerdown', (e) => {
            if (this.state === 'PLAYING') {
                // If they tapped in HUD actions or mobile controllers area, ignore
                const path = e.composedPath();
                const clickedUI = path.some(el => el.id === 'hud' || el.id === 'mobile-controls' || el.classList?.contains('screen'));
                if (!clickedUI && !this.player.isHopping) {
                    this.player.move('FORWARD');
                }
            } else if (this.state === 'MENU') {
                // Quick start when clicking ambient background
                startGame();
            }
        });

        // Swipe support (optional but premium)
        let touchStartX = 0;
        let touchStartY = 0;
        window.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });

        window.addEventListener('touchend', e => {
            if (this.state !== 'PLAYING') return;
            
            const dx = e.changedTouches[0].screenX - touchStartX;
            const dy = e.changedTouches[0].screenY - touchStartY;
            
            const minSwipeDistance = 45; // pixels
            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal swipe
                if (Math.abs(dx) > minSwipeDistance) {
                    if (dx > 0) this.player.move('RIGHT');
                    else this.player.move('LEFT');
                }
            } else {
                // Vertical swipe
                if (Math.abs(dy) > minSwipeDistance) {
                    if (dy > 0) this.player.move('BACKWARD');
                    else this.player.move('FORWARD');
                }
            }
        }, { passive: true });
    }


    // ==========================================
    // GAME LOOPS & RENDERING
    // ==========================================
    animate() {
        requestAnimationFrame(() => this.animate());

        const time = this.clock.getElapsedTime();
        const deltaTime = Math.min(0.05, time - this.lastTime); // Cap delta to avoid jumps during lag spikes
        this.lastTime = time;

        if (this.state === 'PLAYING') {
            this.updatePhysics(deltaTime, time);
        } else if (this.state === 'MENU') {
            // Keep lighting/scene animated subtly on menu
            this.updateBackgroundObstacles(deltaTime);
        }

        // Render scene
        this.renderer.render(this.scene, this.camera);
    }

    updatePhysics(deltaTime, time) {
        // 1. Update obstacles movement
        this.updateLaneObstacles(deltaTime);

        // 2. Update player hops & drift on logs
        this.player.update(deltaTime);

        // 3. Camera smooth tracking
        this.updateCamera(deltaTime);

        // 4. Update coins rotation and animated entities
        this.updateSceneEntities(deltaTime, time);

        // 5. Update floating particles
        this.updateParticles(deltaTime);

        // 6. Eagle logic (too slow check)
        this.updateEagleCheck(deltaTime);

        // 7. Check general bounds/collisions
        this.checkCollisions();
    }

    updateBackgroundObstacles(deltaTime) {
        // Move logs and cars silently on startup screen for beautiful background action
        this.updateLaneObstacles(deltaTime);
        this.updateSceneEntities(deltaTime, this.clock.getElapsedTime());
    }

    updateLaneObstacles(deltaTime) {
        Object.values(this.lanes).forEach(lane => {
            if (lane.type === 'ROAD' || lane.type === 'RIVER') {
                // 1. Move spawned vehicles/logs
                lane.obstacles.forEach(obs => {
                    obs.mesh.position.x += lane.speed * lane.direction * deltaTime;
                });

                // 2. Remove out of bounds obstacles
                lane.obstacles = lane.obstacles.filter(obs => {
                    const outBoundX = 17;
                    if ((lane.direction === 1 && obs.mesh.position.x > outBoundX) || 
                        (lane.direction === -1 && obs.mesh.position.x < -outBoundX)) {
                        lane.mesh.remove(obs.mesh);
                        obs.mesh.traverse(child => {
                            if (child.geometry) child.geometry.dispose();
                        });
                        return false;
                    }
                    return true;
                });

                // 3. Spawners logic
                lane.spawnTimer += deltaTime;
                if (lane.spawnTimer >= lane.spawnInterval) {
                    lane.spawnTimer = 0;
                    
                    const isCar = Math.random() < 0.7;
                    const spawnX = -16 * lane.direction;

                    let newMesh;
                    if (lane.type === 'ROAD') {
                        newMesh = isCar ? voxelCreator.createCar(this.getRandomCarColor()) : voxelCreator.createTruck();
                    } else {
                        // River
                        const logLen = Math.random() < 0.6 ? 4.5 : 6;
                        newMesh = voxelCreator.createLog(logLen);
                        newMesh.userData = { width: logLen }; // Cache length
                    }

                    newMesh.position.set(spawnX, 0, 0);
                    if (lane.direction === -1 && lane.type === 'ROAD') {
                        newMesh.rotation.y = Math.PI; // point left
                    }

                    lane.mesh.add(newMesh);
                    lane.obstacles.push({
                        mesh: newMesh,
                        isStatic: false,
                        isLog: (lane.type === 'RIVER'),
                        width: lane.type === 'ROAD' ? (isCar ? 2.4 : 3.8) : newMesh.userData.width
                    });
                }
            } else if (lane.type === 'TRACKS') {
                // Warning lights warning flashes before train arrival
                lane.trainTimer -= deltaTime;
                
                // Flashing red warning light logic
                if (lane.trainTimer <= 1.5 && lane.trainTimer > 0) {
                    if (!lane.trainActive) {
                        lane.trainActive = true;
                        soundSynth.playTrainAlert();
                    }
                    // Flash red warning light
                    const flashVal = Math.floor(this.clock.getElapsedTime() * 10) % 2 === 0;
                    lane.trainWarningLight.material.color.setHex(flashVal ? 0xff4757 : 0x571111);
                }

                // Spawn train!
                if (lane.trainTimer <= 0) {
                    lane.trainTimer = Math.random() * 5 + 6.0; // reset next spawn timer
                    lane.trainActive = false;
                    lane.trainWarningLight.material.color.setHex(0x571111); // solid off red

                    // Spawn train mesh
                    const spawnX = -35 * lane.direction;
                    const trainMesh = voxelCreator.createTrain();
                    trainMesh.position.set(spawnX, 0, 0);
                    
                    if (lane.direction === -1) {
                        trainMesh.rotation.y = Math.PI;
                    }

                    lane.mesh.add(trainMesh);
                    
                    // Speed is extremely fast
                    const trainSpeed = 36; 
                    lane.obstacles.push({
                        mesh: trainMesh,
                        isStatic: false,
                        isLog: false,
                        isTrain: true,
                        width: 11,
                        customSpeed: trainSpeed
                    });
                }

                // Move trains in lane
                lane.obstacles.forEach(obs => {
                    if (obs.isTrain) {
                        obs.mesh.position.x += obs.customSpeed * lane.direction * deltaTime;
                    }
                });

                // Clean up train meshes
                lane.obstacles = lane.obstacles.filter(obs => {
                    const outBoundX = 35;
                    if ((lane.direction === 1 && obs.mesh.position.x > outBoundX) || 
                        (lane.direction === -1 && obs.mesh.position.x < -outBoundX)) {
                        lane.mesh.remove(obs.mesh);
                        obs.mesh.traverse(child => {
                            if (child.geometry) child.geometry.dispose();
                        });
                        return false;
                    }
                    return true;
                });
            }
        });
    }

    updateSceneEntities(deltaTime, time) {
        // Rotate coins
        Object.values(this.lanes).forEach(lane => {
            lane.coins.forEach(coin => {
                coin.mesh.rotation.y += deltaTime * 2.8; // spin coin
                coin.mesh.position.y = 0.25 + Math.sin(time * 5) * 0.08; // bounce coin
            });
        });
    }

    updateParticles(deltaTime) {
        this.particles.forEach((p, idx) => {
            p.mesh.position.addScaledVector(p.velocity, deltaTime);
            p.velocity.y -= 9.8 * deltaTime; // gravity
            p.life -= deltaTime;
            
            p.mesh.scale.multiplyScalar(0.96); // slowly shrink
            
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(idx, 1);
            }
        });
    }

    spawnHopParticles(x, z, colorHex) {
        const count = 6;
        for (let i = 0; i < count; i++) {
            const size = Math.random() * 0.15 + 0.08;
            const mat = new THREE.MeshLambertMaterial({ color: colorHex });
            const geo = new THREE.BoxGeometry(size, size, size);
            const mesh = new THREE.Mesh(geo, mat);
            
            mesh.position.set(x + (Math.random() - 0.5) * 0.5, 0.05, z + (Math.random() - 0.5) * 0.5);
            this.scene.add(mesh);

            this.particles.push({
                mesh: mesh,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 2,
                    Math.random() * 2 + 1.5,
                    (Math.random() - 0.5) * 2
                ),
                life: 0.5 // seconds
            });
        }
    }

    spawnSplatParticles(x, z) {
        // Red blood splats or feathers
        const count = 18;
        const color = selectedCharacter === 'chicken' ? 0xffffff : 0xff2e2e;
        for (let i = 0; i < count; i++) {
            const size = Math.random() * 0.18 + 0.1;
            const mesh = voxelCreator.createBlock(size, size, size, color);
            mesh.position.set(x + (Math.random() - 0.5) * 0.8, 0.2, z + (Math.random() - 0.5) * 0.8);
            this.scene.add(mesh);

            this.particles.push({
                mesh: mesh,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 4,
                    Math.random() * 3 + 2,
                    (Math.random() - 0.5) * 4
                ),
                life: 0.8
            });
        }
    }

    updateCamera(deltaTime) {
        if (!this.player) return;

        // Smooth camera lerp
        // Isometric offsets: Camera sits at x = +8, y = +10, z = +8 relative to target player position
        const targetCamX = this.player.mesh.position.x + 6.8;
        const targetCamZ = this.player.mesh.position.z + 8.2;
        const targetCamY = 10;

        if (deltaTime === 0) {
            // Instant snap
            this.camera.position.set(targetCamX, targetCamY, targetCamZ);
        } else {
            // Smooth damping
            const lerpSpeed = 4.2;
            this.camera.position.x += (targetCamX - this.camera.position.x) * lerpSpeed * deltaTime;
            this.camera.position.z += (targetCamZ - this.camera.position.z) * lerpSpeed * deltaTime;
            
            // Adjust light positions to stay near player (shadow quality maintenance)
            this.lights.dir.position.x = this.player.mesh.position.x + 20;
            this.lights.dir.position.z = this.player.mesh.position.z + 15;
        }
    }

    updateEagleCheck(deltaTime) {
        // Increase time since progress
        this.timeSinceLastProgress += deltaTime;

        // Eagle arrives after 6 seconds of inactivity
        if (this.timeSinceLastProgress >= 5.5 && !this.eagleTriggered) {
            this.eagleTriggered = true;
            soundSynth.playEagle();

            // Spawn Eagle far behind on Z, pointing forward
            this.eagleMesh = voxelCreator.createEagle();
            // Spawn Z = player.z - 15 (behind camera screen), Y = 5.0, X = player.x
            this.eagleMesh.position.set(this.player.mesh.position.x, 4.5, this.player.mesh.position.z - 16);
            this.scene.add(this.eagleMesh);
        }

        if (this.eagleMesh) {
            // Move eagle forward extremely fast
            const eagleSpeed = 30; // units/sec
            this.eagleMesh.position.z += eagleSpeed * deltaTime;

            // Animate wings flapping
            const wings = this.eagleMesh.userData;
            const flapSpeed = 22;
            const angle = Math.sin(this.clock.getElapsedTime() * flapSpeed) * 0.45;
            wings.wingL.rotation.z = angle;
            wings.wingR.rotation.z = -angle;

            // When eagle reaches player, snatch!
            if (this.eagleMesh.position.z >= this.player.mesh.position.z - 0.2 && this.eagleMesh.position.z <= this.player.mesh.position.z + 1.2) {
                // Attach player mesh to eagle for takeoff
                if (this.player.mesh.parent === this.scene) {
                    this.scene.remove(this.player.mesh);
                    this.eagleMesh.add(this.player.mesh);
                    this.player.mesh.position.set(0, -0.6, 0.4); // center in talons
                }
                
                // End game as soon as eagle grabs player
                if (this.state === 'PLAYING') {
                    this.triggerGameOver('EAGLE');
                }
            }
        }
    }


    // ==========================================
    // COLLISION DETECTION & GAME RULES
    // ==========================================
    checkCollisions() {
        if (this.state !== 'PLAYING') return;

        const playerX = this.player.mesh.position.x;
        const playerZ = this.player.gridZ;
        const playerWorldZ = this.player.mesh.position.z;

        // 1. Boundaries Check (Left/Right limit in safe zones)
        const currentLane = this.lanes[playerZ];
        if (currentLane) {
            if (currentLane.type !== 'RIVER') {
                // Hard wall boundary on sides
                const limitX = 6.2;
                if (playerX < -limitX) this.player.mesh.position.x = -limitX;
                if (playerX > limitX) this.player.mesh.position.x = limitX;
            }
        }

        // 2. Collision with vehicles (ROAD / TRACKS)
        if (currentLane && (currentLane.type === 'ROAD' || currentLane.type === 'TRACKS')) {
            currentLane.obstacles.forEach(obs => {
                // Calculate absolute X distance between centers
                const dist = Math.abs(obs.mesh.position.x - playerX);
                const safetyWidth = obs.width / 2 + 0.28; // box radii sum

                if (dist < safetyWidth && !this.player.isHopping) {
                    // Splat!
                    soundSynth.playSplat();
                    this.spawnSplatParticles(playerX, playerWorldZ);
                    this.triggerGameOver('SPLAT');
                }
            });
        }

        // 3. Collision with River/Water (RIVER)
        if (currentLane && currentLane.type === 'RIVER') {
            if (!this.player.isHopping) {
                let isOnLog = false;
                let activeLogRef = null;

                // Find if player is stepping on any log/lilypad in current lane
                currentLane.obstacles.forEach(log => {
                    const logWorldX = log.mesh.position.x;
                    const logHalfWidth = log.width / 2;

                    // Log extends from logWorldX - halfWidth to logWorldX + halfWidth
                    if (playerX >= logWorldX - logHalfWidth - 0.22 && playerX <= logWorldX + logHalfWidth + 0.22) {
                        isOnLog = true;
                        activeLogRef = log;
                    }
                });

                if (isOnLog) {
                    // Drift player with log movement
                    this.player.activeLog = activeLogRef;
                    
                    // Check if player drifted off-screen
                    const driftLimit = 7.5;
                    if (playerX < -driftLimit || playerX > driftLimit) {
                        soundSynth.playSplash();
                        this.spawnSplatParticles(playerX, playerWorldZ);
                        this.triggerGameOver('DROWN');
                    }
                } else {
                    // Splash! Water death
                    soundSynth.playSplash();
                    this.spawnSplatParticles(playerX, playerWorldZ);
                    this.triggerGameOver('DROWN');
                }
            }
        } else {
            this.player.activeLog = null;
        }

        // 4. Coin Pickups
        if (currentLane) {
            currentLane.coins.forEach((coin, idx) => {
                let coinWorldX = coin.gridX;
                
                if (coin.parentedToLog) {
                    // coin moves with log
                    coinWorldX = coin.logRef.mesh.position.x;
                }

                const dist = Math.abs(coinWorldX - playerX);
                if (dist < 0.6) {
                    // Picked up!
                    soundSynth.playCoin();
                    playerCoins += 1;
                    this.coinsEarnedThisRun += 1;
                    saveGameData();

                    // Remove mesh
                    if (coin.parentedToLog) {
                        coin.logRef.mesh.remove(coin.mesh);
                    } else {
                        currentLane.mesh.remove(coin.mesh);
                    }
                    coin.mesh.geometry.dispose();
                    coin.mesh.material.dispose();
                    currentLane.coins.splice(idx, 1);
                }
            });
        }
    }

    triggerGameOver(cause) {
        this.state = 'GAMEOVER';
        
        // Hide game overlays
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('mobile-controls').classList.add('hidden');

        // Update Highscores
        if (this.score > bestScore) {
            bestScore = this.score;
        }
        
        saveGameData();

        // Feed stats to game over dialog
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-best').textContent = bestScore;
        document.getElementById('coins-earned').textContent = this.coinsEarnedThisRun;

        // Show Screen
        setTimeout(() => {
            const goScreen = document.getElementById('screen-gameover');
            goScreen.classList.remove('hidden');
            goScreen.style.opacity = 1;
        }, 800);
    }
}


// ==========================================
// 5. PLAYER PHYSICS OBJECT
// ==========================================
class Player {
    constructor(charId, game) {
        this.game = game;
        this.charId = charId;
        this.mesh = new THREE.Group();
        this.characterMesh = null;

        // Map/grid indices
        this.gridX = 0; // Starts center
        this.gridZ = 0; // Starts center

        // Leap physics
        this.isHopping = false;
        this.hopDuration = 0.14; // seconds
        this.hopTime = 0;
        
        this.startPos = new THREE.Vector3(0, 0, 0);
        this.targetPos = new THREE.Vector3(0, 0, 0);
        this.lookRotation = 0; // Facing Angle (0 = forward, PI = backward, PI/2 = left, etc.)

        // River drift
        this.activeLog = null;

        this.changeCharacter(charId);
    }

    changeCharacter(charId) {
        if (this.characterMesh) {
            this.mesh.remove(this.characterMesh);
            // Dispose geometries
            this.characterMesh.traverse(child => {
                if (child.geometry) child.geometry.dispose();
            });
        }

        this.charId = charId;
        
        switch(charId) {
            case 'chicken': this.characterMesh = voxelCreator.createChicken(); break;
            case 'frog': this.characterMesh = voxelCreator.createFrog(); break;
            case 'pigeon': this.characterMesh = voxelCreator.createPigeon(); break;
            case 'pig': this.characterMesh = voxelCreator.createPig(); break;
            case 'zombie': this.characterMesh = voxelCreator.createZombie(); break;
            case 'robot': this.characterMesh = voxelCreator.createRobot(); break;
            case 'ninja': this.characterMesh = voxelCreator.createNinja(); break;
            case 'astronaut': this.characterMesh = voxelCreator.createAstronaut(); break;
            default: this.characterMesh = voxelCreator.createChicken();
        }

        this.mesh.add(this.characterMesh);
        this.mesh.position.set(0, 0, 0);
        this.gridX = 0;
        this.gridZ = 0;
    }

    move(direction) {
        if (this.isHopping || this.game.state !== 'PLAYING') return;

        let nextX = this.gridX;
        let nextZ = this.gridZ;

        // Current world position (in case they drifted on a log)
        const currentWorldX = this.mesh.position.x;

        switch(direction) {
            case 'FORWARD':
                nextZ = this.gridZ - 1; // decreases Z going forward
                nextX = Math.round(currentWorldX);
                this.lookRotation = 0; // look north
                break;
            case 'BACKWARD':
                nextZ = this.gridZ + 1;
                nextX = Math.round(currentWorldX);
                this.lookRotation = Math.PI; // look south
                break;
            case 'LEFT':
                nextX = Math.round(currentWorldX) - 1;
                this.lookRotation = Math.PI / 2; // look west
                break;
            case 'RIGHT':
                nextX = Math.round(currentWorldX) + 1;
                this.lookRotation = -Math.PI / 2; // look east
                break;
        }

        // Limit side boundaries
        const sideLimit = 7;
        if (nextX < -sideLimit || nextX > sideLimit) return;

        // Static collisions check (Trees/Rocks)
        const targetLane = this.game.lanes[nextZ];
        let pathBlocked = false;

        if (targetLane && targetLane.type === 'GRASS') {
            const conflict = targetLane.obstacles.find(obs => obs.isStatic && obs.gridX === nextX);
            if (conflict) {
                pathBlocked = true;
                // Wobble tree briefly to show collision
                const treeGroup = conflict.mesh;
                const origY = treeGroup.rotation.y;
                treeGroup.rotation.z = 0.15;
                setTimeout(() => treeGroup.rotation.z = -0.15, 80);
                setTimeout(() => treeGroup.rotation.z = 0, 160);
            }
        }

        if (pathBlocked) {
            // Still play sound and small jump in place
            soundSynth.playHop();
            this.isHopping = true;
            this.hopTime = 0;
            this.startPos.copy(this.mesh.position);
            this.targetPos.copy(this.mesh.position); // jump in place
            this.characterMesh.rotation.y = this.lookRotation;
            return;
        }

        // Initiate Hop
        soundSynth.playHop();
        this.isHopping = true;
        this.hopTime = 0;
        
        this.startPos.copy(this.mesh.position);
        
        // Target Z is always exactly the integer grid line
        this.targetPos.set(nextX, 0, nextZ);

        this.gridX = nextX;
        this.gridZ = nextZ;

        // Rotate character mesh to face hop direction
        this.characterMesh.rotation.y = this.lookRotation;

        // Procedural generation trigger
        if (this.gridZ < this.game.maxZReached) {
            // going backward or returning, do not increase score
        } else if (this.gridZ < this.game.maxZReached || this.gridZ < 0) {
            // New ground reached!
            const newScore = Math.abs(this.gridZ);
            if (newScore > this.game.score) {
                this.game.score = newScore;
                this.game.maxZReached = this.gridZ;
                document.getElementById('current-score').textContent = this.game.score;
                
                // Reset inactivity timer
                this.game.timeSinceLastProgress = 0;

                // Dynamically spawn more rows in front, recycle old behind
                this.game.generateLanesAhead(this.gridZ);
                this.game.recycleLanes();
            }
        }
    }

    update(deltaTime) {
        if (this.isHopping) {
            this.hopTime += deltaTime;
            const progress = Math.min(1.0, this.hopTime / this.hopDuration);

            // X/Z linear movement
            this.mesh.position.lerpVectors(this.startPos, this.targetPos, progress);

            // Y sine arc movement (hop elevation)
            const hopHeight = 0.55;
            this.mesh.position.y = Math.sin(progress * Math.PI) * hopHeight;

            // Tilt forward/wobble scale animation during hop
            const squashScale = 1.0 + Math.sin(progress * Math.PI) * 0.15;
            this.characterMesh.scale.y = squashScale;

            if (progress >= 1.0) {
                this.isHopping = false;
                this.mesh.position.y = 0;
                this.characterMesh.scale.y = 1.0;
                
                // Spawn dust particles on landing
                const landingColor = this.game.lanes[this.gridZ]?.type === 'RIVER' ? 0xffffff : 0xdff9fb;
                this.game.spawnHopParticles(this.mesh.position.x, this.mesh.position.z, landingColor);
            }
        } else if (this.activeLog) {
            // If on a log, drift with its speed and direction
            const lane = this.game.lanes[this.gridZ];
            if (lane) {
                const driftAmount = lane.speed * lane.direction * deltaTime;
                this.mesh.position.x += driftAmount;
                // Keep gridX matching the drifted position (rounded)
                this.gridX = Math.round(this.mesh.position.x);
            }
        }
    }
}


// ==========================================
// 6. FRONTEND CONTROL INTERFACES
// ==========================================

// Global state trigger functions
function startGame() {
    soundSynth.resumeContext();

    document.getElementById('screen-start').classList.add('hidden');
    document.getElementById('screen-gameover').classList.add('hidden');
    document.getElementById('screen-pause').classList.add('hidden');

    document.getElementById('hud').classList.remove('hidden');
    
    // Check if mobile device to toggle controllers
    if (isMobileDevice()) {
        document.getElementById('mobile-controls').classList.remove('hidden');
    }

    gameEngine.resetGameScene();
    gameEngine.state = 'PLAYING';
    
    // Re-lock/init sound
    soundSynth.playHop();
}

function pauseGame() {
    if (gameEngine.state !== 'PLAYING') return;
    gameEngine.state = 'PAUSED';
    document.getElementById('screen-pause').classList.remove('hidden');
}

function resumeGame() {
    if (gameEngine.state !== 'PAUSED') return;
    gameEngine.state = 'PLAYING';
    document.getElementById('screen-pause').classList.add('hidden');
    soundSynth.resumeContext();
}

function exitToMenu() {
    gameEngine.state = 'MENU';
    document.getElementById('screen-pause').classList.add('hidden');
    document.getElementById('screen-gameover').classList.add('hidden');
    document.getElementById('screen-start').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('mobile-controls').classList.add('hidden');
    
    gameEngine.resetGameScene();
}

function isMobileDevice() {
    return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}

// Event Bindings
window.addEventListener('load', () => {
    // 1. Initial State Data Load
    loadSaveData();

    // 2. Initialize Core Engine
    gameEngine = new Game();

    // 3. Setup HUD & Menu Click Actions
    document.getElementById('btn-play').addEventListener('click', startGame);
    
    document.getElementById('btn-pause').addEventListener('click', pauseGame);
    document.getElementById('btn-resume').addEventListener('click', resumeGame);
    document.getElementById('btn-restart-pause').addEventListener('click', startGame);
    document.getElementById('btn-quit').addEventListener('click', exitToMenu);

    document.getElementById('btn-restart').addEventListener('click', startGame);
    document.getElementById('btn-gameover-home').addEventListener('click', exitToMenu);

    document.getElementById('btn-audio-toggle').addEventListener('click', () => {
        soundSynth.toggleMute();
    });

    // Shop Panels toggling
    document.getElementById('btn-open-shop').addEventListener('click', () => {
        document.getElementById('screen-start').classList.add('hidden');
        document.getElementById('screen-shop').classList.remove('hidden');
        initShop();
    });
    document.getElementById('btn-gameover-shop').addEventListener('click', () => {
        document.getElementById('screen-gameover').classList.add('hidden');
        document.getElementById('screen-shop').classList.remove('hidden');
        initShop();
    });
    document.getElementById('btn-shop-back').addEventListener('click', () => {
        document.getElementById('screen-shop').classList.add('hidden');
        if (gameEngine.state === 'GAMEOVER') {
            document.getElementById('screen-gameover').classList.remove('hidden');
        } else {
            document.getElementById('screen-start').classList.remove('hidden');
        }
    });

    // Help Panels toggling
    document.getElementById('btn-open-help').addEventListener('click', () => {
        document.getElementById('screen-start').classList.add('hidden');
        document.getElementById('screen-help').classList.remove('hidden');
    });
    document.getElementById('btn-help-back').addEventListener('click', () => {
        document.getElementById('screen-help').classList.add('hidden');
        document.getElementById('screen-start').classList.remove('hidden');
    });

    // Developer Test Cheat (Adds coins)
    document.getElementById('btn-add-coins').addEventListener('click', () => {
        playerCoins += 100;
        saveGameData();
        initShop();
        soundSynth.playCoin();
    });

    // Global Key shortcuts
    window.addEventListener('keydown', e => {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
            if (gameEngine.state === 'PLAYING') pauseGame();
            else if (gameEngine.state === 'PAUSED') resumeGame();
        }
    });
});
