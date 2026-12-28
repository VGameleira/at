import { randomBytes } from 'node:crypto'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import Client from '#models/client'
import Product from '#models/product'
import User from '#models/user'
import OrderService from '#services/order_service'
import type { OrderStatus } from '#services/order_status'

const ADMIN_EMAIL = 'admin@example.com'

/**
 * Fictitious data for local development. Running it again is harmless: it
 * stops when the demo administrator already exists.
 */
export default class DemoSeeder extends BaseSeeder {
  static environment = ['development', 'test']

  async run() {
    if (await User.findBy('email', ADMIN_EMAIL)) {
      logger.info('Demo data already present, nothing to do')
      return
    }

    const password = env.get('SEED_PASSWORD') ?? randomBytes(9).toString('base64url')

    const [admin, operator] = await User.createMany([
      {
        fullName: 'Administrador Demo',
        email: ADMIN_EMAIL,
        password,
        role: 'ADMIN',
        isActive: true,
      },
      {
        fullName: 'Operadora Demo',
        email: 'operadora@example.com',
        password,
        role: 'OPERATOR',
        isActive: true,
      },
      {
        fullName: 'Operador Demo',
        email: 'operador@example.com',
        password,
        role: 'OPERATOR',
        isActive: true,
      },
    ])

    const clients = await Client.createMany([
      { name: 'Ana Fictícia', phone: '(11) 90000-0001', email: 'ana@example.com' },
      { name: 'Bruno Exemplo', phone: '(21) 90000-0002', email: 'bruno@example.com' },
      { name: 'Carla Modelo', phone: '(31) 90000-0003', email: null },
      { name: 'Padaria Demonstração', phone: '(41) 3000-0004', email: 'padaria@example.com' },
    ])

    const products = await Product.createMany([
      {
        name: 'Hambúrguer artesanal',
        description: 'Pão brioche, 180 g de carne e queijo',
        priceCents: 3290,
        isActive: true,
      },
      { name: 'Batata frita', description: 'Porção de 300 g', priceCents: 1850, isActive: true },
      { name: 'Refrigerante lata', description: null, priceCents: 699, isActive: true },
      { name: 'Suco natural', description: 'Copo de 400 ml', priceCents: 1190, isActive: true },
      { name: 'Sobremesa sazonal', description: null, priceCents: 1575, isActive: true },
    ])

    /** Every order walks through the real state machine */
    const orders: { daysAgo: number; path: OrderStatus[] }[] = [
      { daysAgo: 0, path: [] },
      { daysAgo: 0, path: ['preparing'] },
      { daysAgo: 1, path: ['preparing', 'ready'] },
      { daysAgo: 2, path: ['preparing', 'ready', 'finished'] },
      { daysAgo: 9, path: ['preparing', 'ready', 'finished'] },
      { daysAgo: 35, path: ['preparing', 'ready', 'finished'] },
      { daysAgo: 4, path: ['cancelled'] },
      { daysAgo: 12, path: ['preparing', 'cancelled'] },
    ]
    const orderService = await app.container.make(OrderService)

    for (const [index, { daysAgo, path }] of orders.entries()) {
      const order = await orderService.create(
        {
          clientId: clients[index % clients.length].id,
          items: [
            { productId: products[index % products.length].id, quantity: (index % 3) + 1 },
            { productId: products[(index + 2) % products.length].id, quantity: 2 },
          ],
        },
        operator
      )
      for (const status of path) {
        await orderService.changeStatus(order.id, status, status === 'cancelled' ? admin : operator)
      }

      const createdAt = DateTime.now().minus({ days: daysAgo })
      await order.merge({ createdAt }).save()
      await order
        .related('statusHistory')
        .query()
        .update({ created_at: createdAt.toSQL({ includeOffset: false }) })
    }

    /** Disabled last, as it is used by the orders above */
    await products[4].merge({ isActive: false }).save()

    if (!env.get('SEED_PASSWORD') && !app.inTest) {
      logger.info(`Demo users created with the password: ${password}`)
    }
  }
}
