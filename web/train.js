// Configuration
const CONFIG = {
    robotIP: '10.154.220.61',
    updateInterval: 100, // ms
    chartMaxPoints: 100,
    sensorUpdateInterval: 50
};

// Q-Learning Agent
class QLearningAgent {
    constructor() {
        this.qTable = {};
        this.learningRate = 0.1;
        this.discountFactor = 0.95;
        this.epsilon = 1.0;
        this.epsilonDecay = 0.995;
        this.minEpsilon = 0.01;
        
        // State space bins
        this.angleBins = 10;
        this.velocityBins = 10;
        this.targetBins = 5;
        this.speedBins = 5;
        
        // Action space: [Kp-, Kp0, Kp+, Kd-, Kd0, Kd+]
        this.numActions = 6;
        
        // Episode tracking
        this.currentEpisode = 0;
        this.episodeHistory = [];
    }
    
    discretizeState(angle, velocity, targetAngle, speed) {
        const angleBin = Math.floor((angle + 45) / 90 * this.angleBins);
        const velBin = Math.floor((velocity + 200) / 400 * this.velocityBins);
        const targetBin = Math.floor((targetAngle + 20) / 40 * this.targetBins);
        const speedBin = Math.floor((speed + 200) / 400 * this.speedBins);
        
        return {
            angle: Math.max(0, Math.min(angleBin, this.angleBins - 1)),
            velocity: Math.max(0, Math.min(velBin, this.velocityBins - 1)),
            target: Math.max(0, Math.min(targetBin, this.targetBins - 1)),
            speed: Math.max(0, Math.min(speedBin, this.speedBins - 1))
        };
    }
    
    stateToString(state) {
        return `${state.angle}_${state.velocity}_${state.target}_${state.speed}`;
    }
    
    getQValue(state, action) {
        const stateKey = this.stateToString(state);
        if (!this.qTable[stateKey]) {
            this.qTable[stateKey] = new Array(this.numActions).fill(0);
        }
        return this.qTable[stateKey][action];
    }
    
    setQValue(state, action, value) {
        const stateKey = this.stateToString(state);
        if (!this.qTable[stateKey]) {
            this.qTable[stateKey] = new Array(this.numActions).fill(0);
        }
        this.qTable[stateKey][action] = value;
    }
    
    chooseAction(state) {
        // Epsilon-greedy policy
        if (Math.random() < this.epsilon) {
            // Explore: random action
            return Math.floor(Math.random() * this.numActions);
        } else {
            // Exploit: best action
            const stateKey = this.stateToString(state);
            if (!this.qTable[stateKey]) {
                return Math.floor(Math.random() * this.numActions);
            }
            
            const qValues = this.qTable[stateKey];
            return qValues.indexOf(Math.max(...qValues));
        }
    }
    
    update(state, action, reward, nextState) {
        // Q-learning update rule
        const currentQ = this.getQValue(state, action);
        
        // Find max Q-value for next state
        const nextStateKey = this.stateToString(nextState);
        let maxNextQ = 0;
        if (this.qTable[nextStateKey]) {
            maxNextQ = Math.max(...this.qTable[nextStateKey]);
        }
        
        // Q(s,a) = Q(s,a) + α[r + γ*max(Q(s',a')) - Q(s,a)]
        const newQ = currentQ + this.learningRate * (reward + this.discountFactor * maxNextQ - currentQ);
        this.setQValue(state, action, newQ);
    }
    
    decayEpsilon() {
        this.epsilon = Math.max(this.minEpsilon, this.epsilon * this.epsilonDecay);
    }
    
    exportModel() {
        return {
            qTable: this.qTable,
            hyperparameters: {
                learningRate: this.learningRate,
                discountFactor: this.discountFactor,
                epsilon: this.epsilon,
                epsilonDecay: this.epsilonDecay,
                minEpsilon: this.minEpsilon
            },
            stateSpace: {
                angleBins: this.angleBins,
                velocityBins: this.velocityBins,
                targetBins: this.targetBins,
                speedBins: this.speedBins
            },
            episodes: this.episodeHistory
        };
    }
    
    importModel(data) {
        this.qTable = data.qTable || {};
        if (data.hyperparameters) {
            this.learningRate = data.hyperparameters.learningRate;
            this.discountFactor = data.hyperparameters.discountFactor;
            this.epsilon = data.hyperparameters.epsilon;
            this.epsilonDecay = data.hyperparameters.epsilonDecay;
            this.minEpsilon = data.hyperparameters.minEpsilon;
        }
        if (data.stateSpace) {
            this.angleBins = data.stateSpace.angleBins;
            this.velocityBins = data.stateSpace.velocityBins;
            this.targetBins = data.stateSpace.targetBins;
            this.speedBins = data.stateSpace.speedBins;
        }
        this.episodeHistory = data.episodes || [];
    }
    
