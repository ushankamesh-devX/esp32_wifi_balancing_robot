// Configuration
const CONFIG = {
    robotIP: loadRobotIP(), // Load from localStorage or use default
    updateInterval: 100, // ms between updates
    joystickDeadzone: 0.1 // Deadzone for joystick (10%)
};

// Load robot IP from localStorage or return default
function loadRobotIP() {
    const savedIP = localStorage.getItem('robotIP');
    return savedIP || '192.168.1.3'; // Default AP Mode IP
}

// State
let state = {
    isProMode: false,
    ledOn: false,
    servoActive: false,
    joystickX: 0.5,
    joystickY: 0.5,
    isDragging: false,
    keyboardThrottle: 0.35, // 35% default keyboard throttle
    keyboardSteering: 1.0,  // 100% default keyboard steering
    pid: {
        kp: 1.0,
        kd: 1.0,
        kp_thr: 1.0,
        ki_thr: 1.0
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Load and display saved IP
    document.getElementById('robotIPInput').value = CONFIG.robotIP;
    
    initJoystick();
    initKeyboardControl();
    startSendingCommands();
    checkConnection();
    updateConnectionStatus(false);
});

// ============================================
// Connection Management
// ============================================
function checkConnection() {
    fetch(`http://${CONFIG.robotIP}/`, { method: 'GET', timeout: 2000 })
        .then(() => updateConnectionStatus(true))
        .catch(() => updateConnectionStatus(false));
    
    // Check every 5 seconds
    setTimeout(checkConnection, 5000);
}

function updateConnectionStatus(connected) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    if (connected) {
        statusDot.classList.add('connected');
        statusText.textContent = 'Connected';
    } else {
        statusDot.classList.remove('connected');
        statusText.textContent = 'Disconnected';
    }
}

// ============================================
// API Communication
// ============================================
function sendCommand(param, value) {
    const url = `http://${CONFIG.robotIP}/?${param}=${value}`;
    
    fetch(url, { method: 'GET', mode: 'no-cors' })
        .catch(err => console.log('Command failed:', param, value));
}

function startSendingCommands() {
    setInterval(() => {
        // Send joystick values continuously
        if (!state.isDragging) {
            // Reset to center when not dragging
            state.joystickX = 0.5;
            state.joystickY = 0.5;
        }
        
        sendCommand('fader1', state.joystickY.toFixed(2));
        sendCommand('fader2', state.joystickX.toFixed(2));
    }, CONFIG.updateInterval);
}

// ============================================
// Joystick Control
// ============================================
function initJoystick() {
    const joystick = document.getElementById('joystick');
    const handle = document.getElementById('joystickHandle');
    
    let startX, startY;
    const radius = joystick.offsetWidth / 2;
    const handleRadius = handle.offsetWidth / 2;
    const maxDistance = radius - handleRadius;
    
    function updateJoystick(clientX, clientY) {
        const rect = joystick.getBoundingClientRect();
        const centerX = rect.left + radius;
        const centerY = rect.top + radius;
        
        let deltaX = clientX - centerX;
        let deltaY = clientY - centerY;
        
        // Calculate distance from center
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Limit to max distance
        if (distance > maxDistance) {
            const angle = Math.atan2(deltaY, deltaX);
            deltaX = Math.cos(angle) * maxDistance;
            deltaY = Math.sin(angle) * maxDistance;
        }
        
        // Update handle position
        handle.style.transform = `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px))`;
        
        // Convert to 0-1 range for robot control
        // X: 0 (left) to 1 (right)
        // Y: 0 (forward) to 1 (backward)
        state.joystickX = 0.5 + (deltaX / maxDistance) * 0.5;
        state.joystickY = 0.5 - (deltaY / maxDistance) * 0.5;
        
        // Apply deadzone
        if (Math.abs(state.joystickX - 0.5) < CONFIG.joystickDeadzone) state.joystickX = 0.5;
        if (Math.abs(state.joystickY - 0.5) < CONFIG.joystickDeadzone) state.joystickY = 0.5;
        
        // Update display
        updateJoystickDisplay();
    }
    
    function resetJoystick() {
        handle.style.transform = 'translate(-50%, -50%)';
        state.joystickX = 0.5;
        state.joystickY = 0.5;
        state.isDragging = false;
        updateJoystickDisplay();
    }
    
    // Mouse events
    handle.addEventListener('mousedown', (e) => {
        state.isDragging = true;
        e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
        if (state.isDragging) {
            updateJoystick(e.clientX, e.clientY);
        }
    });
    
    document.addEventListener('mouseup', () => {
        if (state.isDragging) {
            resetJoystick();
        }
    });
    
    // Touch events
    handle.addEventListener('touchstart', (e) => {
        state.isDragging = true;
        e.preventDefault();
    });
    
    document.addEventListener('touchmove', (e) => {
        if (state.isDragging) {
            const touch = e.touches[0];
            updateJoystick(touch.clientX, touch.clientY);
        }
    });
    
    document.addEventListener('touchend', () => {
        if (state.isDragging) {
            resetJoystick();
        }
    });
}

