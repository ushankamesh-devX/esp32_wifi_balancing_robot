/*
 * ESP32 WiFi Remote Controller for Balancing Robot
 * 
 * Features:
 * - Dual-axis analog joystick for movement control
 * - Multiple buttons for robot functions (Servo, LED, Buzzer, Mode)
 * - WiFi communication with robot
 * - OLED display for status and battery monitoring
 * - Low latency control updates
 * 
 * Author: Robot Controller Team
 * Date: November 2025
 */

#include "WiFiComm.h"
#include "Joystick.h"
#include "Buttons.h"
#include "Display.h"

// Pin Definitions
#define JOYSTICK_X_PIN    34  // Analog input for X-axis
#define JOYSTICK_Y_PIN    35  // Analog input for Y-axis
#define JOYSTICK_BTN_PIN  32  // Joystick button (optional)

#define BTN_SERVO_PIN     25  // Servo arm button
#define BTN_LED_PIN       26  // LED toggle button
#define BTN_BUZZER_PIN    27  // Buzzer test button
#define BTN_MODE_PIN      14  // Mode switch button (Normal/Pro)

#define BATTERY_PIN       36  // Battery voltage monitoring (VP)

// Display pins (I2C)
#define OLED_SDA          21
#define OLED_SCL          22

// Configuration
#define UPDATE_INTERVAL   20   // Send updates every 20ms (50Hz) - faster response
#define DEADZONE         0.1   // Joystick deadzone (10%)

// Robot IP Address - Must match robot's IP on your WiFi network
// Check robot's serial monitor for its IP when connected to WiFi
const char* ROBOT_IP = "192.168.1.19";  // Update this with your robot's actual IP

// Global Objects
WiFiComm wifiComm(ROBOT_IP);
Joystick joystick(JOYSTICK_X_PIN, JOYSTICK_Y_PIN, JOYSTICK_BTN_PIN);
Buttons buttons(BTN_SERVO_PIN, BTN_LED_PIN, BTN_BUZZER_PIN, BTN_MODE_PIN);
Display display;

// State Variables
unsigned long lastUpdate = 0;
bool isConnected = false;
bool isPro = false;
float batteryVoltage = 0.0;

void setup() {
  Serial.begin(115200);
  Serial.println("\n=== ESP32 Robot Remote Controller ===");
  
  // Initialize components
  display.begin();
  display.showBootScreen();
  
  joystick.begin();
  buttons.begin();
  
  // Connect to robot
  display.showStatus("Connecting...", "");
  isConnected = wifiComm.begin();
  
  if (isConnected) {
    Serial.println("Connected to robot!");
    display.showStatus("Connected!", ROBOT_IP);
    delay(1000);
  } else {
    Serial.println("Failed to connect to robot");
    display.showStatus("No Connection", "Check Robot");
  }
  
  Serial.println("Remote controller ready!");
}

void loop() {
  unsigned long currentTime = millis();
  
  // Update all inputs
  joystick.update();
  buttons.update();
  
  // Check connection status
  if (currentTime - lastUpdate >= 5000) {
    isConnected = wifiComm.checkConnection();
  }
  
  // Send control updates at specified interval
  if (currentTime - lastUpdate >= UPDATE_INTERVAL) {
    lastUpdate = currentTime;
    
    if (isConnected) {
      // Get joystick values (0.0 to 1.0 range)
      float throttle = joystick.getY();
      float steering = joystick.getX();
      
      // Apply deadzone
      if (abs(throttle - 0.5) < DEADZONE) throttle = 0.5;
      if (abs(steering - 0.5) < DEADZONE) steering = 0.5;
      
      // Send both joystick commands quickly
      wifiComm.sendCommand("fader1", throttle);
      wifiComm.sendCommand("fader2", steering);
      
      // Display values
      display.updateJoystick(throttle, steering);
    }
    
    // Update battery reading
    batteryVoltage = readBatteryVoltage();
    display.updateBattery(batteryVoltage);
    display.updateConnection(isConnected);
  }
  
  // Handle button events
  handleButtons();
  
  // Update display
  display.update();
  
  // Very small delay for stability
  delay(1);
}

void handleButtons() {
  // Servo Button (Hold to activate)
  if (buttons.isServoPressed()) {
    if (!buttons.servoWasPressed()) {
      wifiComm.sendCommand("push1", 1);
      display.showAction("Servo ON");
    }
  } else if (buttons.servoWasPressed()) {
    wifiComm.sendCommand("push1", 0);
    display.showAction("Servo OFF");
  }
  
  // LED Button (Toggle)
  if (buttons.isLEDPressed()) {
    static bool ledState = false;
    ledState = !ledState;
    wifiComm.sendCommand("push4", ledState ? 1 : 0);
    display.showAction(ledState ? "LED ON" : "LED OFF");
  }
  
  // Buzzer Button (Momentary)
  if (buttons.isBuzzerPressed()) {
    wifiComm.sendCommand("push3", 1);
    display.showAction("Buzzer!");
  }
  
  // Mode Button (Toggle)
  if (buttons.isModePressed()) {
    isPro = !isPro;
    wifiComm.sendCommand("toggle1", isPro ? 1 : 0);
    display.showAction(isPro ? "PRO Mode" : "Normal Mode");
  }
  
  // Joystick Button (Optional - Calibrate)
  if (buttons.isJoystickBtnPressed()) {
    wifiComm.sendCommand("push2", 1);
    display.showAction("Calibrating...");
    delay(2000);
    display.showAction("Done!");
  }
}

float readBatteryVoltage() {
  // Read battery voltage through voltage divider
  // Assuming voltage divider: 100K and 100K (2:1 ratio)
  // ESP32 ADC: 0-3.3V maps to 0-4095
  // Actual battery voltage = ADC reading * (3.3 / 4095) * 2
  
  int adcValue = analogRead(BATTERY_PIN);
  float voltage = (adcValue / 4095.0) * 3.3 * 2.0;
  
  return voltage;
}
