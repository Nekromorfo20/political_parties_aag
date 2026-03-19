import { createServer } from "./server"

const server = createServer()
console.log(`Server ejecutandose en http://localhost:${server.port}`)
