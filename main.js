// // Import Three.js & GLTFLoader using ESM.sh for reliable module resolution
// import * as THREE from 'https://esm.sh/three@0.158.0';
// import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';
// import { OrbitControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/OrbitControls.js'; // Added for manual control fallback

// // ===== GLOBAL VARIABLES & UI ELEMENTS =====
// let gesture = "Halt";
// let voiceEnabled = false; 
// let mode = "Gesture"; // 'Gesture' (default) or 'Voice'
// let model;
// let intervalId = null; 

// // UI References
// let modeIndicator;
// let gestureDisplay;

// // VIDEO STREAM ELEMENTS
// const video = document.createElement("video");
// video.autoplay = true;
// const captureCanvas = document.createElement('canvas');
// const captureCtx = captureCanvas.getContext('2d');

// // ===== THREE.JS SETUP =====
// const scene = new THREE.Scene();
// const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
// const canvas = document.getElementById("bg-animation");

// const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: canvas });
// renderer.setClearColor(0x000000); 
// renderer.setSize(window.innerWidth, window.innerHeight);

// camera.position.set(0, 1, 6);
// camera.lookAt(0, 0, 0);

// // Lights
// scene.add(new THREE.AmbientLight(0xffffff, 0.8));
// const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
// directionalLight.position.set(10, 10, 10);
// scene.add(directionalLight);

// // Handle window resizing
// function onWindowResize() {
//     camera.aspect = window.innerWidth / window.innerHeight;
//     camera.updateProjectionMatrix();
//     renderer.setSize(window.innerWidth, window.innerHeight);
// }
// window.addEventListener('resize', onWindowResize, false);


// // ===== LOAD 3D MODEL (Centering Logic) =====
// const loader = new GLTFLoader();
// loader.load(
//     // Model path
//     "/static/model.glb",
//     // Success Callback
//     function(gltf){
//         model = gltf.scene;
//         const box = new THREE.Box3().setFromObject(model);
//         const center = box.getCenter(new THREE.Vector3());
//         const size = box.getSize(new THREE.Vector3());
        
//         model.position.sub(center);
        
//         const maxDim = Math.max(size.x, size.y, size.z);
//         const scaleFactor = 2 / maxDim;
//         model.scale.set(scaleFactor, scaleFactor, scaleFactor);
        
//         model.position.y += 0.5; 
//         scene.add(model);
//     },
//     // Progress and Error Callbacks
//     function(xhr){ console.log(`Model Loading: ${(xhr.loaded/xhr.total*100).toFixed(2)}% loaded`); },
//     function(error){ console.error("Error loading GLB model:", error); }
// );

// // ===== ANIMATION LOOP - DEFINES ACTIONS FOR EACH GESTURE =====
// function animate(){
//     requestAnimationFrame(animate);

//     if(model){
//         // Model interaction logic (based on global 'gesture' variable)
//         switch(gesture){
//             // --- Rotation Commands (Continuous Hold) ---
//             case "Rotate-Left": model.rotation.y -= 0.03; break;
//             case "Rotate-Right": model.rotation.y += 0.03; break;
            
//             // --- One-Time Rotation Commands (Old dynamic) ---
//             case "Turn-Right-30": model.rotation.y += Math.PI/6; gesture="Halt"; break; 
//             case "Turn-Left-30": model.rotation.y -= Math.PI/6; gesture="Halt"; break; 
            
//             // --- NEW TRANSLATION COMMANDS (Continuous Hold) ---
//             case "Up": model.position.y += 0.03; break; 
//             case "Down": model.position.y -= 0.03; break; 
            
//             // --- NEW ZOOM COMMANDS (One-Time Dynamic Event - Flower) ---
//             // Using a large value because it's only triggered once per gesture
//             case "Zoom-In": 
//                 model.scale.x += 0.2; model.scale.y += 0.2; model.scale.z += 0.2; 
//                 gesture="Halt"; // Important: stop continuous action
//                 break;
//             case "Zoom-Out": 
//                 if (model.scale.x > 0.1) {
//                     model.scale.x -= 0.2; model.scale.y -= 0.2; model.scale.z -= 0.2; 
//                 }
//                 gesture="Halt"; // Important: stop continuous action
//                 break;
            
