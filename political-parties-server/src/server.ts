import { SERVER_CONFIG } from "./config/server-config";
import indexHtml from '../public/index.html'
import { generateUuid } from "./utils/generate-uuid";
import type { WebSocketData } from "./types";
import { handlerMessage, handlerGetParties } from "./handlers/message.handler";

export const createServer = () => {
    return Bun.serve<WebSocketData>({
        port: SERVER_CONFIG.port,
        routes: {
            '/': indexHtml
        },
        fetch(req, server) {

            // Identificar nuestros clientes
            const clientId = generateUuid()

            const upgrated = server.upgrade(req, {
                data: { clientId }
            })

            // Revisar conexión entre cliente y server
            if (upgrated) return undefined
            return new Response("Error al conectar", { status: 500 });
        },
        websocket: {
            open(ws) {
                console.log(`Cliente conectado: ${ws.data.clientId}`)
                ws.subscribe(SERVER_CONFIG.defautlChannelName)
                
                // Envio de datos de partidos policos al consultar server.
                const responseString = JSON.stringify(handlerGetParties())
                ws.send(responseString)
            },
            message(ws, message : string) {
                const response = handlerMessage(message)
                const responseString = JSON.stringify(response)

                if (response.type === 'ERROR') {
                    ws.send(responseString)
                    return
                }

                if (response.type === 'PARTIES_LIST') {
                    ws.send(responseString)
                    return
                }

                ws.send(responseString)
                ws.publish(SERVER_CONFIG.defautlChannelName, responseString)
            },
            close(ws, code, message) {
                console.log(`Cliente desconectado: ${ws.data.clientId}`)
                ws.unsubscribe(SERVER_CONFIG.defautlChannelName)
            },
        },
    });
}
function handleGetParties() {
    throw new Error("Function not implemented.");
}

