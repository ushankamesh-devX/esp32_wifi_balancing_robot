# ESP32 Balancing Robot Web Interface

A responsive web application to control your ESP32 WiFi balancing robot.

## Features

- **Virtual Joystick** - Touch/mouse control for movement (forward/backward/left/right)
- **Mode Selection** - Switch between Normal and PRO modes
- **Action Buttons** - Control servo, LED, buzzer
- **PID Tuning** - Real-time adjustment of stability and speed control parameters
- **Angle Calibration** - Calibrate center of gravity offset
- **Connection Status** - Visual indicator of robot connection
- **Responsive Design** - Works on desktop, tablet, and mobile

## How to Use

### Method 1: Direct File Access (Recommended)

1. Open the `web` folder in your file explorer
2. Double-click `index.html` to open in your browser
3. The page will automatically try to connect to the robot

### Method 2: Change Robot IP (If Not Auto-Detected)

If the robot is not at default IP, open browser console (F12) and type:
```javascript
robotControl.setRobotIP()
```
Enter your robot's IP address when prompted.

### Method 3: Serve via Python HTTP Server (Optional)

If you want to access from multiple devices:

```bash
cd web
python -m http.server 8000
```

Then access from any device on same network: `http://YOUR_COMPUTER_IP:8000`

## Robot IP Configuration

The interface automatically detects the robot IP in these scenarios:

1. **Access Point Mode**: Robot creates WiFi `esp32brobot-XXXX`
   - Default IP: `192.168.4.1`
   - Connect to robot's WiFi, then open `index.html`

2. **Station Mode**: Robot connects to your WiFi
   - Find IP from Serial Monitor
   - Access via: `http://ROBOT_IP` (if you put these files on the robot)
   - OR open `index.html` and manually set IP via console

## Controls

### Main Control Page

- **Joystick**: Drag to move robot
  - Up/Down: Forward/Backward (fader1)
  - Left/Right: Steering (fader2)
  - Center: Stop
  
- **Normal/PRO Mode**: Toggle between speed modes
  - Normal: Safer, limited speed
  - PRO: Faster, more aggressive

- **Servo Arm**: Hold button to activate servo
- **Buzzer**: Test buzzer sound
- **LED**: Toggle status LED on/off
- **Settings**: Access PID tuning page

### Settings Page

- **Calibrate Angle**: Calibrate robot's balance point
- **Kp (Proportional)**: Adjust response to angle error (0-2×)
- **Kd (Derivative)**: Adjust damping to reduce oscillations (0-2×)
- **Kp Throttle**: Adjust speed response (0-2×)
- **Ki Throttle**: Adjust drift correction (0-2×)
- **Reset to Defaults**: Restore original PID values

## File Structure

```
web/
├── index.html      - Main HTML structure
├── style.css       - Styling and responsive design
├── script.js       - Control logic and API communication
└── README.md       - This file
```

## Troubleshooting

### Robot Not Connecting?

1. Check Serial Monitor for robot's IP address
2. Verify you're on the same WiFi network (or connected to robot's AP)
3. Open browser console (F12) and check for errors
4. Manually set IP: `robotControl.setRobotIP()`

### Commands Not Working?

1. Check connection status indicator (should be green)
2. Verify robot is powered and code is uploaded
3. Check Serial Monitor for incoming commands
4. Try accessing robot directly: `http://ROBOT_IP/?push4=1`

### Joystick Not Responsive?

1. Refresh the page
2. Try on different browser (Chrome/Firefox recommended)
3. Check if touch events are working on mobile
4. Disable browser zoom/gestures that might interfere

## API Reference

The interface sends HTTP GET requests to control the robot:

```
Movement:
GET /?fader1=0.7    - Forward/backward (0.0-1.0)
GET /?fader2=0.3    - Left/right steering (0.0-1.0)

Actions:
GET /?push1=1       - Servo arm (1=on, 0=off)
GET /?push3=1       - Buzzer test
GET /?push4=1       - LED (1=on, 0=off)
GET /?toggle1=1     - PRO mode (1=on, 0=off)

Settings:
GET /?push2=1       - Enter settings page
GET /?fader3=1.5    - Set Kp multiplier (0.0-2.0)
GET /?fader4=1.2    - Set Kd multiplier (0.0-2.0)
GET /?fader5=0.8    - Set Kp_thr multiplier (0.0-2.0)
GET /?fader6=1.0    - Set Ki_thr multiplier (0.0-2.0)
```

## Customization

### Change Default Robot IP

Edit `script.js`, line 2:
```javascript
robotIP: '192.168.1.100', // Your robot's IP
```

### Adjust Update Rate

Edit `script.js`, line 3:
```javascript
updateInterval: 100, // milliseconds between commands
```

### Modify Colors/Theme

Edit `style.css`:
- Primary color: `#667eea`
- Secondary color: `#764ba2`
- Background gradient: `.container` section

## Browser Compatibility

- ✅ Chrome/Edge (Recommended)
- ✅ Firefox
- ✅ Safari (iOS)
- ✅ Chrome Mobile (Android)
- ⚠️ Internet Explorer (Not supported)

## License

Based on B-Robot by JJROBOTS (GPL v2)
Web interface © 2025

## Credits

- Original B-Robot by JJROBOTS
- ESP32 port by ghmartin77
- Web interface design: 2025
