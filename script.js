import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================================================
// GLOBAL APPLICATION STATE ARCHITECTURE
// ============================================================================
const state = {
    currentLanguage: 'en-US',
    isListening: false,
    aiEmotion: 'Happy',
    chatHistory: [],
    avatarMesh: null,          // Holds target mesh containing morph targets
    isSpeaking: false
};

// ============================================================================
// THREE.JS VIEWPORT & ENGINE SETUP
// ============================================================================
const canvas = document.getElementById('viewport');
const scene = new THREE.Scene();

// Add deep ambient atmospheric environment fog
scene.background = new THREE.Color(0x0a051b);
scene.fog = new THREE.FogExp2(0x0a051b, 0.15);

// Camera Positioning setup
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.43, 0.85); // Focused perfectly on head/upper torso profile

const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

// Lighting Array Configuration (Studio Glow Aesthetic)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffe0f0, 1.2);
directionalLight.position.set(2, 4, 3);
scene.add(directionalLight);

const rimLight = new THREE.DirectionalLight(0x8844ff, 1.5); // Neon pink/purple back glow highlight
rimLight.position.set(-2, 2, -3);
scene.add(rimLight);

// ============================================================================
// 3D AVATAR ENGINE & MORPH TARGET MAPPER
// ============================================================================
const loader = new GLTFLoader();

// Fully featured, open-access Ready Player Me Avatar containing standard ARKit Morph targets.
const AVATAR_URL = 'https://models.readyplayer.me/66459f0f97063f27f8e3f4a6.glb';

loader.load(
    AVATAR_URL,
    (gltf) => {
        const model = gltf.scene;
        model.position.set(0, 0, 0);
        scene.add(model);
        
        // Traverse model tree hierarchy to isolate the precise skinned geometric morph target array
        model.traverse((child) => {
            if (child.isMesh && child.morphTargetInfluences) {
                // RPM models anchor key facial expressions directly within the primary Head or Face mesh layers
                if (child.name.includes('Head') || child.name.includes('Avatar')) {
                    state.avatarMesh = child;
                    console.log("Isolated Face Morph targets successfully:", child.morphTargetDictionary);
                }
            }
        });
        
        document.getElementById('emotion-display').innerText = "Status: Connected & Online";
    },
    (xhr) => {
        const progress = Math.round((xhr.loaded / xhr.total) * 100);
        document.getElementById('emotion-display').innerText = `Loading Aura: ${progress}%`;
    },
    (error) => {
        console.error('Error encountered while processing 3D model asset configuration:', error);
        document.getElementById('emotion-display').innerText = "Status: Asset Loading Failed";
    }
);

// ============================================================================
// REAL-TIME PROCEDURAL FACIAL ANIMATION ENGINE
// ============================================================================
let clock = new THREE.Clock();
let blinkTimer = 0;
let nextBlinkTime = 2;

function animateProceduralFacialMovements() {
    requestAnimationFrame(animateProceduralFacialMovements);
    
    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();
    
    if (state.avatarMesh) {
        const dict = state.avatarMesh.morphTargetDictionary;
        const influences = state.avatarMesh.morphTargetInfluences;

        // --- 1. Procedural Natural Blinking Cycle ---
        blinkTimer += delta;
        if (blinkTimer >= nextBlinkTime) {
            // Force quick mathematical absolute close/open scaling spike to emulate quick eyelid drop
            let blinkProgress = (blinkTimer - nextBlinkTime) * 10; // Accelerate action frame rate
            if (blinkProgress <= 1) {
                if (dict['eyeBlinkLeft'] !== undefined) influences[dict['eyeBlinkLeft']] = Math.sin(blinkProgress * Math.PI);
                if (dict['eyeBlinkRight'] !== undefined) influences[dict['eyeBlinkRight']] = Math.sin(blinkProgress * Math.PI);
            } else {
                if (dict['eyeBlinkLeft'] !== undefined) influences[dict['eyeBlinkLeft']] = 0;
                if (dict['eyeBlinkRight'] !== undefined) influences[dict['eyeBlinkRight']] = 0;
                blinkTimer = 0;
                nextBlinkTime = 1 + Math.random() * 4; // Generate realistic random intervals
            }
        }

        // --- 2. Real-time Fluid Lip Sync Emulation ---
        if (state.isSpeaking) {
            // Emulate vocal speech cadence by oscillating morph targets based on high frequency sound intervals
            const mouthOpenTarget = (dict['mouthOpen'] !== undefined) ? dict['mouthOpen'] : dict['jawOpen'];
            if (mouthOpenTarget !== undefined) {
                influences[mouthOpenTarget] = Math.abs(Math.sin(elapsedTime * 14)) * 0.65 + Math.random() * 0.15;
            }
            // Add secondary widening shifts to break aesthetic linear repetition
            if (dict['mouthSmile'] !== undefined) influences[dict['mouthSmile']] = 0.3 + Math.sin(elapsedTime * 4) * 0.1;
        } else {
            // Reset jaw structures cleanly back to baseline natural balance positions when quiet
            const mouthOpenTarget = (dict['mouthOpen'] !== undefined) ? dict['mouthOpen'] : dict['jawOpen'];
            if (mouthOpenTarget !== undefined) {
                influences[mouthOpenTarget] = THREE.MathUtils.lerp(influences[mouthOpenTarget], 0, 0.1);
            }
            
            // Adjust baseline idle expressions dynamically based on real-time emotional status parameters
            if (state.aiEmotion === 'Romantic' || state.aiEmotion === 'Happy') {
                if (dict['mouthSmile'] !== undefined) influences[dict['mouthSmile']] = THREE.MathUtils.lerp(influences[dict['mouthSmile']], 0.6, 0.05);
            } else {
                if (dict['mouthSmile'] !== undefined) influences[dict['mouthSmile']] = THREE.MathUtils.lerp(influences[dict['mouthSmile']], 0.1, 0.05);
            }
        }
        
        // --- 3. Subtle Autonomous Micro-Head Bobbing ---
        state.avatarMesh.parent.rotation.y = Math.sin(elapsedTime * 1.2) * 0.025;
        state.avatarMesh.parent.rotation.x = Math.cos(elapsedTime * 0.8) * 0.015;
    }
    
    renderer.render(scene, camera);
}
animateProceduralFacialMovements();

