import app from "./app.js";
import config from "./config.js";
import { syncResumeIndex } from "./services/resumeIndex.service.js";

const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`Server running on port ${config.port} 🚀`);

  // if (config.indexOnStartup && config.mongoUri) {
  //   syncResumeIndex()
  //     .then((result) => console.log("Resume index sync complete:", result))
  //     .catch((error) =>
  //       console.error("Resume index sync failed:", error.message),
  //     );
  // }
});

function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("SIGINT", () => shutdown("SIGINT"));
