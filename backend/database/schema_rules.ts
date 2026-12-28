import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

const typeImport = (source: string, typeImports: string[]) => [{ source, typeImports }]

const orderStatus = {
  tsType: 'OrderStatus',
  decorators: [{ name: '@column' }],
  imports: typeImport('#services/order_status', ['OrderStatus']),
}

export default {
  tables: {
    users: {
      columns: {
        role: {
          tsType: 'UserRole',
          decorators: [{ name: '@column' }],
          imports: typeImport('#policies/permissions', ['UserRole']),
        },
      },
    },
    orders: {
      columns: { status: orderStatus },
    },
    order_status_histories: {
      columns: { from_status: orderStatus, to_status: orderStatus },
    },
  },
} satisfies SchemaRules
