const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const end = process.hrtime.bigint();
    const ms = Number(end - start) / 1000000;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${ms} ms]`);
  });
  next();
};

module.exports = requestLogger;