function updateJoystickDisplay() {
    const throttle = Math.round((state.joystickY - 0.5) * 200);
    const steering = Math.round((state.joystickX - 0.5) * 200);
    
    document.getElementById('throttleValue').textContent = 
        throttle > 0 ? `+${throttle}%` : `${throttle}%`;
    document.getElementById('steeringValue').textContent = 
        steering > 0 ? `+${steering}%` : `${steering}%`;
}

// ============================================
// Mode Control
// ============================================
function setMode(mode) {
    state.isProMode = (mode === 'pro');
    
    document.getElementById('normalModeBtn').classList.toggle('active', !state.isProMode);
    document.getElementById('proModeBtn').classList.toggle('active', state.isProMode);
    
    sendCommand('toggle1', state.isProMode ? '1' : '0');
}

// ============================================
// Action Buttons
// ============================================
function controlServo(active) {
    state.servoActive = active;
    const btn = document.getElementById('servoBtn');
    
    if (active) {
        btn.classList.add('active');
    } else {
        btn.classList.remove('active');
    }
    
    sendCommand('push1', active ? '1' : '0');
}

function testBuzzer() {
    sendCommand('push3', '1');
    
    // Visual feedback
    const btn = event.target.closest('.action-btn');
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        btn.style.transform = '';
    }, 200);
}

function toggleLED() {
    state.ledOn = !state.ledOn;
    
    const btn = document.getElementById('ledBtn');
    const status = document.getElementById('ledStatus');
    
    if (state.ledOn) {
        btn.classList.add('active');
        status.textContent = 'ON';
    } else {
        btn.classList.remove('active');
        status.textContent = 'OFF';
    }
    
    sendCommand('push4', state.ledOn ? '1' : '0');
}

// ============================================
// Page Navigation
// ============================================
function showSettings() {
    document.getElementById('controlPage').classList.remove('active');
    document.getElementById('settingsPage').classList.add('active');
    
    sendCommand('push2', '1');
}

function showControl() {
    document.getElementById('settingsPage').classList.remove('active');
    document.getElementById('controlPage').classList.add('active');
    
    sendCommand('push2', '0');
}

// ============================================
// PID Tuning
// ============================================
function updatePID(param, value) {
    // Value is 0-200, convert to 0.0-2.0 multiplier
    const multiplier = value / 100;
    state.pid[param] = multiplier;
    
    // Update display
    const displayId = param.replace('_', '') + 'Value';
    document.getElementById(displayId).textContent = multiplier.toFixed(2);
    
    // Send to robot based on parameter
    let faderNum;
    switch(param) {
        case 'kp': faderNum = 3; break;
        case 'kd': faderNum = 4; break;
        case 'kp_thr': faderNum = 5; break;
        case 'ki_thr': faderNum = 6; break;
    }
    
    if (faderNum) {
        sendCommand(`fader${faderNum}`, multiplier.toFixed(2));
    }
}

function calibrateAngle() {
    if (confirm('Hold the robot perfectly upright and still. Click OK to calibrate.')) {
        sendCommand('push2', '1');
        
        // Visual feedback
        const btn = event.target;
        const originalText = btn.textContent;
        btn.textContent = 'Calibrating...';
        btn.disabled = true;
        
        setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
            alert('Calibration complete!');
        }, 2000);
    }
}

function resetPIDDefaults() {
    if (confirm('Reset all PID values to defaults?')) {
        // Reset all sliders to 100 (1.0× multiplier)
        document.getElementById('kpSlider').value = 100;
        document.getElementById('kdSlider').value = 100;
        document.getElementById('kpThrSlider').value = 100;
        document.getElementById('kiThrSlider').value = 100;
        
        // Update all values
        updatePID('kp', 100);
        updatePID('kd', 100);
        updatePID('kp_thr', 100);
        updatePID('ki_thr', 100);
        
        alert('PID values reset to defaults!');
    }
}

// ============================================
// Keyboard Control
// ============================================
let keyboardState = {
    up: false,
    down: false,
    left: false,
    right: false
};

function initKeyboardControl() {
    document.addEventListener('keydown', (e) => {
        // Only process if on control page
        if (!document.getElementById('controlPage').classList.contains('active')) {
            return;
        }
        
        // Prevent default arrow key scrolling
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
        }
        
        let handled = false;
        
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                keyboardState.up = true;
                handled = true;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                keyboardState.down = true;
                handled = true;
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                keyboardState.left = true;
                handled = true;
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                keyboardState.right = true;
                handled = true;
                break;
            case ' ':
                // Space bar for servo
                e.preventDefault();
                controlServo(true);
                handled = true;
                break;
        }
        
        if (handled) {
            updateJoystickFromKeyboard();
        }
    });
    
    document.addEventListener('keyup', (e) => {
        let handled = false;
        
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                keyboardState.up = false;
                handled = true;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                keyboardState.down = false;
                handled = true;
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                keyboardState.left = false;
                handled = true;
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                keyboardState.right = false;
                handled = true;
                break;
            case ' ':
                // Space bar for servo
                controlServo(false);
                handled = true;
                break;
        }
        
        if (handled) {
            updateJoystickFromKeyboard();
        }
    });
}

