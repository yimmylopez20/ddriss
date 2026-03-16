# WEB-APP-BODEGAS-DDRISS
Web App que se conecta a la  **API-BODEGAS-DDRISS**
---
## 👨‍💻 Autores

| Nombre              | Rol               | 
|---------------------|------------------|
| Sebastián Rocop     | Backend Developer | 
| Constanza Cifuentes | Backend Developer | 
| Jose Lopez          | Frontend Developer | 

## 🚀 Comenzando

Requerimientos del sistema:

- [Node.js 20.16.0](https://nodejs.org/en) o posterior.
- [Turborepo 2.1.1](https://turbo.build/repo/docs/getting-started/installation)
- [pnpm - package manager 9.9.0](https://pnpm.io/installation#using-npm) (Recomendado). [Turborepo packageManager](https://turbo.build/repo/docs/getting-started/support-policy)

**Tuborepo**: Para una instalación rápida, ejecuta el siguiente comando; instalará Turbo globalmente en tu sistema.

```bash
npm install -g turbo
```
## 🔧 Configurar el entorno de trabajo
- 1 Desde la raíz de tu monorepo (donde está el turbo.json), ejecuta:

  ```` cd apps/isomorphic ````
- 2 En esa carpeta, debería existir un archivo llamado .env.local.sample o .env.example.

  ``` cp .env.local.sample .env.local```
- 3 Completa las variables así

````env
NEXT_PUBLIC_GOOGLE_MAP_API_KEY="TU_API_KEY_DE_GOOGLE_MAPS"

NEXTAUTH_SECRET="UOagWd9s7HFcayKPmCEOMEDDsT5AnHlqpVtkXcTxT9"

NEXTAUTH_URL="http://localhost:3000"

GOOGLE_CLIENT_ID="TU_CLIENT_ID_DE_GOOGLE"
GOOGLE_CLIENT_SECRET="TU_CLIENT_SECRET_DE_GOOGLE"
```` 

## 🧩 Iniciar el servidor de desarrollo

#### Setup environment variables in every workspace `.env` file. You can find the `.env.example` file in the root of every workspace.

Para iniciar el servidor de desarrollo localmente, ejecuta los siguientes comandos:

```bash
pnpm install

pnpm run dev

```

Para generar la build local y visualizarla en ejecución, usa:

```bash
pnpm run build

pnpm run start

```

