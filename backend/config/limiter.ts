import { defineConfig, stores } from '@adonisjs/limiter'

/**
 * Counters are kept in memory because the application runs as a single process
 * on top of SQLite. Running several instances requires a shared store.
 */
const limiterConfig = defineConfig({
  default: 'memory',
  stores: {
    memory: stores.memory({}),
  },
})

export default limiterConfig

declare module '@adonisjs/limiter/types' {
  export interface LimitersList extends InferLimiters<typeof limiterConfig> {}
}
