import { messageSchema, type MessageParsed } from "../schemas/websocket-message.scheme"
import { partyService } from "../services/party.service"
import type { WebSocketMessage, WebSocketResponse } from "../types"

// Handler para retornar errores en general
const createErrorResponse = (error : string) : WebSocketResponse => {
    return {
        type: 'ERROR',
        payload: { error: error }
    }
}

// Handler especificos
const handlerAddParty = (payload : MessageParsed['payload']) : WebSocketResponse => {
    if (!payload?.name || !payload?.color || !payload?.borderColor) {
        return createErrorResponse('Name, color and bordercolor are required')
    }

    const newParty = partyService.add(
        payload.name,
        payload.color,
        payload.borderColor
    )

    return {
        type: 'PARTY_ADDED',
        payload: newParty
    }
}

export const handlerGetParties = () : WebSocketResponse => {
    return {
        type: 'PARTIES_LIST',
        payload: partyService.getAll()
    }
}

const handlerUpdateParty = (payload : MessageParsed['payload']) : WebSocketResponse => {
    if (!payload?.id) {
        return createErrorResponse('Party ID is required')
    }

    const updatedParty = partyService.update(payload.id, {
        name: payload.name,
        color: payload.color,
        borderColor: payload.borderColor,
        votes: payload.votes
    })

    if (!updatedParty) {
        return createErrorResponse(`Party with ID ${payload.id} not found`)
    }

    return {
        type: 'PARTY_UPDATED',
        payload: updatedParty
    }
}

const handlerDeleteParty = (payload : MessageParsed['payload']) : WebSocketResponse => {
    if (!payload?.id) {
        return createErrorResponse(`Party ID is required`)
    }

    const deleted = partyService.delete(payload.id)
    if (!deleted) {
        return createErrorResponse(`Party with ID ${payload.id} not found or can't be deleted`)
    }

    return {
        type: 'PARTY_DELETED',
        payload: {
            id: payload.id
        }
    }
}

const handlerIncrementVotes = (payload : MessageParsed['payload']) : WebSocketResponse => {
    if (!payload?.id) {
        return createErrorResponse(`Party ID is required`)
    }

    const party = partyService.incrementVotes(payload.id)
    if (!party) {
        return createErrorResponse(`Party with ID ${payload.id} not found`)
    }

    return {
        type: 'VOTES_UPDATED',
        payload: party
    }
}

const handlerDecrementVotes = (payload : MessageParsed['payload']) : WebSocketResponse => {
    if (!payload?.id) {
        return createErrorResponse(`Party ID is required`)
    }

    const party = partyService.decrementVotes(payload.id)
    if (!party) {
        return createErrorResponse(`Party with ID ${payload.id} not found`)
    }

    return {
        type: 'VOTES_UPDATED',
        payload: party
    }
}

// Handler general para retornar información a "server.ts"
export const handlerMessage = (message : string) : WebSocketResponse => {
    try {
        const jsonData : WebSocketMessage = JSON.parse(message)
        const parseResult = messageSchema.safeParse(jsonData)

        if (!parseResult.success) {
            const errorMessage = parseResult.error.issues
                .map(issue =>issue.message)
                .join(', ')

            return createErrorResponse(`Validation error ${errorMessage}`)
        }

        const { type, payload } = parseResult.data

        switch(type) {
            case 'ADD_PARTY':
                return handlerAddParty(payload)
            case 'DECREMENT_VOTES':
                return handlerDecrementVotes(payload)
            case 'DELETE_PARTY':
                return handlerDeleteParty(payload)
            case 'GET_PARTIES':
                return handlerGetParties()
            case 'INCREMENT_VOTES':
                return handlerIncrementVotes(payload)
            case 'UPDATE_PARTY':
                return handlerUpdateParty(payload)

            default:
                return createErrorResponse(`Unknow message type: ${type}`)
        }

    } catch (error) {
        return createErrorResponse(`Validation error`)
    }
}