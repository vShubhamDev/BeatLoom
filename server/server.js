/**
 * What: Entry point of the Node.js application.
 * Why: To bootstrap the HTTP server and Socket.IO together. 
 */

import dotenv from "dotenv";
dotenv.config();

import http from "http";
import app from "./src/app.js";
import { initializeSocket } from "./src/socket/index.js";
import { connectDB } from "./src/config/db.js";

// Diagnostic log for email setup
const emailSet = !!(process.env.EMAIL_USER && (process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD));
console.log(`[BOOT] Email service status: ${emailSet ? 'READY' : 'CREDENTIALS_MISSING'}`);

const PORT = Number(process.env.PORT || 5000);
const httpServer = http.createServer(app);

// Initialize high-precision socket logic (BeatLoom ref)
initializeSocket(httpServer);

// Connect to MongoDB
connectDB();

httpServer.on("error", (error) => {
  if (error?.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Set a different PORT in .env and restart.`,
    );
    process.exit(1);
    return;
  }

  console.error("Failed to start server:", error);
  process.exit(1);
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
