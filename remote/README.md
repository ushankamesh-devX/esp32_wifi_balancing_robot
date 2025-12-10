# ESP32 WiFi Remote Controller for Balancing Robot

A complete wireless remote control solution using ESP32 with joystick, buttons, and OLED display.

## 📋 Table of Contents
- [Features](#features)
- [Required Components](#required-components)
- [Wiring Diagram](#wiring-diagram)
- [Pin Configuration](#pin-configuration)
- [Installation Steps](#installation-steps)
- [Configuration](#configuration)
- [Usage](#usage)
- [Troubleshooting](#troubleshooting)

---

## ✨ Features

- **Dual-axis analog joystick** for smooth movement control
- **4 Function buttons**: Servo arm, LED toggle, Buzzer, Mode switch
- **OLED display** showing:
  - WiFi connection status
  - Battery voltage
  - Joystick position
  - Real-time feedback
- **Low latency** WiFi communication (50ms update rate)
- **Battery monitoring** with voltage display
- **Auto-reconnect** if connection is lost

---

## 🛒 Required Components

### Essential Components:
1. **ESP32 Development Board** (30-pin recommended)
2. **Analog Joystick Module** (2-axis with button)
   - Example: PS2/Xbox style analog joystick
3. **4x Push Buttons** (tactile switches)
4. **0.96" OLED Display** (128x64, I2C, SSD1306)
5. **Breadboard** or custom PCB
6. **Jumper wires**
7. **Power source**:
   - Option A: 2x 18650 Li-ion batteries (7.4V) + step-down converter to 5V
   - Option B: USB power bank
   - Option C: 9V battery + step-down converter

### Optional Components:
- **10K Ohm resistors** (if buttons don't have pull-ups)
- **Voltage divider resistors** for battery monitoring (2x 100K Ohm)
- **Enclosure/Case** for the remote
- **LED indicators** for visual feedback

---

## 🔌 Wiring Diagram

### Pin Configuration Summary

| Component | ESP32 Pin | Notes |
|-----------|-----------|-------|
| **Joystick X-axis** | GPIO 34 | ADC input |
| **Joystick Y-axis** | GPIO 35 | ADC input |
| **Joystick Button** | GPIO 32 | With pull-up |
| **Servo Button** | GPIO 25 | With pull-up |
| **LED Button** | GPIO 26 | With pull-up |
| **Buzzer Button** | GPIO 27 | With pull-up |
| **Mode Button** | GPIO 14 | With pull-up |
| **Battery Monitor** | GPIO 36 (VP) | Through voltage divider |
| **OLED SDA** | GPIO 21 | I2C Data |
| **OLED SCL** | GPIO 22 | I2C Clock |
| **OLED VCC** | 3.3V | Power |
| **OLED GND** | GND | Ground |

### Detailed Wiring Instructions

#### 1. Analog Joystick Module
```
Joystick          ESP32
────────          ─────
VCC      ──────>  3.3V
GND      ──────>  GND
VRx      ──────>  GPIO 34 (X-axis)
VRy      ──────>  GPIO 35 (Y-axis)
SW       ──────>  GPIO 32 (Button)
```

#### 2. Push Buttons
Each button connects between GPIO and GND (ESP32 internal pull-ups enabled).

```
Button            ESP32
──────            ─────
Servo Btn  ─────> GPIO 25 ─┐
LED Btn    ─────> GPIO 26  │ (Other side to GND)
Buzzer Btn ─────> GPIO 27  │
Mode Btn   ─────> GPIO 14 ─┘
```

If using external pull-up resistors:
```
        3.3V
         │
        10K
         │
GPIO ────┴──── Button ──── GND
```

#### 3. OLED Display (I2C)
```
OLED          ESP32
────          ─────
VCC   ─────>  3.3V
GND   ─────>  GND
SDA   ─────>  GPIO 21
SCL   ─────>  GPIO 22
```

#### 4. Battery Monitoring (Optional but Recommended)
For batteries above 3.3V, use a voltage divider:

```
Battery+ ──┬─── 100K ───┬─── GPIO 36 (VP)
           │            │
           │           100K
           │            │
Battery- ──┴────────────┴─── GND
```

This divides the voltage in half. Adjust resistor values based on your battery voltage.

**Voltage Divider Calculations:**
- For 7.4V (2S Li-ion): Use 100K + 100K (2:1 ratio)
- For 11.1V (3S Li-ion): Use 100K + 47K (≈3:1 ratio)

---

## 📦 Installation Steps

### Step 1: Install Arduino IDE
1. Download and install [Arduino IDE](https://www.arduino.cc/en/software) (v1.8.19 or newer)

### Step 2: Install ESP32 Board Support
1. Open Arduino IDE
2. Go to **File → Preferences**
3. Add this URL to "Additional Board Manager URLs":
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Go to **Tools → Board → Boards Manager**
5. Search for "ESP32" and install "**ESP32 by Espressif Systems**"

### Step 3: Install Required Libraries
Go to **Sketch → Include Library → Manage Libraries** and install:

1. **Adafruit SSD1306** (for OLED display)
2. **Adafruit GFX Library** (graphics library)

Search and click "Install" for each.

### Step 4: Hardware Assembly
1. Connect all components according to the wiring diagram above
2. Double-check all connections
3. Ensure proper power supply (recommended: 5V, 1A minimum)

### Step 5: Upload Code
1. Open `esp32_remote_controller.ino` in Arduino IDE
2. Select your board:
   - **Tools → Board → ESP32 Arduino → ESP32 Dev Module**
3. Select the correct COM port:
   - **Tools → Port → (Your ESP32 COM port)**
4. Configure upload settings (if needed):
   - Upload Speed: **921600**
   - Flash Frequency: **80MHz**
   - Flash Mode: **QIO**
   - Flash Size: **4MB**
5. Click **Upload** button (→)

### Step 6: Monitor Serial Output
1. Open **Tools → Serial Monitor**
2. Set baud rate to **115200**
3. You should see initialization messages

---

## ⚙️ Configuration

### 1. Change Robot IP Address
Edit `esp32_remote_controller.ino`:
```cpp
const char* ROBOT_IP = "192.168.1.3";  // Change to your robot's IP
```

### 2. Change WiFi Credentials
Edit `WiFiComm.h`:
```cpp
const char* ssid = "ESP32_Robot";      // Robot's WiFi SSID
const char* password = "12345678";      // Robot's WiFi password
```

### 3. Adjust Update Rate
Edit `esp32_remote_controller.ino`:
```cpp
#define UPDATE_INTERVAL   50   // Milliseconds (lower = faster, more traffic)
```
- 50ms = 20 updates/second (recommended)
- 100ms = 10 updates/second (lower bandwidth)

### 4. Adjust Joystick Deadzone
Edit `esp32_remote_controller.ino`:
```cpp
#define DEADZONE         0.1   // 10% deadzone (0.0 - 0.5)
```

### 5. Calibrate Battery Voltage
Edit `esp32_remote_controller.ino` in `readBatteryVoltage()`:
```cpp
float voltage = (adcValue / 4095.0) * 3.3 * 2.0;  // Adjust multiplier
```
- For 2:1 voltage divider: multiply by **2.0**
- For 3:1 voltage divider: multiply by **3.0**

---

## 🎮 Usage

### Power On Sequence
1. **Turn on the robot first** (ensure WiFi AP is active)
2. **Power on the remote controller**
3. Remote will automatically connect (takes ~5-10 seconds)
4. OLED display shows "Connected!" when ready

### Controls

#### Joystick
- **Up/Down**: Robot throttle (forward/backward tilt)
- **Left/Right**: Robot steering
- **Center**: Robot stops/balances

#### Buttons
- **Servo Button** (GPIO 25): Hold to activate servo arm
- **LED Button** (GPIO 26): Toggle robot LED on/off
- **Buzzer Button** (GPIO 27): Test buzzer sound
- **Mode Button** (GPIO 14): Switch between Normal/PRO mode

### Display Information
- **Top Left**: Connection status
- **Top Right**: Battery voltage
- **Middle**: Throttle and steering percentages
- **Bottom**: Visual joystick position indicator
- **Bottom Bar**: Action messages (temporary)

---

## 🔧 Troubleshooting

### Problem: Remote won't connect to robot

**Solutions:**
1. Verify robot WiFi is turned on and broadcasting
2. Check SSID and password in `WiFiComm.h`
3. Ensure robot is in AP mode (Access Point)
4. Check robot IP address matches `ROBOT_IP` constant
5. Move remote closer to robot (WiFi range issue)

**Test:**
```cpp
// Add this to setup() for debugging
Serial.println(WiFi.localIP());  // Should show IP like 192.168.1.x
```

### Problem: Joystick not centered properly

**Solution:**
Recalibrate the joystick:
1. Ensure joystick is physically centered when powering on
2. Or call `joystick.calibrateCenter()` in setup after delay
3. Check analog readings in serial monitor:
```cpp
Serial.print("X: "); Serial.print(analogRead(34));
Serial.print(" Y: "); Serial.println(analogRead(35));
```

### Problem: OLED display not working

**Solutions:**
1. Check I2C address (use I2C scanner sketch)
   - Common addresses: 0x3C or 0x3D
2. Verify SDA/SCL connections
3. Try different I2C pins if needed
4. Add pull-up resistors (4.7K) on SDA/SCL lines
5. Remote will work without display, but you'll have no visual feedback

### Problem: Buttons not responding

**Solutions:**
1. Check button wiring (GPIO to GND when pressed)
2. Verify pins in code match your wiring
3. Add external pull-up resistors if needed
4. Test with serial debug:
```cpp
Serial.println(digitalRead(25));  // Should print 1 (HIGH) when not pressed
```

### Problem: Robot not responding to commands

**Solutions:**
1. Check robot web interface works (test with browser)
2. Verify command format matches robot expectations
3. Monitor serial output for failed commands
4. Test with shorter WiFi distance
5. Reduce `UPDATE_INTERVAL` if commands seem delayed

### Problem: Incorrect battery voltage reading

**Solutions:**
1. Verify voltage divider resistor values
2. Measure actual battery voltage with multimeter
3. Adjust multiplier in `readBatteryVoltage()`
4. Check ADC pin connection (GPIO 36/VP)

### Problem: Erratic joystick behavior

**Solutions:**
1. Add capacitors (0.1µF) between VCC and GND on joystick
2. Use shorter wires for analog connections
3. Increase `SMOOTH_SAMPLES` in `Joystick.h`
4. Check power supply stability (needs clean 3.3V)

---

## 📊 Power Consumption

Typical current draw:
- ESP32: ~80-160mA (with WiFi active)
- OLED Display: ~20mA
- Joystick: ~5mA
- **Total**: ~100-190mA

**Battery Life Estimates:**
- 2000mAh battery: ~10-20 hours
- 5000mAh power bank: ~25-50 hours

---

## 🚀 Advanced Features

### Add Vibration Feedback
Connect a vibration motor to GPIO 4 with transistor:
```cpp
#define VIBRATION_PIN 4
pinMode(VIBRATION_PIN, OUTPUT);
// Vibrate on low battery or connection lost
digitalWrite(VIBRATION_PIN, HIGH);
delay(200);
digitalWrite(VIBRATION_PIN, LOW);
```

### Add Status LEDs
```cpp
#define LED_POWER  GPIO 2   // Power indicator
#define LED_WIFI   GPIO 4   // WiFi status
#define LED_BATT   GPIO 5   // Low battery warning
```

### Save Settings to EEPROM
Store robot IP and calibration:
```cpp
#include <EEPROM.h>
EEPROM.begin(512);
EEPROM.writeString(0, robotIP);
EEPROM.commit();
```

---

## 📝 Notes

1. **Pin Selection**: GPIO 34-39 are input-only, perfect for analog joystick
2. **Power**: ESP32 needs stable 3.3V for ADC accuracy
3. **WiFi Range**: Typical range ~50-100 meters (open space)
4. **Latency**: ~50-100ms total (includes WiFi + processing)
5. **Joystick Quality**: Use good quality joystick for best performance

---

## 🆘 Support

If you encounter issues:
1. Check serial monitor output (115200 baud)
2. Verify all wiring connections
3. Test components individually
4. Check robot is responding (test with web interface)

---

## 📜 License

This project is open source and available under the MIT License.

---

## ✅ Quick Start Checklist

- [ ] All components acquired
- [ ] Wiring completed and verified
- [ ] Arduino IDE installed
- [ ] ESP32 board support installed
- [ ] Required libraries installed
- [ ] Code uploaded successfully
- [ ] Robot WiFi is active
- [ ] WiFi credentials configured
- [ ] Robot IP address configured
- [ ] Remote connects to robot
- [ ] Joystick controls robot
- [ ] All buttons work
- [ ] Display shows information
- [ ] Battery monitoring works

**Once all checked, you're ready to control your robot! 🎉**
