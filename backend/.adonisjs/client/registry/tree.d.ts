/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  health: typeof routes['health']
  docs: {
    docs: {
      show: typeof routes['docs.docs.show']
      document: typeof routes['docs.docs.document']
      asset: typeof routes['docs.docs.asset']
    }
  }
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
    }
    passwordResets: {
      store: typeof routes['auth.password_resets.store']
      update: typeof routes['auth.password_resets.update']
    }
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
      update: typeof routes['profile.profile.update']
      updatePassword: typeof routes['profile.profile.update_password']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
    sessions: {
      index: typeof routes['profile.sessions.index']
      destroyAll: typeof routes['profile.sessions.destroy_all']
      destroy: typeof routes['profile.sessions.destroy']
    }
  }
  users: {
    users: {
      index: typeof routes['users.users.index']
      show: typeof routes['users.users.show']
      store: typeof routes['users.users.store']
      patch: typeof routes['users.users.patch']
    }
  }
  clients: {
    clients: {
      index: typeof routes['clients.clients.index']
      show: typeof routes['clients.clients.show']
      store: typeof routes['clients.clients.store']
      update: typeof routes['clients.clients.update']
      patch: typeof routes['clients.clients.patch']
      destroy: typeof routes['clients.clients.destroy']
      restore: typeof routes['clients.clients.restore']
    }
  }
  products: {
    products: {
      index: typeof routes['products.products.index']
      show: typeof routes['products.products.show']
      store: typeof routes['products.products.store']
      update: typeof routes['products.products.update']
      patch: typeof routes['products.products.patch']
      updateStatus: typeof routes['products.products.update_status']
      destroy: typeof routes['products.products.destroy']
      restore: typeof routes['products.products.restore']
    }
  }
  orders: {
    orders: {
      index: typeof routes['orders.orders.index']
      show: typeof routes['orders.orders.show']
      history: typeof routes['orders.orders.history']
      store: typeof routes['orders.orders.store']
      updateStatus: typeof routes['orders.orders.update_status']
    }
  }
  dashboard: {
    summary: typeof routes['dashboard.summary']
  }
}
