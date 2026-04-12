const writeLog = (level, message) => {
  const timestamp = new Date().toISOString();
  const line = `${timestamp} [${level.toUpperCase()}] ${message}`;

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "debug") {
    if (process.env.NODE_ENV === "production") {
      return;
    }
    console.debug(line);
    return;
  }

  console.log(line);
};

export const logger = {
  debug: (message) => writeLog("debug", message),
  info: (message) => writeLog("info", message),
  warn: (message) => writeLog("warn", message),
  error: (message) => writeLog("error", message),
};
