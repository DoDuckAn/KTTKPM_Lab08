const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || '192.168.1.100',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  retryStrategy: (times) => Math.min(times * 100, 3000),
  lazyConnect: false,
});

redis.on('connect', () => {
  console.log(`[Redis] Connected to ${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`);
});

redis.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});

module.exports = redis;
