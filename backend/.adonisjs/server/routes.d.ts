import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'health': { paramsTuple?: []; params?: {} }
    'docs.docs.show': { paramsTuple?: []; params?: {} }
    'docs.docs.document': { paramsTuple?: []; params?: {} }
    'docs.docs.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.update': { paramsTuple?: []; params?: {} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.update': { paramsTuple?: []; params?: {} }
    'profile.profile.update_password': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'profile.sessions.index': { paramsTuple?: []; params?: {} }
    'profile.sessions.destroy_all': { paramsTuple?: []; params?: {} }
    'profile.sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.users.index': { paramsTuple?: []; params?: {} }
    'users.users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.users.store': { paramsTuple?: []; params?: {} }
    'users.users.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.store': { paramsTuple?: []; params?: {} }
    'clients.clients.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.index': { paramsTuple?: []; params?: {} }
    'products.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.store': { paramsTuple?: []; params?: {} }
    'products.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.index': { paramsTuple?: []; params?: {} }
    'orders.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.store': { paramsTuple?: []; params?: {} }
    'orders.orders.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.summary': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'health': { paramsTuple?: []; params?: {} }
    'docs.docs.show': { paramsTuple?: []; params?: {} }
    'docs.docs.document': { paramsTuple?: []; params?: {} }
    'docs.docs.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.sessions.index': { paramsTuple?: []; params?: {} }
    'users.users.index': { paramsTuple?: []; params?: {} }
    'users.users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.index': { paramsTuple?: []; params?: {} }
    'products.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.index': { paramsTuple?: []; params?: {} }
    'orders.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.summary': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'health': { paramsTuple?: []; params?: {} }
    'docs.docs.show': { paramsTuple?: []; params?: {} }
    'docs.docs.document': { paramsTuple?: []; params?: {} }
    'docs.docs.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.sessions.index': { paramsTuple?: []; params?: {} }
    'users.users.index': { paramsTuple?: []; params?: {} }
    'users.users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.index': { paramsTuple?: []; params?: {} }
    'products.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.index': { paramsTuple?: []; params?: {} }
    'orders.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.summary': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.update': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'users.users.store': { paramsTuple?: []; params?: {} }
    'clients.clients.store': { paramsTuple?: []; params?: {} }
    'clients.clients.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.store': { paramsTuple?: []; params?: {} }
    'products.products.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.store': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'profile.profile.update': { paramsTuple?: []; params?: {} }
    'users.users.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.orders.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'profile.profile.update_password': { paramsTuple?: []; params?: {} }
    'clients.clients.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'profile.sessions.destroy_all': { paramsTuple?: []; params?: {} }
    'profile.sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}