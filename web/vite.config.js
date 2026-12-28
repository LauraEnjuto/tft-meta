import path from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'

/**
 * /api/player for the player search and /api/boards for the board editor. They run in this Node
 * process, so the Riot key in .env never reaches the browser. Loaded on first use (Node runs the
 * .ts files itself).
 */
function localApi()
{
    const load = (name) => import(pathToFileURL(path.resolve(import.meta.dirname, `../collector/${name}.ts`)).href)
    const handle = async (req, res, next) =>
    {
        if(!req.url?.startsWith('/api/'))
            return next()
        const { boardsMiddleware } = await load('boards')
        const { playerMiddleware } = await load('player')
        boardsMiddleware(req, res, () => playerMiddleware(req, res, next))
    }
    return {
        name: 'local-api',
        configureServer: (server) => { server.middlewares.use(handle) },
        configurePreviewServer: (server) => { server.middlewares.use(handle) }
    }
}

export default ({ mode }) => ({
    root: path.resolve(import.meta.dirname, 'src'),  // index.html lives in src/
    publicDir: mode === 'demo' ? '../demo-public/' : '../public/',  // data + icons served as-is
    base: './',
    server:
    {
        host: true,
        open: true
    },
    build:
    {
        outDir: mode === 'demo' ? '../dist-demo' : '../dist',
        emptyOutDir: true,
        sourcemap: mode !== 'demo'
    },
    plugins:
    [
        react(),
        mode !== 'demo' && localApi()
    ]
})