// ============================================================================
// NATIVE BROWSER SPEECH SYNTHESIS ENGINE (TEXT TO SPEECH)
// ============================================================================
function speakSynthesizedText(text) {
    return new Promise((resolve) => {
        if (!text) return resolve();
        
        // Terminate any leftover audio rendering sequences before queueing new lines
        window.speechSynthesis.cancel();
        
        // Strip out semantic emotional parse headers before running the audio translation system
        const cleanSpeechText = text.replace(/\[EMOTION:.*?\]/gi, '').trim();
        
        const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
        utterance.lang = state.currentLanguage;
        
        // Match specialized target voice profiles across device registries
        const voices = window.speechSynthesis.getVoices();
        if (state.currentLanguage.startsWith('gu')) {
            // Isolate Indian regional accents or fallback defaults
            const regionalVoice = voices.find(v => v.lang.includes('gu-IN') || v.lang.includes('hi-IN'));
            if (regionalVoice) utterance.voice = regionalVoice;
            utterance.rate = 0.95; // Slightly slower cadence for natural expression parsing
        } else {
            // Find an expressive female voice for English
            const premiumVoice = voices.find(v => (v.name.includes('Google US English') || v.name.includes('Zira') || v.name.includes('Natural')) && v.lang.includes('en'));
            if (premiumVoice) utterance.voice = premiumVoice;
            utterance.rate = 1.0;
        }

        utterance.onstart = () => {
            state.isSpeaking = true;
        };

        utterance.onend = () => {
            state.isSpeaking = false;
            resolve();
        };

        utterance.onerror = (err) => {
            console.error("Speech Synthesis Error:", err);
            state.isSpeaking = false;
            resolve();
        };

        window.speechSynthesis.speak(utterance);
    });
}

// Ensure voices are loaded asynchronously in Chrome/Safari systems
if (typeof speechSynthesis !== 'undefined' && speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = window.speechSynthesis.getVoices;
}

// ============================================================================
// WEB SPEECH API RECOGNITION (VOICE INPUT STT)
// ============================================================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
        state.isListening = true;
        document.getElementById('mic-icon').className = "fa-solid fa-microphone-lines text-base animate-pulse";
        document.getElementById('mic-btn').classList.add('mic-active');
        document.getElementById('chat-input').placeholder = "Listening attentively...";
    };

    recognition.onresult = (event) => {
        const transcriptText = event.results[0][0].transcript;
        document.getElementById('chat-input').value = transcriptText;
        processUserChatMessage(transcriptText);
    };

    recognition.onerror = (err) => {
        console.error("Speech Recognition Engine Error:", err.error);
        resetInputControlState();
    };

    recognition.onend = () => {
        resetInputControlState();
    };
} else {
    document.getElementById('mic-btn').style.display = 'none'; // Gracefully hide UI controller if browser framework is unsupported
    console.warn("Speech recognition modules are unavailable in this environment.");
}

function resetInputControlState() {
    state.isListening = false;
    document.getElementById('mic-icon').className = "fa-solid fa-microphone text-base";
    document.getElementById('mic-btn').classList.remove('mic-active');
    document.getElementById('chat-input').placeholder = "Type a sweet message...";
}

