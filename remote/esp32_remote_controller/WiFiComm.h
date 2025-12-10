/*
 * WiFiComm.h - WiFi Communication Handler for ESP32 Remote
 * Handles connection and command sending to the balancing robot
 */

#ifndef WIFICOMM_H
#define WIFICOMM_H

#include <WiFi.h>
#include <HTTPClient.h>

class WiFiComm {
private:
  String robotIP;
  HTTPClient http;
  bool connected;
  unsigned long lastCheckTime;
  
  // WiFi credentials - Connect to same network as robot
  // Both robot and remote on same WiFi = better range & stability
  const char* ssid = "SLT-Fiber-2.4G";     // Your home WiFi network
  const char* password = "NiYGyN7249";      // Your WiFi password
  
public:
  WiFiComm(const char* ip) : robotIP(ip), connected(false), lastCheckTime(0) {}
  
  bool begin() {
    Serial.println("Connecting to WiFi network...");
    Serial.print("SSID: ");
    Serial.println(ssid);
    
    WiFi.mode(WIFI_STA);
    WiFi.begin(ssid, password);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
      delay(500);
      Serial.print(".");
      attempts++;
    }
    Serial.println();
    
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("WiFi connected!");
      Serial.print("Remote IP: ");
      Serial.println(WiFi.localIP());
      Serial.print("Robot IP: ");
      Serial.println(robotIP);
      Serial.print("Signal: ");
      Serial.print(WiFi.RSSI());
      Serial.println(" dBm");
      connected = true;
      return true;
    } else {
      Serial.println("WiFi connection failed!");
      Serial.println("Check SSID and password in WiFiComm.h");
      connected = false;
      return false;
    }
  }
  
  bool checkConnection() {
    if (WiFi.status() != WL_CONNECTED) {
      connected = false;
      Serial.println("WiFi disconnected! Attempting to reconnect...");
      WiFi.reconnect();
      delay(1000);
      
      if (WiFi.status() == WL_CONNECTED) {
        connected = true;
        Serial.println("Reconnected!");
      }
    } else {
      connected = true;
    }
    return connected;
  }
  
  bool sendCommand(const char* param, float value) {
    if (!connected) return false;
    
    String url = "http://" + robotIP + "/?" + param + "=" + String(value, 2);
    
    http.begin(url);
    http.setTimeout(500); // Reduced timeout for faster response
    http.setReuse(true);  // Reuse connection for speed
    
    int httpCode = http.GET();
    http.end();
    
    if (httpCode > 0) {
      return true;
    } else {
      // Don't spam serial with errors during normal operation
      return false;
    }
  }
  
  bool sendCommand(const char* param, int value) {
    return sendCommand(param, (float)value);
  }
  
  bool isConnected() {
    return connected;
  }
  
  String getRobotIP() {
    return robotIP;
  }
  
  int getSignalStrength() {
    if (WiFi.status() == WL_CONNECTED) {
      return WiFi.RSSI();
    }
    return -100;
  }
};

#endif
