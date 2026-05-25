const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

// Initialize Database structure if file doesn't exist
function initDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      reports: [
        {
          id: "rep-1",
          category: "Collision",
          description: "Minor two-car collision at intersection. Road is partially blocked.",
          severity: "Medium",
          latitude: 37.774929,
          longitude: -122.419416,
          timestamp: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: "rep-2",
          category: "Flat Tyre / Breakdown",
          description: "Stuck on highway shoulder with a ruptured tyre.",
          severity: "Low",
          latitude: 37.785834,
          longitude: -122.406417,
          timestamp: new Date(Date.now() - 7200000).toISOString()
        }
      ],
      contacts: [
        { id: "c-1", name: "National Emergency Services", phone: "911", relation: "Hotline" },
        { id: "c-2", name: "Roadside Breakdown Assistance", phone: "18005550199", relation: "Towing & Recovery" }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

// Read Db utility
function readDb() {
  initDb();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database file, returning fresh template:", error);
    return { reports: [], contacts: [] };
  }
}

// Write Db utility
function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error("Error writing database file:", error);
    return false;
  }
}

initDb();

// --- API ENDPOINTS ---

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'RoadSOS Server is running smoothly' });
});

// 1. Witness Accident Reports (GET & POST)
app.get('/api/reports', (req, res) => {
  const db = readDb();
  res.json(db.reports || []);
});

app.post('/api/reports', (req, res) => {
  const { category, description, severity, latitude, longitude } = req.body;

  if (!category || !description || !severity || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: "Missing required accident details (category, description, severity, coordinates)" });
  }

  const db = readDb();
  const newReport = {
    id: `rep-${Date.now()}`,
    category,
    description,
    severity,
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    timestamp: new Date().toISOString()
  };

  db.reports = db.reports || [];
  db.reports.unshift(newReport); // newest first

  if (writeDb(db)) {
    console.log(`[Witness Incident Logged] Category: ${category}, Severity: ${severity} at [${latitude}, ${longitude}]`);
    res.status(201).json(newReport);
  } else {
    res.status(500).json({ error: "Failed to persist witness accident report on server." });
  }
});

// 2. Emergency Contact Synchronization (GET & POST)
app.get('/api/contacts', (req, res) => {
  const db = readDb();
  res.json(db.contacts || []);
});

app.post('/api/contacts', (req, res) => {
  const contactsList = req.body;

  if (!Array.isArray(contactsList)) {
    return res.status(400).json({ error: "Payload must be a list of emergency contacts" });
  }

  const db = readDb();
  db.contacts = contactsList;

  if (writeDb(db)) {
    console.log(`[Sync Contacts] Emergency contacts synchronized. Count: ${contactsList.length}`);
    res.json({ success: true, count: contactsList.length });
  } else {
    res.status(500).json({ error: "Failed to sync emergency contacts." });
  }
});

// 3. SOS Alert / FCM Push Notification simulation trigger
app.post('/api/sos', (req, res) => {
  const { latitude, longitude, contacts, timestamp, source } = req.body;

  console.log("=================================================");
  console.log(`🚨🚨🚨 SOS ALARM TRIGGERED 🚨🚨🚨`);
  console.log(`Source: ${source || 'UNKNOWN SYSTEM TRIGGER'}`);
  console.log(`Timestamp: ${timestamp || new Date().toISOString()}`);
  console.log(`Coordinates: Latitude ${latitude}, Longitude ${longitude}`);
  console.log(`Google Maps Location Link: https://maps.google.com/?q=${latitude},${longitude}`);
  console.log(`Contact Broadcast Recipient Count: ${(contacts && contacts.length) || 0}`);
  
  if (contacts && contacts.length > 0) {
    console.log("Notifying Contacts via Simulated SMS Broadcast Channels:");
    contacts.forEach(contact => {
      console.log(` -> SMS to ${contact.name} (${contact.phone}): "HELP! RoadSOS alert active at: https://maps.google.com/?q=${latitude},${longitude}"`);
    });
  }
  
  console.log("🔥 [PUSH NOTIFICATION] Simulating FCM Broadcast Payload sending...");
  console.log("FCM Payload Details: ", JSON.stringify({
    to: "/topics/emergency-response",
    priority: "high",
    notification: {
      title: "RoadSOS Emergency Alert Broadcasted",
      body: `Live SOS coordinates locked at [${latitude}, ${longitude}]. Emergency response required.`,
      sound: "default",
      android_channel_id: "emergency-channel"
    },
    data: { latitude, longitude, timestamp }
  }, null, 2));
  console.log("=================================================");

  res.json({
    success: true,
    message: "SOS alert received on central backend. Simulation of SMS broadcasts and FCM push notifications completed.",
    broadcastRef: `sos-${Date.now()}`
  });
});

app.listen(PORT, () => {
  console.log(`🚀 RoadSOS server running on http://localhost:${PORT}`);
  console.log(`📁 Local JSON database loaded at ${DB_FILE}`);
});
