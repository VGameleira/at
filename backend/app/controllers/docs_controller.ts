import { fileURLToPath } from 'node:url'
import type { HttpContext } from '@adonisjs/core/http'
import { openApiDocument } from '#openapi/document'

const SWAGGER_UI = new URL('./', import.meta.resolve('swagger-ui-dist/package.json'))

const PAGE = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AT - Documentação da API</title>
    <link rel="stylesheet" href="/docs/assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/assets/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '/docs/openapi.json', dom_id: '#swagger-ui' })
    </script>
  </body>
</html>`

export default class DocsController {
  async show({ response }: HttpContext) {
    return response.type('html').send(PAGE)
  }

  async document() {
    return openApiDocument
  }

  /** The route only matches the names of the files used by the page */
  async asset({ params, response }: HttpContext) {
    return response.download(fileURLToPath(new URL(params.file, SWAGGER_UI)))
  }
}
