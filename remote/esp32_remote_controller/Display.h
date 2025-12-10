/*
 * Display.h - OLED Display Handler for ESP32 Remote
 * Shows status, joystick values, battery, and connection info
 * 
 * Requires: Adafruit SSD1306 and Adafruit GFX libraries
 * Install via Arduino Library Manager:
 * - Adafruit SSD1306
 * - Adafruit GFX Library
 */

#ifndef DISPLAY_H
#define DISPLAY_H

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1
#define SCREEN_ADDRESS 0x3C

class Display {
private:
  Adafruit_SSD1306 display;
  bool hasDisplay;
  String actionMessage;
  unsigned long actionMessageTime;
  
  float lastThrottle;
  float lastSteering;
  float lastBattery;
  bool lastConnection;
  
public:
  Display() 
    : display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET),
      hasDisplay(false), actionMessage(""), actionMessageTime(0),
      lastThrottle(0.5), lastSteering(0.5), lastBattery(0.0), lastConnection(false) {}
  
  bool begin() {
    if (!display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
      Serial.println("SSD1306 allocation failed - continuing without display");
      hasDisplay = false;
      return false;
    }
    
    hasDisplay = true;
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    Serial.println("Display initialized");
    return true;
  }
  
  void showBootScreen() {
    if (!hasDisplay) return;
    
    display.clearDisplay();
    display.setTextSize(2);
    display.setCursor(10, 10);
    display.println("ESP32");
    display.setTextSize(1);
    display.setCursor(15, 30);
    display.println("Robot Remote");
    display.setCursor(20, 45);
    display.println("Booting...");
    display.display();
  }
  
  void showStatus(const char* line1, const char* line2) {
    if (!hasDisplay) return;
    
    display.clearDisplay();
    display.setTextSize(1);
    display.setCursor(0, 20);
    display.println(line1);
    display.setCursor(0, 35);
    display.println(line2);
    display.display();
  }
  
  void updateJoystick(float throttle, float steering) {
    lastThrottle = throttle;
    lastSteering = steering;
  }
  
  void updateBattery(float voltage) {
    lastBattery = voltage;
  }
  
  void updateConnection(bool connected) {
    lastConnection = connected;
  }
  
  void showAction(const char* message) {
    actionMessage = message;
    actionMessageTime = millis();
  }
  
  void update() {
    if (!hasDisplay) return;
    
    display.clearDisplay();
    
    // Header: Connection status
    display.setTextSize(1);
    display.setCursor(0, 0);
    if (lastConnection) {
      display.print("CONN");
      // Draw signal icon
      display.fillRect(30, 2, 2, 4, SSD1306_WHITE);
      display.fillRect(33, 1, 2, 5, SSD1306_WHITE);
      display.fillRect(36, 0, 2, 6, SSD1306_WHITE);
    } else {
      display.print("NO CONN");
      display.drawRect(30, 2, 8, 4, SSD1306_WHITE);
      display.drawLine(30, 2, 38, 6, SSD1306_WHITE);
    }
    
    // Battery voltage (top right)
    display.setCursor(85, 0);
    display.print(lastBattery, 1);
    display.print("V");
    
    // Draw battery icon
    display.drawRect(110, 1, 16, 6, SSD1306_WHITE);
    display.fillRect(126, 3, 2, 2, SSD1306_WHITE);
    int battPercent = map(lastBattery * 10, 65, 84, 0, 14);
    if (battPercent > 0) {
      display.fillRect(111, 2, battPercent, 4, SSD1306_WHITE);
    }
    
    // Divider line
    display.drawLine(0, 10, 127, 10, SSD1306_WHITE);
    
    // Joystick values
    display.setTextSize(1);
    display.setCursor(0, 15);
    display.print("Throttle:");
    int throttlePercent = (int)((lastThrottle - 0.5) * 200);
    display.setCursor(70, 15);
    if (throttlePercent >= 0) display.print("+");
    display.print(throttlePercent);
    display.print("%");
    
    display.setCursor(0, 25);
    display.print("Steering:");
    int steeringPercent = (int)((lastSteering - 0.5) * 200);
    display.setCursor(70, 25);
    if (steeringPercent >= 0) display.print("+");
    display.print(steeringPercent);
    display.print("%");
    
    // Visual joystick indicator
    drawJoystickIndicator(64, 48, lastSteering, lastThrottle);
    
    // Action message (temporary, 2 seconds)
    if (actionMessage.length() > 0) {
      unsigned long elapsed = millis() - actionMessageTime;
      if (elapsed < 2000) {
        display.fillRect(0, 54, 128, 10, SSD1306_WHITE);
        display.setTextColor(SSD1306_BLACK);
        display.setCursor(5, 56);
        display.print(actionMessage);
        display.setTextColor(SSD1306_WHITE);
      } else {
        actionMessage = "";
      }
    }
    
    display.display();
  }
  
  void drawJoystickIndicator(int centerX, int centerY, float x, float y) {
    // Draw outer circle
    display.drawCircle(centerX, centerY, 12, SSD1306_WHITE);
    
    // Draw center cross
    display.drawLine(centerX - 3, centerY, centerX + 3, centerY, SSD1306_WHITE);
    display.drawLine(centerX, centerY - 3, centerX, centerY + 3, SSD1306_WHITE);
    
    // Draw joystick position
    int posX = centerX + (int)((x - 0.5) * 20);
    int posY = centerY - (int)((y - 0.5) * 20);
    display.fillCircle(posX, posY, 3, SSD1306_WHITE);
  }
};

#endif
