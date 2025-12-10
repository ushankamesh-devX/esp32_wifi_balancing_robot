/*
 * Joystick.h - Analog Joystick Handler for ESP32
 * Reads and processes dual-axis joystick input
 */

#ifndef JOYSTICK_H
#define JOYSTICK_H

#include <Arduino.h>

class Joystick {
private:
  int pinX;
  int pinY;
  int pinBtn;
  
  int centerX;
  int centerY;
  int minX, maxX;
  int minY, maxY;
  
  float currentX;
  float currentY;
  bool btnPressed;
  bool btnLastState;
  
  // Calibration values
  const int ADC_MIN = 0;
  const int ADC_MAX = 4095;
  const int ADC_CENTER = 2048;
  
  // Smoothing
  const int SMOOTH_SAMPLES = 5;
  int xSamples[5];
  int ySamples[5];
  int sampleIndex;
  
public:
  Joystick(int x, int y, int btn) 
    : pinX(x), pinY(y), pinBtn(btn), 
      centerX(ADC_CENTER), centerY(ADC_CENTER),
      minX(ADC_MIN), maxX(ADC_MAX), minY(ADC_MIN), maxY(ADC_MAX),
      currentX(0.5), currentY(0.5), 
      btnPressed(false), btnLastState(false),
      sampleIndex(0) {
    
    for (int i = 0; i < SMOOTH_SAMPLES; i++) {
      xSamples[i] = ADC_CENTER;
      ySamples[i] = ADC_CENTER;
    }
  }
  
  void begin() {
    pinMode(pinX, INPUT);
    pinMode(pinY, INPUT);
    pinMode(pinBtn, INPUT_PULLUP);
    
    // Calibrate center position
    delay(100);
    calibrateCenter();
    
    Serial.println("Joystick initialized");
    Serial.print("Center X: ");
    Serial.print(centerX);
    Serial.print(", Center Y: ");
    Serial.println(centerY);
  }
  
  void calibrateCenter() {
    // Take average of several readings for center position
    long sumX = 0, sumY = 0;
    int samples = 10;
    
    for (int i = 0; i < samples; i++) {
      sumX += analogRead(pinX);
      sumY += analogRead(pinY);
      delay(10);
    }
    
    centerX = sumX / samples;
    centerY = sumY / samples;
  }
  
  void update() {
    // Read raw values
    int rawX = analogRead(pinX);
    int rawY = analogRead(pinY);
    
    // Apply smoothing
    xSamples[sampleIndex] = rawX;
    ySamples[sampleIndex] = rawY;
    sampleIndex = (sampleIndex + 1) % SMOOTH_SAMPLES;
    
    int smoothX = 0, smoothY = 0;
    for (int i = 0; i < SMOOTH_SAMPLES; i++) {
      smoothX += xSamples[i];
      smoothY += ySamples[i];
    }
    smoothX /= SMOOTH_SAMPLES;
    smoothY /= SMOOTH_SAMPLES;
    
    // Convert to 0.0 - 1.0 range
    // X: 0.0 = full left, 0.5 = center, 1.0 = full right
    // Y: 0.0 = full forward, 0.5 = center, 1.0 = full backward
    
    if (smoothX < centerX) {
      currentX = map(smoothX, minX, centerX, 0, 500) / 1000.0;
    } else {
      currentX = map(smoothX, centerX, maxX, 500, 1000) / 1000.0;
    }
    
    if (smoothY < centerY) {
      currentY = map(smoothY, minY, centerY, 0, 500) / 1000.0;
    } else {
      currentY = map(smoothY, centerY, maxY, 500, 1000) / 1000.0;
    }
    
    // Constrain values
    currentX = constrain(currentX, 0.0, 1.0);
    currentY = constrain(currentY, 0.0, 1.0);
    
    // Read button state
    btnLastState = btnPressed;
    btnPressed = (digitalRead(pinBtn) == LOW);
  }
  
  float getX() {
    return currentX;
  }
  
  float getY() {
    return currentY;
  }
  
  bool isButtonPressed() {
    return btnPressed && !btnLastState;
  }
  
  bool isButtonHeld() {
    return btnPressed;
  }
  
  // Get values in -100 to +100 range for display
  int getXPercent() {
    return (int)((currentX - 0.5) * 200);
  }
  
  int getYPercent() {
    return (int)((currentY - 0.5) * 200);
  }
  
  // Check if joystick is centered
  bool isCentered(float deadzone = 0.1) {
    return (abs(currentX - 0.5) < deadzone && abs(currentY - 0.5) < deadzone);
  }
};

#endif
