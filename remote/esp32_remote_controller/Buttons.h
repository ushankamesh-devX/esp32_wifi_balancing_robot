/*
 * Buttons.h - Multi-Button Handler with Debouncing
 * Manages multiple buttons with proper debouncing
 */

#ifndef BUTTONS_H
#define BUTTONS_H

#include <Arduino.h>

class Buttons {
private:
  // Pin assignments
  int servoPin;
  int ledPin;
  int buzzerPin;
  int modePin;
  
  // Button states
  bool servoState;
  bool ledState;
  bool buzzerState;
  bool modeState;
  bool joystickBtnState;
  
  // Previous states for edge detection
  bool servoPrev;
  bool ledPrev;
  bool buzzerPrev;
  bool modePrev;
  bool joystickBtnPrev;
  
  // Debouncing
  unsigned long servoDebounce;
  unsigned long ledDebounce;
  unsigned long buzzerDebounce;
  unsigned long modeDebounce;
  unsigned long joystickBtnDebounce;
  
  const unsigned long DEBOUNCE_DELAY = 50; // ms
  
public:
  Buttons(int servo, int led, int buzzer, int mode)
    : servoPin(servo), ledPin(led), buzzerPin(buzzer), modePin(mode),
      servoState(false), ledState(false), buzzerState(false), modeState(false), joystickBtnState(false),
      servoPrev(false), ledPrev(false), buzzerPrev(false), modePrev(false), joystickBtnPrev(false),
      servoDebounce(0), ledDebounce(0), buzzerDebounce(0), modeDebounce(0), joystickBtnDebounce(0) {}
  
  void begin() {
    // Initialize all button pins with pull-up resistors
    pinMode(servoPin, INPUT_PULLUP);
    pinMode(ledPin, INPUT_PULLUP);
    pinMode(buzzerPin, INPUT_PULLUP);
    pinMode(modePin, INPUT_PULLUP);
    
    Serial.println("Buttons initialized");
  }
  
  void update() {
    unsigned long currentTime = millis();
    
    // Update servo button
    bool servoReading = (digitalRead(servoPin) == LOW);
    if (servoReading != servoPrev) {
      servoDebounce = currentTime;
    }
    if ((currentTime - servoDebounce) > DEBOUNCE_DELAY) {
      servoState = servoReading;
    }
    servoPrev = servoReading;
    
    // Update LED button
    bool ledReading = (digitalRead(ledPin) == LOW);
    if (ledReading != ledPrev) {
      ledDebounce = currentTime;
    }
    if ((currentTime - ledDebounce) > DEBOUNCE_DELAY) {
      if (ledReading && !ledState) {
        // Rising edge detected
        ledState = true;
      } else if (!ledReading) {
        ledState = false;
      }
    }
    ledPrev = ledReading;
    
    // Update buzzer button
    bool buzzerReading = (digitalRead(buzzerPin) == LOW);
    if (buzzerReading != buzzerPrev) {
      buzzerDebounce = currentTime;
    }
    if ((currentTime - buzzerDebounce) > DEBOUNCE_DELAY) {
      if (buzzerReading && !buzzerState) {
        // Rising edge detected
        buzzerState = true;
      } else if (!buzzerReading) {
        buzzerState = false;
      }
    }
    buzzerPrev = buzzerReading;
    
    // Update mode button
    bool modeReading = (digitalRead(modePin) == LOW);
    if (modeReading != modePrev) {
      modeDebounce = currentTime;
    }
    if ((currentTime - modeDebounce) > DEBOUNCE_DELAY) {
      if (modeReading && !modeState) {
        // Rising edge detected
        modeState = true;
      } else if (!modeReading) {
        modeState = false;
      }
    }
    modePrev = modeReading;
  }
  
  // Servo button - returns true while held
  bool isServoPressed() {
    return servoState;
  }
  
  bool servoWasPressed() {
    return servoPrev;
  }
  
  // LED button - returns true on press (edge triggered)
  bool isLEDPressed() {
    if (ledState) {
      ledState = false; // Clear state after reading
      return true;
    }
    return false;
  }
  
  // Buzzer button - returns true on press (edge triggered)
  bool isBuzzerPressed() {
    if (buzzerState) {
      buzzerState = false; // Clear state after reading
      return true;
    }
    return false;
  }
  
  // Mode button - returns true on press (edge triggered)
  bool isModePressed() {
    if (modeState) {
      modeState = false; // Clear state after reading
      return true;
    }
    return false;
  }
  
  // Joystick button - returns true on press (edge triggered)
  bool isJoystickBtnPressed() {
    if (joystickBtnState) {
      joystickBtnState = false; // Clear state after reading
      return true;
    }
    return false;
  }
  
  void setJoystickBtnState(bool pressed) {
    if (pressed && !joystickBtnPrev) {
      joystickBtnState = true;
    }
    joystickBtnPrev = pressed;
  }
};

#endif
