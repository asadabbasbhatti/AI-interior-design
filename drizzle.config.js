import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './config/schema.js',
  dialect: 'postgresql',
  dbCredentials: {
    url: 'postgresql://neondb_owner:npg_jPJdVvBX1ki3@ep-tiny-mountain-a1xzn12k-pooler.ap-southeast-1.aws.neon.tech/ai-room-redesign?sslmode=require&channel_binding=require'
  },
});
