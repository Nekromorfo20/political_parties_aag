import { createContext, useCallback, useEffect, useState, type ReactNode } from "react"

type ConnectionStatus =
    'connecting' |
    'connected' |
    'disconnected' |
    'error'

type SendType =
    'GET_PARTIES' |
    'ADD_PARTY' |
    'UPDATE_PARTY' |
    'DELETE_PARTY' |
    'INCREMENT_VOTES' |
    'DECREMENT_VOTES'

type ResponseType =
    'PARTIES_LIST' |
    'PARTY_ADDED' |
    'PARTY_UPDATED' |
    'PARTY_DELETED' |
    'VOTES_UPDATED' |
    'ERROR'

export interface SocketMessage {
    type : SendType
    payload : unknown
}

export interface SocketResponse {
    type : ResponseType
    payload : unknown
}

interface WebSocketContextstate {
    status : ConnectionStatus
    lastMessage : SocketResponse | null
    send : (message : SocketMessage) => void
}

export const WebSocketContext = createContext({} as WebSocketContextstate)

interface Props {
    children : ReactNode
    url : string
}

export const WebSocketProvider = ({ children, url } : Props ) => {
    const [status, setStatus] = useState<ConnectionStatus>('connecting')
    const [socket, setSocket] = useState<WebSocket | null>(null)
    const [lastMessage, setLastMessage] = useState<SocketResponse | null>(null)

    // Funcion para instanciar conexión WebSockets y manejo de eventos "open", "close", "error"
    const connect = useCallback(() => {
        const ws = new WebSocket(url)

        ws.addEventListener('open', () => {
            setSocket(ws)
            setStatus('connected')
        })

        ws.addEventListener('close', () => {
            setSocket(null)
            setStatus('disconnected')
        })

        ws.addEventListener('error', (event) => {
            console.log({ customError: event})
        })

        ws.addEventListener('message', (event) => {
            const message = JSON.parse(event.data)
            setLastMessage(message)
            console.log(message)
        })

        return ws

    }, [url])

    const send = (message : SocketMessage) => {
        if (!socket) throw new Error('Socket not connected')
        if(status !== 'connected') throw new Error('Socket not connected (status)')
        
        const jsonMessage = JSON.stringify(message)
        socket.send(jsonMessage)
    }

    // Función de conexión inicial WebSocket
    useEffect(() => {
        const ws = connect()

        return () => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.close()
            }
        }
    }, [connect])

    // Funcion básica de re-conexión WebSocket
    useEffect(() => {
        let interval : ReturnType<typeof setInterval>
        if (status === 'disconnected') {
            interval = setInterval(() => {
                console.log('Reconnecting every 2 second...')
                connect()
            }, 2000)
        }
        return () => {
            if(interval) {
                clearInterval(interval)
            }
        }
    }, [status, connect])

    return (
        <WebSocketContext
            value={{
                status: status,
                lastMessage: lastMessage,
                send: send
            }}
        >
            {children}
        </WebSocketContext>
    )
}