//             // --- NEW CORNER COMMANDS (One-Time Dynamic Event - Swipe) ---
//             case "Corner-Right": model.rotation.z += Math.PI/4; gesture="Halt"; break; // Tilt right
//             case "Corner-Left": model.rotation.z -= Math.PI/4; gesture="Halt"; break; // Tilt left
            
//             // --- Halt Command ---
//             case "Halt": default: break;
//         }
//     }
    
//     // Update the gesture display every frame for real-time feedback
//     if(gestureDisplay) gestureDisplay.innerText = `Gesture: ${gesture}`;

//     renderer.render(scene, camera);
// }


// // ===== CAMERA STREAM & GESTURE PREDICTION =====

// async function initCamera() {
//     try {
//         const stream = await navigator.mediaDevices.getUserMedia({ video: true });
//         video.srcObject = stream;
//         video.onloadedmetadata = () => {
//             video.play();
//             captureCanvas.width = video.videoWidth;
//             captureCanvas.height = video.videoHeight;
//             // Start sending frames to the backend for prediction every 100ms
//             intervalId = setInterval(sendFrame, 100); 
//         };
//     } catch (err) {
//         console.error("Error accessing the camera:", err);
//         displayMessage("Camera access failed. Check permissions.");
//     }
// }

// async function sendFrame() {
//     // CONTROL FLOW: Stop sending frames if we are in 'Voice' mode
//     if (mode === 'Voice') {
//         gesture = 'Halt'; 
//         return;
//     }
    
//     if (!video.srcObject || video.paused || video.ended) return;

//     captureCtx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
//     const dataURL = captureCanvas.toDataURL('image/jpeg', 0.8);

//     try {
//         const response = await fetch('/predict_gesture', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ image: dataURL })
//         });

//         const result = await response.json();
//         if (result.gesture) {
//             gesture = result.gesture;
//         }
//     } catch (e) {
//         console.error("Error communicating with prediction server:", e);
//     }
// }


// // ===== VOICE CONTROL SETUP (with Network Error Handling) =====
// function setupVoiceControl() {
//     const voiceBtn = document.getElementById('voice-btn');
//     if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
//         displayMessage("Voice control not supported in this browser.");
//         if (modeIndicator) modeIndicator.textContent = 'Mode: Not Supported';
//         voiceBtn.disabled = true;
//         return;
//     }

//     const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
//     const recognition = new SpeechRecognition();
//     recognition.continuous = false;
//     recognition.interimResults = false;
//     recognition.lang = 'en-US';

//     recognition.onresult = (event) => {
//         const command = event.results[0][0].transcript.toLowerCase();
//         console.log("Voice Command Received:", command);
        
//         let commandTriggered = false;

//         // Map voice commands to gestures (using robust 'includes' check)
//         // Zoom and Corner are now one-time events when triggered by voice
//         if (command.includes('rotate left')) { gesture = 'Rotate-Left'; commandTriggered = true; } 
//         else if (command.includes('rotate right')) { gesture = 'Rotate-Right'; commandTriggered = true; } 
//         else if (command.includes('zoom in')) { gesture = 'Zoom-In'; commandTriggered = true; } 
//         else if (command.includes('zoom out')) { gesture = 'Zoom-Out'; commandTriggered = true; } 
        
//         // NEW VOICE COMMANDS
//         else if (command.includes('move up')) { gesture = 'Up'; commandTriggered = true; } // New label
//         else if (command.includes('move down')) { gesture = 'Down'; commandTriggered = true; } // New label
//         else if (command.includes('corner right') || command.includes('tilt right')) { gesture = 'Corner-Right'; commandTriggered = true; } // New label
//         else if (command.includes('corner left') || command.includes('tilt left')) { gesture = 'Corner-Left'; commandTriggered = true; } // New label

//         // ONE-TIME ROTATION COMMANDS
//         else if (command.includes('turn right')) { gesture = 'Turn-Right-30'; commandTriggered = true; }
//         else if (command.includes('turn left')) { gesture = 'Turn-Left-30'; commandTriggered = true; }

//         // HALT COMMAND
//         else if (command.includes('stop') || command.includes('halt')) { gesture = 'Halt'; commandTriggered = true; }

//         // Set gesture to halt after one cycle for single actions
//         if (commandTriggered && (gesture === 'Turn-Right-30' || gesture === 'Turn-Left-30' || 
//                                 gesture === 'Zoom-In' || gesture === 'Zoom-Out' || 
//                                 gesture === 'Corner-Right' || gesture === 'Corner-Left')) {
//             // Apply single actions for a short delay before returning to Halt
//             setTimeout(() => { gesture = 'Halt'; }, 500); 
//         }
//     };