    reset() {
        this.qTable = {};
        this.epsilon = 1.0;
        this.currentEpisode = 0;
        this.episodeHistory = [];
    }
}

// Global State
const state = {
    agent: new QLearningAgent(),
    currentState: null,
    previousState: null,
    previousAction: null,
    
    // Sensor data
    angle: 0,
    angularVel: 0,
    targetAngle: 0,
    robotSpeed: 0,
    controlOutput: 0,
    loopTime: 0,
    
    // Training
    trainingMode: 'manual',
    autoReward: false,
    episodeActive: false,
    episodeStartTime: 0,
    episodeReward: 0,
    balanceTime: 0,
    
    // Reward config
    angleWeight: 50,
    velWeight: 30,
    survivalReward: 1,
    
    // Charts
    angleChart: null,
    performanceChart: null,
    chartPaused: false,
    
    // Data buffers
    angleData: [],
    velocityData: [],
    timeLabels: []
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initCharts();
    startDataCollection();
    checkConnection();
    updateUI();
});

// ============================================
// Connection Management
// ============================================
function checkConnection() {
    fetch(`http://${CONFIG.robotIP}/`, { method: 'GET', timeout: 2000 })
        .then(() => updateConnectionStatus(true))
        .catch(() => updateConnectionStatus(false));
    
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
// Data Collection (Simulated - needs real telemetry)
// ============================================
function startDataCollection() {
    setInterval(() => {
        // In real implementation, fetch from robot
        // For now, simulate data
        collectSensorData();
        updateSensorDisplay();
        updateCharts();
        
        if (state.episodeActive && state.autoReward) {
            calculateAutoReward();
        }
    }, CONFIG.sensorUpdateInterval);
}

function collectSensorData() {
    // TODO: Replace with actual robot telemetry
    // This is simulated data for demonstration
    
    // Simulate small changes
    state.angle += (Math.random() - 0.5) * 2;
    state.angle = Math.max(-45, Math.min(45, state.angle));
    
    state.angularVel = (Math.random() - 0.5) * 20;
    state.targetAngle = (Math.random() - 0.5) * 5;
    state.robotSpeed = Math.floor((Math.random() - 0.5) * 100);
    state.controlOutput = Math.floor((Math.random() - 0.5) * 200);
    state.loopTime = 10 + Math.floor(Math.random() * 5);
    
    // Update balance time if episode active
    if (state.episodeActive) {
        state.balanceTime = (Date.now() - state.episodeStartTime) / 1000;
        
        // Auto-end episode if robot falls
        if (Math.abs(state.angle) > 45) {
            endEpisode();
        }
    }
}

function updateSensorDisplay() {
    document.getElementById('angle').textContent = state.angle.toFixed(1) + '°';
    document.getElementById('angularVel').textContent = state.angularVel.toFixed(1) + '°/s';
    document.getElementById('targetAngle').textContent = state.targetAngle.toFixed(1) + '°';
    document.getElementById('robotSpeed').textContent = state.robotSpeed;
    document.getElementById('controlOutput').textContent = state.controlOutput;
    document.getElementById('loopTime').textContent = state.loopTime + 'ms';
    
    // Update state bins
    const discreteState = state.agent.discretizeState(
        state.angle, state.angularVel, state.targetAngle, state.robotSpeed
    );
    
    document.getElementById('stateBin0').textContent = discreteState.angle;
    document.getElementById('stateBin1').textContent = discreteState.velocity;
    document.getElementById('stateBin2').textContent = discreteState.target;
    document.getElementById('stateBin3').textContent = discreteState.speed;
    
    state.currentState = discreteState;
}

// ============================================
// Charts
// ============================================
function initCharts() {
    // Angle chart
    const angleCtx = document.getElementById('angleChart').getContext('2d');
    state.angleChart = new Chart(angleCtx, {
        type: 'line',
        data: {
            labels: state.timeLabels,
            datasets: [
                {
                    label: 'Angle',
                    data: state.angleData,
                    borderColor: 'rgb(30, 60, 114)',
                    backgroundColor: 'rgba(30, 60, 114, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Angular Velocity',
                    data: state.velocityData,
                    borderColor: 'rgb(42, 82, 152)',
                    backgroundColor: 'rgba(42, 82, 152, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
    
    // Performance chart
    const perfCtx = document.getElementById('performanceChart').getContext('2d');
    state.performanceChart = new Chart(perfCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Balance Time (seconds)',
                data: [],
                backgroundColor: 'rgba(30, 60, 114, 0.7)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

function updateCharts() {
    if (state.chartPaused) return;
    
    // Add data point
    state.angleData.push(state.angle);
    state.velocityData.push(state.angularVel);
    state.timeLabels.push('');
    
    // Keep last N points
    if (state.angleData.length > CONFIG.chartMaxPoints) {
        state.angleData.shift();
        state.velocityData.shift();
        state.timeLabels.shift();
    }
    
    state.angleChart.update('none');
}

function clearChart() {
    state.angleData = [];
    state.velocityData = [];
    state.timeLabels = [];
    state.angleChart.update();
}

function togglePause() {
    state.chartPaused = !state.chartPaused;
    document.getElementById('pauseText').textContent = state.chartPaused ? 'Resume' : 'Pause';
}

// ============================================
// Training Controls
// ============================================
function giveReward(reward) {
    if (!state.episodeActive) {
        alert('Please start an episode first!');
        return;
    }
    
    state.episodeReward += reward;
    updateUI();
    
    // Update Q-table if we have previous state and action
    if (state.previousState && state.previousAction !== null && state.currentState) {
        state.agent.update(state.previousState, state.previousAction, reward, state.currentState);
    }
    
    // Visual feedback
    showRewardFeedback(reward);
}

function showRewardFeedback(reward) {
    // Create floating reward indicator
    const feedback = document.createElement('div');
    feedback.style.position = 'fixed';
    feedback.style.top = '50%';
    feedback.style.left = '50%';
    feedback.style.transform = 'translate(-50%, -50%)';
    feedback.style.fontSize = '48px';
    feedback.style.fontWeight = 'bold';
    feedback.style.color = reward > 0 ? '#28a745' : '#dc3545';
    feedback.style.zIndex = '9999';
    feedback.style.animation = 'fadeOut 1s forwards';
    feedback.textContent = reward > 0 ? `+${reward}` : reward;
    
    document.body.appendChild(feedback);
    setTimeout(() => feedback.remove(), 1000);
}

function calculateAutoReward() {
    // Automatic reward based on robot performance
    let reward = state.survivalReward; // Base reward for staying upright
    
    // Penalize based on angle (closer to 0 is better)
    reward -= (Math.abs(state.angle) / 45) * (state.angleWeight / 10);
    
    // Penalize based on angular velocity (less movement is better)
    reward -= (Math.abs(state.angularVel) / 200) * (state.velWeight / 10);
    
    state.episodeReward += reward;
    
    // Update Q-table
    if (state.previousState && state.previousAction !== null && state.currentState) {
        state.agent.update(state.previousState, state.previousAction, reward, state.currentState);
    }
}

function toggleAutoReward() {
    state.autoReward = document.getElementById('autoReward').checked;
    document.getElementById('rewardConfig').style.display = state.autoReward ? 'block' : 'none';
}

function updateRewardConfig() {
    state.angleWeight = document.getElementById('angleWeight').value;
    state.velWeight = document.getElementById('velWeight').value;
    state.survivalReward = document.getElementById('survivalReward').value;
    
    document.getElementById('angleWeightVal').textContent = state.angleWeight;
    document.getElementById('velWeightVal').textContent = state.velWeight;
    document.getElementById('survivalRewardVal').textContent = state.survivalReward;
}

function setTrainingMode(mode) {
    state.trainingMode = mode;
    
    document.getElementById('manualModeBtn').classList.toggle('active', mode === 'manual');
    document.getElementById('autoModeBtn').classList.toggle('active', mode === 'auto');
    
    const description = mode === 'manual' 
        ? 'Manual mode: You control the robot and assign rewards based on performance'
        : 'Automatic mode: Robot learns autonomously using the reward function';
    
    document.getElementById('modeDescription').textContent = description;
}

function startEpisode() {
    if (state.episodeActive) {
        alert('Episode already active!');
        return;
    }
    
    state.episodeActive = true;
    state.episodeStartTime = Date.now();
    state.episodeReward = 0;
    state.balanceTime = 0;
    state.agent.currentEpisode++;
    
    // Reset previous state/action
    state.previousState = state.currentState;
    state.previousAction = null;
    
    updateUI();
    console.log('Episode started:', state.agent.currentEpisode);
}

function endEpisode() {
    if (!state.episodeActive) {
        return;
    }
    
    state.episodeActive = false;
    const duration = state.balanceTime;
    
    // Record episode
    state.agent.episodeHistory.push({
        episode: state.agent.currentEpisode,
        reward: state.episodeReward,
        duration: duration,
        timestamp: new Date().toISOString()
    });
    
    // Decay epsilon
    state.agent.decayEpsilon();
    
    // Update performance chart
    updatePerformanceChart();
    updateAnalytics();
    updateUI();
    
    console.log('Episode ended:', {
        episode: state.agent.currentEpisode,
        duration: duration.toFixed(2) + 's',
        reward: state.episodeReward.toFixed(2)
    });
}

function resetRobot() {
    // Send reset command to robot
    sendCommand('push2', '1'); // Settings page trigger
    
    // Reset local state
    state.angle = 0;
    state.angularVel = 0;
    state.episodeReward = 0;
    state.balanceTime = 0;
    
    updateUI();
}

// ============================================
// Analytics
// ============================================
function updatePerformanceChart() {
    const history = state.agent.episodeHistory.slice(-20); // Last 20 episodes
    
    state.performanceChart.data.labels = history.map(e => `Ep ${e.episode}`);
    state.performanceChart.data.datasets[0].data = history.map(e => e.duration);
    state.performanceChart.update();
}

function updateAnalytics() {
    const history = state.agent.episodeHistory;
    
    document.getElementById('totalEpisodes').textContent = history.length;
    
    if (history.length > 0) {
        const avgBalance = history.reduce((sum, e) => sum + e.duration, 0) / history.length;
        const bestPerf = Math.max(...history.map(e => e.duration));
        const successCount = history.filter(e => e.duration > 10).length;
        const successRate = (successCount / history.length * 100).toFixed(1);
        
        document.getElementById('avgBalance').textContent = avgBalance.toFixed(1) + 's';
        document.getElementById('bestPerformance').textContent = bestPerf.toFixed(1) + 's';
        document.getElementById('successRate').textContent = successRate + '%';
    }
    
    document.getElementById('qTableSize').textContent = Object.keys(state.agent.qTable).length;
    document.getElementById('explorationRate').textContent = (state.agent.epsilon * 100).toFixed(1) + '%';
    
    // Update episode list
    updateEpisodeList();
}

function updateEpisodeList() {
    const listEl = document.getElementById('episodeList');
    const history = state.agent.episodeHistory.slice(-10).reverse();
    
    if (history.length === 0) {
        listEl.innerHTML = '<div class="empty-state">No episodes recorded yet</div>';
        return;
    }
    
    listEl.innerHTML = history.map(e => `
        <div class="episode-item">
            <span><strong>Episode ${e.episode}</strong></span>
            <span>${e.duration.toFixed(1)}s | Reward: ${e.reward.toFixed(1)}</span>
        </div>
    `).join('');
}

// ============================================
// Model Management
// ============================================
function updateHyperparameters() {
    state.agent.learningRate = parseFloat(document.getElementById('learningRate').value);
    state.agent.discountFactor = parseFloat(document.getElementById('discountFactor').value);
    state.agent.epsilon = parseFloat(document.getElementById('epsilon').value);
    state.agent.epsilonDecay = parseFloat(document.getElementById('epsilonDecay').value);
    state.agent.minEpsilon = parseFloat(document.getElementById('minEpsilon').value);
    
    alert('Hyperparameters updated!');
}

function exportModel() {
    const modelData = state.agent.exportModel();
    const dataStr = JSON.stringify(modelData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qlearning_model_${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
}

function importModel() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                state.agent.importModel(data);
                updateAnalytics();
                updateUI();
                alert('Model imported successfully!');
            } catch (error) {
                alert('Error importing model: ' + error.message);
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

function resetModel() {
    if (confirm('Are you sure you want to reset the Q-Learning model? All training data will be lost.')) {
        state.agent.reset();
        updateAnalytics();
        updateUI();
        clearChart();
        alert('Model reset successfully!');
    }
}

// ============================================
// UI Updates
// ============================================
function updateUI() {
    document.getElementById('trainingMode').textContent = 
        state.trainingMode.charAt(0).toUpperCase() + state.trainingMode.slice(1);
    document.getElementById('episodeCount').textContent = state.agent.currentEpisode;
    document.getElementById('totalReward').textContent = state.episodeReward.toFixed(1);
    document.getElementById('balanceTime').textContent = state.balanceTime.toFixed(1) + 's';
    document.getElementById('modelSize').textContent = 
        `Current size: ${Object.keys(state.agent.qTable).length} states`;
}

// ============================================
// Tab Navigation
// ============================================
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    const tabMap = {
        'monitor': 'monitorTab',
        'training': 'trainingTab',
        'analytics': 'analyticsTab',
        'model': 'modelTab'
    };
    
    document.getElementById(tabMap[tabName]).classList.add('active');
    event.target.classList.add('active');
}

// ============================================
// Robot Communication
// ============================================
function sendCommand(param, value) {
    const url = `http://${CONFIG.robotIP}/?${param}=${value}`;
    fetch(url, { method: 'GET', mode: 'no-cors' })
        .catch(err => console.log('Command failed:', param, value));
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        to { opacity: 0; transform: translate(-50%, -100%) scale(1.5); }
    }
`;
document.head.appendChild(style);

console.log('Q-Learning Training Interface loaded');
console.log('Agent initialized with', Object.keys(state.agent.qTable).length, 'states');
