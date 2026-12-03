import { setServers } from 'node:dns';
import mongoose from 'mongoose';

export function connectDatabase(uri, dnsServers = []) {
  if (dnsServers.length > 0) {
    setServers(dnsServers);
  }

  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}