//     // Restart recognition after a successful result is processed
//     recognition.onend = () => {
//         if (voiceEnabled) {
//             recognition.start();
//         }
//     };
    
//     // NETWORK ERROR HANDLING IMPROVEMENT
//     recognition.onerror = (event) => {
//         console.error('Speech recognition error:', event.error);
        
//         if (voiceEnabled && event.error === 'network') {
//             displayMessage("Network error for voice recognition. Check connection/VPN.");
//             // Attempt to restart after a delay to recover from network failure
//             setTimeout(() => {
//                 try {
//                     if (voiceEnabled) recognition.start();
//                 } catch (e) {
//                     console.error("Failed to restart recognition:", e);
//                 }
//             }, 1500); 
//         } else if (event.error !== 'no-speech') {
//              displayMessage(`Voice error: ${event.error}`);
//         }
//     };

//     voiceBtn.addEventListener('click', () => {
//         voiceEnabled = !voiceEnabled;
        
//         if (voiceEnabled) {
//             mode = 'Voice'; 
//             voiceBtn.textContent = '🛑 Stop Listening';
//             voiceBtn.classList.add('listening');
//             if (modeIndicator) {
//                 modeIndicator.textContent = 'Mode: Voice';
//                 modeIndicator.classList.remove('active-gesture');
//                 modeIndicator.classList.add('active-voice');
//             }

//             recognition.start();
//             displayMessage("Voice control activated. Gesture input is paused.");
//         } else {
//             mode = 'Gesture'; 
//             voiceBtn.textContent = '🎤 Voice Control';
//             voiceBtn.classList.remove('listening');
//             if (modeIndicator) {
//                 modeIndicator.textContent = 'Mode: Gesture';
//                 modeIndicator.classList.remove('active-voice');
//                 modeIndicator.classList.add('active-gesture');
//             }
            
//             recognition.stop();
//             displayMessage("Voice control deactivated. Gesture input is active.");
//         }
//     });
// }

// // Simple message utility 
// function displayMessage(text) {
//     let msgEl = document.getElementById('message-box');
//     if (!msgEl) {
//         // Create it if it doesn't exist
//         msgEl = document.createElement('div');
//         msgEl.id = 'message-box';
//         document.body.appendChild(msgEl);
//     }
//     msgEl.textContent = text;
//     msgEl.style.opacity = 1;
//     // Hide the message after a delay
//     setTimeout(() => { msgEl.style.opacity = 0; }, 3000);
// }


// // ======= INITIALIZE APPLICATION =======
// document.addEventListener('DOMContentLoaded', () => {
//     // Assign global references once the DOM is ready
//     modeIndicator = document.getElementById('mode-indicator');
//     gestureDisplay = document.getElementById('gesture-display');
    
//     // Set initial state
//     if (modeIndicator) modeIndicator.textContent = 'Mode: Gesture';
//     if (gestureDisplay) gestureDisplay.innerText = `Gesture: ${gesture}`;

//     initCamera(); 
//     setupVoiceControl(); 
//     animate(); 
// });

// Import Three.js & GLTFLoader using ESM.sh for reliable module resolution
import * as THREE from 'https://esm.sh/three@0.158.0';
import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';

// ===== GLOBAL VARIABLES & UI ELEMENTS =====
let gesture = "Halt";
let voiceEnabled = false; 
let mode = "Gesture"; // 'Gesture' (default) or 'Voice'
let model;
let intervalId = null; 

// UI References
let modeIndicator;
let gestureDisplay;

// VIDEO STREAM ELEMENTS
const video = document.createElement("video");
video.autoplay = true;
const captureCanvas = document.createElement('canvas');
const captureCtx = captureCanvas.getContext('2d');

// ===== THREE.JS SETUP (Standard Setup) =====
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const canvas = document.getElementById("bg-animation");

const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: canvas });
renderer.setClearColor(0x000000); 
renderer.setSize(window.innerWidth, window.innerHeight);

camera.position.set(0, 1, 6);
camera.lookAt(0, 0, 0);

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
directionalLight.position.set(10, 10, 10);
scene.add(directionalLight);

// Handle window resizing
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onWindowResize, false);


