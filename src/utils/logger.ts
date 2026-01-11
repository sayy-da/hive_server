import winston from "winston";

const logger = winston.createLogger({
  level: "info",

  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),

  defaultMeta: { service: "user-service" },

  transports: [
    // ❌ Errors only
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
    }),

    // ✅ All logs
    new winston.transports.File({
      filename: "logs/combined.log",
    }),
  ],
});

// Console logging only in development
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.simple(),
    })
  );
}

export default logger;