function updateJoystickFromKeyboard() {
    // Calculate joystick position from keyboard state
    let x = 0.5; // Center
    let y = 0.5; // Center
    
    // Use adjustable throttle and steering from state
    const throttleStrength = state.keyboardThrottle;
    const steeringStrength = state.keyboardSteering;
    
    // Vertical (throttle) - adjustable power
    if (keyboardState.up && !keyboardState.down) {
        y = 0.5 - throttleStrength; // Forward
    } else if (keyboardState.down && !keyboardState.up) {
        y = 0.5 + throttleStrength; // Backward
    }
    
    // Horizontal (steering) - adjustable power
    if (keyboardState.left && !keyboardState.right) {
        x = 0.5 - steeringStrength; // Left
    } else if (keyboardState.right && !keyboardState.left) {
        x = 0.5 + steeringStrength; // Right
    }
    
    // Update state
    state.joystickX = x;
    state.joystickY = y;
    state.isDragging = (x !== 0.5 || y !== 0.5);
    
    // Update visual joystick position
    updateJoystickVisual();
    updateJoystickDisplay();
}

function updateJoystickVisual() {
    const handle = document.getElementById('joystickHandle');
    const joystick = document.getElementById('joystick');
    const radius = joystick.offsetWidth / 2;
    const handleRadius = handle.offsetWidth / 2;
    const maxDistance = radius - handleRadius;
    
    // Convert from 0-1 range to pixel offset
    const deltaX = (state.joystickX - 0.5) * 2 * maxDistance;
    const deltaY = (0.5 - state.joystickY) * 2 * maxDistance;
    
    handle.style.transform = `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px))`;
}

// ============================================
// Keyboard Throttle/Steering Adjustment
// ============================================
function updateKeyboardThrottle(value) {
    // Convert from 0-100 to 0.0-1.0 range
    state.keyboardThrottle = value / 100;
    document.getElementById('keyboardThrottleValue').textContent = value + '%';
}

function updateKeyboardSteering(value) {
    // Convert from 0-100 to 0.0-1.0 range
    state.keyboardSteering = value / 100;
    document.getElementById('keyboardSteeringValue').textContent = value + '%';
}

// ============================================
// IP Configuration
// ============================================
function saveRobotIP() {
    const input = document.getElementById('robotIPInput');
    const newIP = input.value.trim();
    
    // Basic IP validation
    const ipPattern = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
    if (!ipPattern.test(newIP)) {
        alert('Please enter a valid IP address (e.g., 192.168.1.3)');
        return;
    }
    
    // Save to localStorage and update config
    localStorage.setItem('robotIP', newIP);
    CONFIG.robotIP = newIP;
    
    // Visual feedback
    const saveBtn = event.target;
    const originalText = saveBtn.textContent;
    saveBtn.textContent = '✓ Saved!';
    saveBtn.style.backgroundColor = '#4CAF50';
    
    setTimeout(() => {
        saveBtn.textContent = originalText;
        saveBtn.style.backgroundColor = '';
    }, 2000);
    
    // Check connection with new IP
    checkConnection();
}

function refreshConnection() {
    const btn = event.target;
    const originalText = btn.textContent;
    
    // Visual feedback - show spinning
    btn.textContent = '🔄 Checking...';
    btn.disabled = true;
    btn.style.opacity = '0.7';
    
    // Force immediate connection check
    fetch(`http://${CONFIG.robotIP}/`, { method: 'GET', timeout: 2000 })
        .then(() => {
            updateConnectionStatus(true);
            btn.textContent = '✓ Connected';
            btn.style.backgroundColor = '#4CAF50';
        })
        .catch(() => {
            updateConnectionStatus(false);
            btn.textContent = '✗ Failed';
            btn.style.backgroundColor = '#f44336';
        })
        .finally(() => {
            setTimeout(() => {
                btn.textContent = originalText;
                btn.disabled = false;
                btn.style.opacity = '';
                btn.style.backgroundColor = '';
            }, 2000);
        });
}

// ============================================
// Utility Functions
// ============================================
function setRobotIP() {
    const newIP = prompt('Enter robot IP address:', CONFIG.robotIP);
    if (newIP) {
        CONFIG.robotIP = newIP;
        localStorage.setItem('robotIP', newIP);
        document.getElementById('robotIPInput').value = newIP;
        checkConnection();
    }
}

// Export for debugging
window.robotControl = {
    state,
    CONFIG,
    setRobotIP,
    sendCommand
};

console.log('ESP32 Robot Control Interface loaded');
console.log('To change robot IP, run: robotControl.setRobotIP()');
