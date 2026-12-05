import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { readEnv } from './config/env.js';
import { createServer } from 'node:http';
import { attachSockets } from './sockets/index.js';

async function start() {
  let env;

  try {
    env = readEnv();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  try {
    await connectDatabase(env.MONGODB_URI, env.DNS_SERVERS);
  } catch (error) {
    console.error(`MongoDB connection failed (${error.name}).`);
    process.exitCode = 1;
    return;
  }

  const server = createServer(createApp({
    corsOrigins: env.CORS_ORIGINS,
    trustProxyHops: env.TRUST_PROXY_HOPS,
  }));
  attachSockets(server, env.CORS_ORIGINS);

  server.listen(env.PORT, env.HOST, () => {
    console.log(`Friends API listening on http://${env.HOST}:${env.PORT}/api/v1`);
  });

  server.on('error', async error => {
    console.error(`HTTP server failed to start (${error.code ?? error.name}).`);
    process.exitCode = 1;
    await mongoose.disconnect();
  });
}

await start();
