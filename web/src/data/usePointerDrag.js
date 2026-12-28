import { useEffect, useRef, useState } from 'react'

/** Pixels the pointer must travel before a press counts as a drag and not a click. */
const DRAG_START = 5

/**
 * Drag with mouse, pen or finger (native drag and drop ignores touch, and buttons in Firefox).
 * Drop targets are elements with data-hex="row.col". The dragged element must not catch
 * pointer events while it moves, so the hex under it can be found.
 */
export default function usePointerDrag(onDrop)
{
    const [drag, setDrag] = useState(null)
    const start = useRef(null)
    const justDragged = useRef(false)
    const dropRef = useRef(onDrop)
    useEffect(() => { dropRef.current = onDrop })
    useEffect(() => () => start.current?.stop(), [])

    const begin = (event, id) =>
    {
        justDragged.current = false
        if(event.button !== 0 || !event.isPrimary)
            return
        start.current?.stop()
        const board = event.currentTarget.closest('.hex-board')
        const { clientX, clientY } = event
        let moving = false

        const onMove = (e) =>
        {
            const [x, y] = [e.clientX - clientX, e.clientY - clientY]
            moving ||= Math.hypot(x, y) >= DRAG_START
            if(moving)
                setDrag({ id, x, y })
        }
        const stop = () =>
        {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            window.removeEventListener('pointercancel', stop)
            start.current = null
            setDrag(null)
        }
        const onUp = (e) =>
        {
            const hex = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-hex]')
            stop()
            if(!moving)
                return
            justDragged.current = true
            if(hex && board.contains(hex))
                dropRef.current(id, ...hex.dataset.hex.split('.').map(Number))
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', stop)
        start.current = { stop }
    }

    /** True once for the click the browser may send right after a drag. */
    const wasDrag = () =>
    {
        const was = justDragged.current
        justDragged.current = false
        return was
    }
    return { drag, begin, wasDrag }
}