// ===== LOAD 3D MODEL (Centering Logic) =====
const loader = new GLTFLoader();
loader.load(
    // Model path
    "/static/model.glb",
    // Success Callback
    function(gltf){
        model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        
        model.position.sub(center);
        
        const maxDim = Math.max(size.x, size.y, size.z);
        const scaleFactor = 2 / maxDim;
        model.scale.set(scaleFactor, scaleFactor, scaleFactor);
        
        model.position.y += 0.5; 
        scene.add(model);
    },
    // Error Callbacks
    function(xhr){ console.log(`Model Loading: ${(xhr.loaded/xhr.total*100).toFixed(2)}% loaded`); },
    function(error){ console.error("Error loading GLB model:", error); }
);

// ===== ANIMATION LOOP - DEFINES ACTIONS FOR EACH GESTURE =====
function animate(){
    requestAnimationFrame(animate);

    if(model){
        // Model interaction logic (based on global 'gesture' variable)
        switch(gesture){
            // --- Rotation Commands (Continuous Hold) ---
            case "Rotate-Left": model.rotation.y -= 0.03; break;
            case "Rotate-Right": model.rotation.y += 0.03; break;
            
            // --- One-Time Rotation Commands (Old dynamic) ---
            case "Turn-Right-30": model.rotation.y += Math.PI/6; gesture="Halt"; break; 
            case "Turn-Left-30": model.rotation.y -= Math.PI/6; gesture="Halt"; break; 
            
            // --- NEW TRANSLATION COMMANDS (Continuous Hold - Static Hand Position) ---
            case "Up": model.position.y += 0.03; break; 
            case "Down": model.position.y -= 0.03; break; 
            
            // --- NEW ZOOM COMMANDS (One-Time Dynamic Event - Pinch Motion) ---
            // Triggered by a *change* in distance. Use a large, one-time value.
            case "Zoom-In": 
                model.scale.x += 0.2; model.scale.y += 0.2; model.scale.z += 0.2; 
                gesture="Halt"; // Stop after one large change
                break;
            case "Zoom-Out": 
                if (model.scale.x > 0.1) {
                    model.scale.x -= 0.2; model.scale.y -= 0.2; model.scale.z -= 0.2; 
                }
                gesture="Halt"; // Stop after one large change
                break;
            
            // --- NEW CORNER COMMANDS (One-Time Dynamic Event - Swipe) ---
            case "Corner-Right": model.rotation.z += Math.PI/4; gesture="Halt"; break; // Tilt right
            case "Corner-Left": model.rotation.z -= Math.PI/4; gesture="Halt"; break; // Tilt left
            
            // --- Halt Command ---
            case "Halt": default: break;
        }
    }
    
    // Update the gesture display every frame for real-time feedback
    if(gestureDisplay) gestureDisplay.innerText = `Gesture: ${gesture}`;

    renderer.render(scene, camera);
}


// ===== CAMERA STREAM & GESTURE PREDICTION (Remains Unchanged) =====

async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        video.onloadedmetadata = () => {
            video.play();
            captureCanvas.width = video.videoWidth;
            captureCanvas.height = video.videoHeight;
            intervalId = setInterval(sendFrame, 100); 
        };
    } catch (err) {
        console.error("Error accessing the camera:", err);
        displayMessage("Camera access failed. Check permissions.");
    }
}

async function sendFrame() {
    if (mode === 'Voice') {
        gesture = 'Halt'; 
        return;
    }
    
    if (!video.srcObject || video.paused || video.ended) return;

    captureCtx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
    const dataURL = captureCanvas.toDataURL('image/jpeg', 0.8);

    try {
        const response = await fetch('/predict_gesture', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: dataURL })
        });

        const result = await response.json();
        if (result.gesture) {
            gesture = result.gesture;
        }
    } catch (e) {
        console.error("Error communicating with prediction server:", e);
    }
}