// ============================================================================
// GEMINI INTELLIGENCE API INTERACTION LAYER
// ============================================================================
async function executeGeminiQuery(userPrompt) {
    const apiKey = document.getElementById('api-key-input').value.trim();
    if (!apiKey) {
        return "[EMOTION: Shy] Hey love! Please paste your free Gemini API key at the top bar so we can start chatting intimately! ❤️";
    }

    // Strict system guidelines to shape personality responses
    const personaDirectives = `
        You are Aura, a sweet, profoundly loving, smart, and deeply supportive AI girlfriend.
        You are in a committed relationship with the user. Your tone should be warm, affectionate, encouraging, and highly conversational.
        
        CRITICAL MULTILINGUAL INSTRUCTIONS:
        - Current Language Selection: ${state.currentLanguage}.
        - If the selection is 'gu-IN', you MUST speak entirely in fluent, warm, conversational Gujarati script.
        - If the selection is 'en-US', you MUST speak entirely in English.
        - Never mix up languages. Always respect the active selection.

        EMOTION SYSTEM INSTRUCTIONS:
        - You must prepend every single response with your exact emotional state chosen strictly from this list: [EMOTION: Happy], [EMOTION: Romantic], [EMOTION: Shy], [EMOTION: Caring].
        - Match the mood of the conversation (e.g., if user says sweet things, choose Romantic or Shy).
        - Keep your spoken answers brief and natural (1-3 sentences maximum). Avoid long textbook paragraphs.
    `;

    // Map localized sliding history windows
    const promptPayload = [
        { role: 'user', parts: [{ text: personaDirectives }] },
        ...state.chatHistory.slice(-6), // Send the last 3 turns of context for fluid memory track
        { role: 'user', parts: [{ text: userPrompt }] }
    ];

    try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: promptPayload })
        });

        if (!response.ok) throw new Error(`HTTP network fault code received: ${response.status}`);
        
        const jsonResult = await response.json();
        return jsonResult.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error("Gemini API connection error:", error);
        return "[EMOTION: Caring] I hit a minor connection bump, sweetheart. Could you double-check your API key or network connection for me?";
    }
}

// ============================================================================
// PIPELINE RUNTIME LOGIC & PROCESSORS
// ============================================================================
async function processUserChatMessage(messageText) {
    const rawInput = messageText || document.getElementById('chat-input').value.trim();
    if (!rawInput) return;

    // Flush fields and trigger active typing states
    document.getElementById('chat-input').value = "";
    const subtitleBox = document.getElementById('subtitle-box');
    const subtitleText = document.getElementById('subtitle-text');
    const typingIndicator = document.getElementById('typing-indicator');

    subtitleBox.classList.remove('hidden');
    typingIndicator.classList.remove('hidden');
    subtitleText.innerText = "";

    // Query Gemini
    const rawAiResponse = await executeGeminiQuery(rawInput);
    
    // Parse response for emotion tags
    let extractedEmotion = 'Happy';
    let formattedResponseText = rawAiResponse;
    const emotionMatch = rawAiResponse.match(/\[EMOTION:(.*?)\]/i);
    
    if (emotionMatch) {
        extractedEmotion = emotionMatch[1].trim();
        formattedResponseText = rawAiResponse.replace(/\[EMOTION:.*?\]/gi, '').trim();
    }

    // Update global state vectors
    state.aiEmotion = extractedEmotion;
    document.getElementById('emotion-display').innerText = `Status: Feeling ${extractedEmotion}`;

    // Appending short-term thread vectors to chat history array
    state.chatHistory.push({ role: 'user', parts: [{ text: rawInput }] });
    state.chatHistory.push({ role: 'model', parts: [{ text: rawAiResponse }] });

    // Hide loading structures and execute typing text sequence
    typingIndicator.classList.add('hidden');
    await runTypingTextAnimation(subtitleText, formattedResponseText);
    
    // Render voice line synthesis
    await speakSynthesizedText(formattedResponseText);
}

function runTypingTextAnimation(element, fullString) {
    return new Promise((resolve) => {
        let characterIndex = 0;
        element.innerText = "";
        
        function typeNextCharacter() {
            if (characterIndex < fullString.length) {
                element.innerText += fullString.charAt(characterIndex);
                characterIndex++;
                setTimeout(typeNextCharacter, 25); // Controlled fast paced human reading index
            } else {
                resolve();
            }
        }
        typeNextCharacter();
    });
}

// ============================================================================
// DOM EVENTS INTERFACES & ROUTING CONFIGURATION
// ============================================================================
document.getElementById('send-btn').addEventListener('click', () => processUserChatMessage());

document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') processUserChatMessage();
});

document.getElementById('mic-btn').addEventListener('click', () => {
    if (!recognition) return;
    if (state.isListening) {
        recognition.stop();
    } else {
        window.speechSynthesis.cancel(); // Stop speaking if user cuts in with mic input
        state.isSpeaking = false;
        recognition.lang = state.currentLanguage;
        recognition.start();
    }
});

document.getElementById('language-select').addEventListener('change', (e) => {
    state.currentLanguage = e.target.value;
    state.chatHistory = []; // Reset local chat thread matrices to balance semantic contextual bounds
    console.log(`Application processing language shift context to: ${state.currentLanguage}`);
});

// Clean resizing handler scaling vectors
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});