// ===== VOICE CONTROL SETUP (Updated for new continuous/one-time logic) =====
function setupVoiceControl() {
    const voiceBtn = document.getElementById('voice-btn');
    if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
        displayMessage("Voice control not supported in this browser.");
        if (modeIndicator) modeIndicator.textContent = 'Mode: Not Supported';
        voiceBtn.disabled = true;
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
        const command = event.results[0][0].transcript.toLowerCase();
        console.log("Voice Command Received:", command);
        
        let commandTriggered = false;

        // Map voice commands to gestures
        if (command.includes('rotate left')) { gesture = 'Rotate-Left'; commandTriggered = true; } 
        else if (command.includes('rotate right')) { gesture = 'Rotate-Right'; commandTriggered = true; } 
        
        // Dynamic one-time actions
        else if (command.includes('zoom in')) { gesture = 'Zoom-In'; commandTriggered = true; } 
        else if (command.includes('zoom out')) { gesture = 'Zoom-Out'; commandTriggered = true; } 
        
        // Continuous hold actions (Static Poses)
        else if (command.includes('move up')) { gesture = 'Up'; commandTriggered = true; } 
        else if (command.includes('move down')) { gesture = 'Down'; commandTriggered = true; } 
        
        // Dynamic corner swipes
        else if (command.includes('corner right') || command.includes('tilt right')) { gesture = 'Corner-Right'; commandTriggered = true; } 
        else if (command.includes('corner left') || command.includes('tilt left')) { gesture = 'Corner-Left'; commandTriggered = true; } 

        // One-time rotation commands (Old dynamic)
        else if (command.includes('turn right')) { gesture = 'Turn-Right-30'; commandTriggered = true; }
        else if (command.includes('turn left')) { gesture = 'Turn-Left-30'; commandTriggered = true; }

        // HALT COMMAND
        else if (command.includes('stop') || command.includes('halt')) { gesture = 'Halt'; commandTriggered = true; }

        // Set gesture to halt after one cycle for single actions
        if (commandTriggered && (gesture === 'Turn-Right-30' || gesture === 'Turn-Left-30' || 
                                gesture === 'Zoom-In' || gesture === 'Zoom-Out' || 
                                gesture === 'Corner-Right' || gesture === 'Corner-Left')) {
            // Apply single actions for a short delay before returning to Halt
            setTimeout(() => { gesture = 'Halt'; }, 500); 
        }
    };

    // Restart recognition after a successful result is processed
    recognition.onend = () => {
        if (voiceEnabled) {
            recognition.start();
        }
    };
    
    // NETWORK ERROR HANDLING (Remains Unchanged)
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        if (voiceEnabled && event.error === 'network') {
            displayMessage("Network error for voice recognition. Check connection/VPN.");
            setTimeout(() => {
                try {
                    if (voiceEnabled) recognition.start();
                } catch (e) {
                    console.error("Failed to restart recognition:", e);
                }
            }, 1500); 
        } else if (event.error !== 'no-speech') {
             displayMessage(`Voice error: ${event.error}`);
        }
    };

    voiceBtn.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        
        if (voiceEnabled) {
            mode = 'Voice'; 
            voiceBtn.textContent = '🛑 Stop Listening';
            voiceBtn.classList.add('listening');
            if (modeIndicator) {
                modeIndicator.textContent = 'Mode: Voice';
                modeIndicator.classList.remove('active-gesture');
                modeIndicator.classList.add('active-voice');
            }

            recognition.start();
            displayMessage("Voice control activated. Gesture input is paused.");
        } else {
            mode = 'Gesture'; 
            voiceBtn.textContent = '🎤 Voice Control';
            voiceBtn.classList.remove('listening');
            if (modeIndicator) {
                modeIndicator.textContent = 'Mode: Gesture';
                modeIndicator.classList.remove('active-voice');
                modeIndicator.classList.add('active-gesture');
            }
            
            recognition.stop();
            displayMessage("Voice control deactivated. Gesture input is active.");
        }
    });
}

// Simple message utility (Remains Unchanged)
function displayMessage(text) {
    let msgEl = document.getElementById('message-box');
    if (!msgEl) {
        msgEl = document.createElement('div');
        msgEl.id = 'message-box';
        document.body.appendChild(msgEl);
    }
    msgEl.textContent = text;
    msgEl.style.opacity = 1;
    setTimeout(() => { msgEl.style.opacity = 0; }, 3000);
}


// ======= INITIALIZE APPLICATION (Remains Unchanged) =======
document.addEventListener('DOMContentLoaded', () => {
    // These need to be present in your index.html (from previous steps)
    modeIndicator = document.getElementById('mode-indicator');
    gestureDisplay = document.getElementById('gesture-display');
    
    // Set initial state
    if (modeIndicator) modeIndicator.textContent = 'Mode: Gesture';
    if (gestureDisplay) gestureDisplay.innerText = `Gesture: ${gesture}`;

    initCamera(); 
    setupVoiceControl(); 
    animate(); 
});